// T008 mutation test: run the production classifier over the frozen
// T006 mutation suite and assert 100% detection per operation, with a
// clean-parent control for every mutation.
//
// For each mutation record in fixtures/mutations/index.json:
//   * classify the mutated capture (MUT dir: MCP source copied
//     verbatim, Provider body mutated) with the production classifier;
//     the affected fact must classify exactly as the record expects;
//   * classify the clean parent capture; the same fact must classify
//     as the fixture predicts for that client (otherwise the mutation
//     result would be uninterpretable);
//   * no OTHER fact may change classification between parent and
//     mutated capture (each mutation touches exactly one fact).
//
// Usage: node scripts/t008/test-mutations.mjs [--out evidence/tests/t008/mutations.json]
// Exit 0 iff every mutation is detected (100% per operation) and every
// parent control agrees; otherwise exit 1 and list every failure
// (never masked, never averaged away).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { classifyCapture, sourceObject } from "../../dist/analysis/classify.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..", "..");
const FIXTURES_DIR = path.join(PROJECT_ROOT, "fixtures");
const MUTATIONS_DIR = path.join(FIXTURES_DIR, "mutations");
const CAPTURES_DIR = path.join(PROJECT_ROOT, "evidence", "s0", "captures");
const DEFAULT_OUT = path.join(PROJECT_ROOT, "evidence", "tests", "t008", "mutations.json");

function classifyCaptureDir(fixture, captureDir) {
  const envelope = JSON.parse(fs.readFileSync(path.join(captureDir, "envelope.json"), "utf8"));
  const source = sourceObject(JSON.parse(fs.readFileSync(path.join(captureDir, "mcp-response.json"), "utf8")));
  const body = JSON.parse(fs.readFileSync(path.join(captureDir, "provider-request.json"), "utf8"));
  const clientId = envelope.client.id;
  return classifyCapture(fixture, source, body, clientId, {
    hasPostTool: envelope.providerTrace?.containsToolResult,
  });
}

function main() {
  const outIndex = process.argv.indexOf("--out");
  const outPath = outIndex >= 0 ? path.resolve(process.argv[outIndex + 1]) : DEFAULT_OUT;
  const index = JSON.parse(fs.readFileSync(path.join(MUTATIONS_DIR, "index.json"), "utf8"));
  const byOperation = {};
  const results = [];
  const failures = [];
  for (const rec of index.mutations) {
    const fixture = JSON.parse(fs.readFileSync(path.join(FIXTURES_DIR, `${rec.parentFixtureId}.json`), "utf8"));
    const mutDir = path.join(MUTATIONS_DIR, rec.mutationId);
    const mutated = classifyCaptureDir(fixture, mutDir);
    const mutFact = mutated.facts.find((f) => f.factId === rec.affectedFactId);
    const got = mutFact?.classification ?? "<missing>";
    const detected = got === rec.expectedClassification;
    // Parent control (clean capture, same client + fixture).
    const parentDir = path.join(CAPTURES_DIR, `${rec.parentClient}-${rec.parentFixtureId}`);
    const parent = classifyCaptureDir(fixture, parentDir);
    const parentFact = parent.facts.find((f) => f.factId === rec.affectedFactId);
    const parentGot = parentFact?.classification ?? "<missing>";
    const parentWant = fixture.clientProjection?.[rec.parentClient]?.expectedClassificationByFact?.[rec.affectedFactId];
    const parentOk = parentGot === parentWant;
    // No other fact may change between parent and mutated capture.
    const parentByFact = new Map(parent.facts.map((f) => [f.factId, f.classification]));
    const otherChanged = mutated.facts
      .filter((f) => f.factId !== rec.affectedFactId && parentByFact.get(f.factId) !== f.classification)
      .map((f) => ({ factId: f.factId, parent: parentByFact.get(f.factId), mutated: f.classification }));
    const ok = detected && parentOk && otherChanged.length === 0;
    byOperation[rec.operation] ??= { detected: 0, total: 0 };
    byOperation[rec.operation].total += 1;
    if (detected) byOperation[rec.operation].detected += 1;
    const entry = {
      mutationId: rec.mutationId,
      operation: rec.operation,
      parentFixtureId: rec.parentFixtureId,
      parentClient: rec.parentClient,
      affectedFactId: rec.affectedFactId,
      expectedClassification: rec.expectedClassification,
      classifierClassification: got,
      detected,
      parentControl: { got: parentGot, want: parentWant, agrees: parentOk },
      otherFactsChanged: otherChanged,
      ok,
    };
    results.push(entry);
    console.log(
      `  [${ok ? "PASS" : "FAIL"}] ${rec.mutationId}: ${rec.operation} on ${rec.parentClient}-${rec.parentFixtureId} fact ${rec.affectedFactId}: classifier=${got} (want ${rec.expectedClassification}); parent control=${parentGot} (want ${parentWant})${otherChanged.length > 0 ? `; OTHER FACTS CHANGED: ${JSON.stringify(otherChanged)}` : ""}`,
    );
    if (!ok) {
      failures.push(
        `${rec.mutationId}: classifier=${got} want=${rec.expectedClassification}; parent=${parentGot} want=${parentWant}; otherChanged=${JSON.stringify(otherChanged)}`,
      );
    }
  }
  console.log("\ndetection rate per mutation type (must be 100%):");
  for (const op of Object.keys(byOperation).sort()) {
    const { detected, total } = byOperation[op];
    console.log(`  ${op}: ${detected}/${total} = ${total > 0 ? ((detected / total) * 100).toFixed(0) : "n/a"}%`);
  }
  const totalDetected = results.filter((r) => r.detected).length;
  console.log(`overall: ${totalDetected}/${results.length} mutations detected`);
  const report = {
    schemaVersion: "dualchannel.t008-mutations.v1",
    total: results.length,
    detected: totalDetected,
    byOperation,
    results,
    failures,
  };
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");
  console.log(`report: ${outPath}`);
  if (failures.length > 0) {
    console.log("\nFAILURES:");
    for (const f of failures) console.log(`  - ${f}`);
    return 1;
  }
  return 0;
}

process.exit(main());
