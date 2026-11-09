// T009 — single-client smoke runner.
// Runs a small fixture subset (default DC-001, DC-019, DC-027: one
// text, one structured, one error fixture) through one real client
// via the production adapters in src/adapters/ and writes the full
// per-combination evidence to evidence/clients/captures/.
//   node scripts/t009/run-client.mjs --client cline [--only DC-001,DC-019] [--all]
//   npm run test:client:cline   (default subset, cline)
//   npm run test:client:goose   (default subset, goose)
//
// FIX-T013-P1-01: like run-matrix.mjs, this runner chains the Oracle
// refresh (`python3 oracle/python/oracle.py --verify fixtures/
// evidence/clients/captures/`) after its combinations finish — the
// per-combination runner writes analysis.json as a classifier copy,
// and a smoke run that left classifier copies behind would silently
// break the 64/64 Oracle-output invariant for the touched captures.
// Oracle failure makes the run FAIL (exit 1).
// Exit 0 iff every requested combination meets its fixture
// expectation (linkable + client run OK + every fact agrees with the
// fixture's per-client expected classification + no CAPTURE_INCOMPLETE)
// AND the Oracle refresh succeeded.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { ALL_FIXTURES, CAPTURES_ROOT, runCombo } from "../../dist/adapters/run-combo.js";
import { CLINE_VERSION, GOOSE_VERSION, PROJECT_ROOT } from "../../dist/adapters/common.js";

const args = process.argv.slice(2);
function argValue(name) {
  const i = args.indexOf(name);
  return i >= 0 && i + 1 < args.length ? args[i + 1] : undefined;
}
const client = argValue("--client");
if (client !== "cline" && client !== "goose") {
  console.error("usage: run-client.mjs --client cline|goose [--only DC-001,DC-019] [--all]");
  process.exit(2);
}
const DEFAULT_SMOKE = ["DC-001", "DC-019", "DC-027"];
const fixtures = args.includes("--all")
  ? [...ALL_FIXTURES]
  : argValue("--only")
    ? argValue("--only").split(",").map((s) => s.trim()).filter(Boolean)
    : DEFAULT_SMOKE;
for (const f of fixtures) {
  if (!ALL_FIXTURES.includes(f)) {
    console.error(`unknown fixture ${f}`);
    process.exit(2);
  }
}

const stamp = new Date().toISOString().replace(/[:.]/g, "-").replace("T", "_").replace("Z", "");
const outDir = path.join(PROJECT_ROOT, "evidence", "tests", "t009");
fs.mkdirSync(outDir, { recursive: true });
const clientVersion = client === "cline" ? CLINE_VERSION : GOOSE_VERSION;

console.log(`[t009:${client}] client version frozen ${clientVersion}; fixtures: ${fixtures.join(",")}`);
const results = [];
let n = 0;
for (const fixtureId of fixtures) {
  n++;
  const runId = `T009-${client}-${fixtureId}-${stamp}`;
  const captureDir = path.join(CAPTURES_ROOT, `${client}-${fixtureId}`);
  const tmpRoot = path.join(PROJECT_ROOT, "tmp", `t009-${stamp}-${client}-${fixtureId}`);
  fs.rmSync(captureDir, { recursive: true, force: true });
  fs.mkdirSync(captureDir, { recursive: true });
  console.log(`[t009:${client} ${n}/${fixtures.length}] ${fixtureId} ...`);
  const t0 = Date.now();
  let combo;
  try {
    combo = await runCombo({ client, fixtureId, runId, captureDir, tmpRoot });
  } catch (err) {
    console.log(`  [t009:${client}] ${fixtureId}: RUNNER ERROR ${err.message}`);
    process.exitCode = 1;
    continue;
  }
  results.push(combo);
  console.log(
    `  [t009:${client}] ${fixtureId}: ${combo.meetsExpectation ? "MEETS-EXPECTATION" : "FAIL"} ` +
      `linkable=${combo.linkable} agreement=${combo.predictionAgreement} ` +
      `counts=${JSON.stringify(combo.classificationCounts)} ` +
      `chatPosts=${combo.providerChatCompletions} exit=${combo.clientOutcome.runExitCode ?? "?"} ` +
      `timeout=${combo.clientOutcome.runTimedOut} ${Date.now() - t0}ms` +
      (combo.note ? ` note=${combo.note}` : ""),
  );
}
const passed = results.filter((r) => r.meetsExpectation).length;
const summary = {
  task: "T009",
  client,
  clientVersion,
  stamp,
  total: results.length,
  meetsExpectation: passed,
  pass: passed === results.length && results.length === fixtures.length,
  results,
};
// FIX-T013-P1-01: chain the Oracle refresh (see header). Runs even
// when some combination failed, so the touched captures are left as
// Oracle output; the run still exits 1 in that case.
let oracleOk = false;
let oracleSetHash = null;
console.log(`\n[t009:${client}] refreshing Oracle output: python3 oracle/python/oracle.py --verify fixtures/ evidence/clients/captures/`);
try {
  const oracleStdout = execFileSync(
    "python3",
    ["oracle/python/oracle.py", "--verify", "fixtures/", "evidence/clients/captures/", "--quiet"],
    { cwd: PROJECT_ROOT, encoding: "utf8" },
  );
  const m = /CANONICAL_SHA256=([0-9a-f]+)/.exec(oracleStdout);
  oracleSetHash = m ? m[1] : null;
  oracleOk = oracleSetHash !== null;
  console.log(oracleStdout.trim());
  console.log(`[t009:${client}] Oracle refresh ${oracleOk ? "OK" : "FAILED (no CANONICAL_SHA256 in output)"} — set hash ${oracleSetHash ?? "n/a"}`);
} catch (err) {
  console.log(`[t009:${client}] Oracle refresh FAILED (exit ${err.status}):\n${err.stdout ?? ""}\n${err.stderr ?? ""}`);
}
summary.oracleRefresh = { ok: oracleOk, canonicalSha256: oracleSetHash };
summary.pass = passed === results.length && results.length === fixtures.length && oracleOk;
fs.writeFileSync(
  path.join(outDir, `client-${client}-summary.json`),
  JSON.stringify(summary, null, 2) + "\n",
);
console.log(`\n[t009:${client}] ${passed}/${results.length} combinations meet fixture expectation`);
console.log(`[t009:${client}] Oracle refresh: ${oracleOk ? `OK (set hash ${oracleSetHash})` : "FAILED"} — analysis.json in evidence/clients/captures/ is ${oracleOk ? "Oracle output" : "NOT Oracle output (classifier copies remain)"}`);
console.log(`[t009:${client}] summary: evidence/tests/t009/client-${client}-summary.json`);
process.exit(summary.pass ? 0 : 1);
