// T007 cross-check: run the T007 extractor + both client projections over
// the 64 real S0 captures and compare the derived fact classifications
// against the independent Oracle's analysis.json for the same captures.
//
// This is an EXTRACTION-layer cross-check, not the T008 classification
// task: each MatchOutcome is mapped onto a PROJECT_BOOK §5.6 class with
// the same precedence the Oracle uses (source conflict first; no
// post-tool request -> EXPECTED_CLIENT_HANDLED / CAPTURE_INCOMPLETE;
// optional source-absent -> PRESERVED unless a value was invented;
// otherwise matched/absent/different-value/conflicting-values/
// exceeds-allowed -> PRESERVED/MISSING/REWRITTEN/CONFLICTED/DUPLICATED).
//
// Usage: node scripts/t007/cross-check.mjs [--out evidence/tests/t007/cross-check.json]
// Exit 0 iff all 166 facts agree with the Oracle; otherwise exit 1 and
// list every disagreement (never masked, never averaged away).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { extractClineFacts } from "../../dist/analysis/adapters/cline.js";
import { extractGooseFacts } from "../../dist/analysis/adapters/goose.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..", "..");
const FIXTURES_DIR = path.join(PROJECT_ROOT, "fixtures");
const CAPTURES_DIR = path.join(PROJECT_ROOT, "evidence", "s0", "captures");
const DEFAULT_OUT = path.join(PROJECT_ROOT, "evidence", "tests", "t007", "cross-check.json");

function sourceObject(mcpResponse) {
  if (mcpResponse && typeof mcpResponse === "object" && "result" in mcpResponse) return mcpResponse.result;
  if (mcpResponse && typeof mcpResponse === "object" && "error" in mcpResponse) return mcpResponse.error;
  return mcpResponse;
}

function toOracleClass(fixture, fact, outcome, hasPostTool) {
  if (outcome.sourceConflict) return "CONFLICTED";
  if (!hasPostTool) {
    return fixture.expectedDisposition === "EXPECTED_CLIENT_HANDLED"
      ? "EXPECTED_CLIENT_HANDLED"
      : "CAPTURE_INCOMPLETE";
  }
  if (!fact.required && outcome.sourceAbsent) {
    return outcome.status === "different-value" ? "REWRITTEN" : "PRESERVED";
  }
  switch (outcome.status) {
    case "matched":
      return "PRESERVED";
    case "absent":
      return "MISSING";
    case "different-value":
      return "REWRITTEN";
    case "conflicting-values":
      return "CONFLICTED";
    case "exceeds-allowed":
      return "DUPLICATED";
    default:
      return "CAPTURE_INCOMPLETE";
  }
}

function main() {
  const outIndex = process.argv.indexOf("--out");
  const outPath = outIndex >= 0 ? path.resolve(process.argv[outIndex + 1]) : DEFAULT_OUT;
  const dirs = fs
    .readdirSync(CAPTURES_DIR)
    .filter((d) => /^(cline|goose)-DC-\d{3}$/.test(d))
    .sort();
  const mismatches = [];
  const perCapture = [];
  let totalFacts = 0;
  let agreed = 0;
  const counts = {};
  for (const dir of dirs) {
    const [client, fixtureId] = dir.split("-DC-");
    const fixture = JSON.parse(fs.readFileSync(path.join(FIXTURES_DIR, `DC-${fixtureId}.json`), "utf8"));
    const captureDir = path.join(CAPTURES_DIR, dir);
    const envelope = JSON.parse(fs.readFileSync(path.join(captureDir, "envelope.json"), "utf8"));
    const mcpResponse = JSON.parse(fs.readFileSync(path.join(captureDir, "mcp-response.json"), "utf8"));
    const providerBody = JSON.parse(fs.readFileSync(path.join(captureDir, "provider-request.json"), "utf8"));
    const oracleAnalysis = JSON.parse(fs.readFileSync(path.join(captureDir, "analysis.json"), "utf8"));
    const oracleByFact = new Map(oracleAnalysis.facts.map((f) => [f.factId, f.classification]));
    const hasPostTool = Boolean(envelope?.providerTrace?.containsToolResult);
    const source = sourceObject(mcpResponse);
    const outcomes =
      client === "cline"
        ? extractClineFacts(fixture, source, providerBody)
        : extractGooseFacts(fixture, source, providerBody);
    let captureAgreed = 0;
    for (const outcome of outcomes) {
      const fact = fixture.facts.find((f) => f.factId === outcome.factId);
      const derived = toOracleClass(fixture, fact, outcome, hasPostTool);
      const oracleClass = oracleByFact.get(outcome.factId);
      counts[derived] = (counts[derived] ?? 0) + 1;
      totalFacts += 1;
      if (derived === oracleClass) {
        agreed += 1;
        captureAgreed += 1;
      } else {
        mismatches.push({
          capture: dir,
          client,
          fixtureId: `DC-${fixtureId}`,
          factId: outcome.factId,
          t007Outcome: outcome.status,
          t007Multiplicity: outcome.multiplicity,
          t007AllowedMultiplicity: outcome.allowedMultiplicity,
          t007Representation: outcome.representation,
          t007Witness: outcome.witness,
          derivedClassification: derived,
          oracleClassification: oracleClass,
          oracleMultiplicity: oracleAnalysis.facts.find((f) => f.factId === outcome.factId)?.multiplicity ?? null,
          oracleWitness: oracleAnalysis.facts.find((f) => f.factId === outcome.factId)?.witness ?? null,
        });
      }
    }
    perCapture.push({ capture: dir, client, fixtureId: `DC-${fixtureId}`, facts: outcomes.length, agreed: captureAgreed });
  }
  const report = {
    schemaVersion: "dualchannel.t007-cross-check.v1",
    captures: dirs.length,
    totalFacts,
    agreed,
    mismatches: mismatches.length,
    derivedCounts: counts,
    perCapture,
    mismatches,
  };
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");
  console.log(`captures: ${dirs.length}  facts: ${totalFacts}  agreed with Oracle: ${agreed}/${totalFacts}  mismatches: ${mismatches.length}`);
  console.log(`derived counts: ${JSON.stringify(counts)}`);
  console.log(`report: ${outPath}`);
  for (const m of mismatches) {
    console.log(`MISMATCH ${m.capture} ${m.factId}: T007 ${m.t007Outcome} -> ${m.derivedClassification} vs Oracle ${m.oracleClassification} (T007 mult ${m.t007Multiplicity}/${m.t007AllowedMultiplicity}, Oracle mult ${m.oracleMultiplicity})`);
  }
  return mismatches.length === 0 ? 0 : 1;
}

process.exit(main());
