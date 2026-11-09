// T009 — full 64-combination matrix runner (production adapters).
// 32 fixtures x 2 clients, sequential, one client at a time.
// Every combination runs the REAL client (Cline CLI 3.0.74 / Goose
// CLI 1.57.0) against the local Mock LLM through the T004 proxy —
// no sampling, no simulation. Per-combination evidence lands in
// evidence/clients/captures/<client>-<fixtureId>/ (envelope +
// provider raw body + classification); the matrix summary lands in
// evidence/clients/matrix-summary.json and evidence/tests/t009/.
//
// FIX-T013-P1-01: the per-combination runner writes analysis.json as
// a CLASSIFIER copy (see run-combo.ts); the Oracle's own analysis.json
// is the evidence of record (it alone carries
// providerBodyCanonicalSha256, which export.mjs needs — a bare matrix
// re-run used to silently leave 64 classifier copies behind until
// someone hand-ran Oracle --verify, F-T012-01). This runner therefore
// chains the Oracle refresh itself, immediately after the 64
// combinations finish: `python3 oracle/python/oracle.py --verify
// fixtures/ evidence/clients/captures/`. The Oracle only reads the
// captures and rewrites analysis.json; it touches nothing else. If
// the Oracle step fails, the matrix run FAILS (exit 1) even when all
// combinations met expectation — a matrix run must never again end
// with classifier copies masquerading as Oracle output.
//   node scripts/t009/run-matrix.mjs [--only DC-001,DC-019] [--clients cline]
//   npm run test:client-matrix
// Exit 0 iff all 64 combinations meet their fixture expectation AND
// the Oracle refresh succeeded.
// Expected wall time ~6-7 minutes (same as the S0 matrix).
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
const onlyList = argValue("--only")
  ? argValue("--only").split(",").map((s) => s.trim()).filter(Boolean)
  : null;
const clientsList = argValue("--clients")
  ? argValue("--clients").split(",").map((s) => s.trim()).filter(Boolean)
  : ["cline", "goose"];
const fixtures = onlyList ?? [...ALL_FIXTURES];
const clients = clientsList;
for (const c of clients) {
  if (c !== "cline" && c !== "goose") {
    console.error(`unknown client ${c}`);
    process.exit(2);
  }
}

const stamp = new Date().toISOString().replace(/[:.]/g, "-").replace("T", "_").replace("Z", "");
const t009Dir = path.join(PROJECT_ROOT, "evidence", "tests", "t009");
fs.mkdirSync(t009Dir, { recursive: true });
const logPath = path.join(t009Dir, "matrix.log");
const logStream = fs.createWriteStream(logPath);
function log(line) {
  console.log(line);
  logStream.write(line + "\n");
}

log(`[t009:matrix] Cline ${CLINE_VERSION} / Goose ${GOOSE_VERSION}; ${fixtures.length} fixtures x ${clients.length} clients = ${fixtures.length * clients.length} combinations`);
const results = [];
let comboNo = 0;
const total = fixtures.length * clients.length;
const startedAt = Date.now();
for (const fixtureId of fixtures) {
  for (const client of clients) {
    comboNo++;
    const runId = `T009-${client}-${fixtureId}-${stamp}`;
    const captureDir = path.join(CAPTURES_ROOT, `${client}-${fixtureId}`);
    const tmpRoot = path.join(PROJECT_ROOT, "tmp", `t009-${stamp}-${client}-${fixtureId}`);
    fs.rmSync(captureDir, { recursive: true, force: true });
    fs.mkdirSync(captureDir, { recursive: true });
    log(`[matrix ${comboNo}/${total}] ${client} ${fixtureId} ...`);
    const t0 = Date.now();
    let combo;
    try {
      combo = await runCombo({ client, fixtureId, runId, captureDir, tmpRoot });
    } catch (err) {
      log(`  [matrix] ${client} ${fixtureId}: RUNNER ERROR ${err.message}`);
      results.push({ client, fixtureId, runId, meetsExpectation: false, linkable: false, note: `runner error: ${err.message}` });
      continue;
    }
    results.push(combo);
    log(
      `  [matrix] ${client} ${fixtureId}: ${combo.meetsExpectation ? "MEETS-EXPECTATION" : "FAIL"} ` +
        `linkable=${combo.linkable} agreement=${combo.predictionAgreement} ` +
        `counts=${JSON.stringify(combo.classificationCounts)} ` +
        `chatPosts=${combo.providerChatCompletions} exit=${combo.clientOutcome.runExitCode ?? "?"} ` +
        `timeout=${combo.clientOutcome.runTimedOut} ${Date.now() - t0}ms` +
        (combo.note ? ` note=${combo.note}` : ""),
    );
  }
}
const passed = results.filter((r) => r.meetsExpectation).length;
const linked = results.filter((r) => r.linkable).length;
const counts = {};
let factsTotal = 0;
for (const r of results) {
  for (const [k, v] of Object.entries(r.classificationCounts ?? {})) {
    counts[k] = (counts[k] ?? 0) + v;
    factsTotal += v;
  }
}
const summary = {
  task: "T009",
  stamp,
  clients: { cline: CLINE_VERSION, goose: GOOSE_VERSION },
  total: results.length,
  linkable: linked,
  meetsExpectation: passed,
  pass: passed === results.length,
  classificationCounts: counts,
  factsTotal,
  wallMs: Date.now() - startedAt,
  results,
};
// FIX-T013-P1-01: chain the Oracle refresh into the matrix flow (see
// header). Runs even when some combination failed, so the evidence
// left behind is always Oracle output; the run still exits 1 in that
// case (see final exit below). The Oracle is a separate process and
// only rewrites each capture's analysis.json.
let oracleOk = false;
let oracleSetHash = null;
log(`\n[t009:matrix] refreshing Oracle output: python3 oracle/python/oracle.py --verify fixtures/ evidence/clients/captures/`);
try {
  const oracleStdout = execFileSync(
    "python3",
    ["oracle/python/oracle.py", "--verify", "fixtures/", "evidence/clients/captures/", "--quiet"],
    { cwd: PROJECT_ROOT, encoding: "utf8" },
  );
  const m = /CANONICAL_SHA256=([0-9a-f]+)/.exec(oracleStdout);
  oracleSetHash = m ? m[1] : null;
  oracleOk = oracleSetHash !== null;
  log(oracleStdout.trim());
  log(`[t009:matrix] Oracle refresh ${oracleOk ? "OK" : "FAILED (no CANONICAL_SHA256 in output)"} — set hash ${oracleSetHash ?? "n/a"}`);
} catch (err) {
  log(`[t009:matrix] Oracle refresh FAILED (exit ${err.status}):\n${err.stdout ?? ""}\n${err.stderr ?? ""}`);
}
summary.oracleRefresh = { ok: oracleOk, canonicalSha256: oracleSetHash };
summary.pass = passed === results.length && oracleOk;
fs.writeFileSync(
  path.join(PROJECT_ROOT, "evidence", "clients", "matrix-summary.json"),
  JSON.stringify(summary, null, 2) + "\n",
);
fs.writeFileSync(
  path.join(t009Dir, "matrix-summary.json"),
  JSON.stringify(summary, null, 2) + "\n",
);
logStream.end();
log(`\n[t009:matrix] ${passed}/${results.length} meet expectation; ${linked}/${results.length} linkable`);
log(`[t009:matrix] classification counts (facts=${factsTotal}): ${JSON.stringify(counts)}`);
log(`[t009:matrix] Oracle refresh: ${oracleOk ? `OK (set hash ${oracleSetHash})` : "FAILED"} — analysis.json in evidence/clients/captures/ is ${oracleOk ? "Oracle output" : "NOT Oracle output (classifier copies remain)"}`);
log(`[t009:matrix] wall time ${Math.round((Date.now() - startedAt) / 1000)}s`);
log(`[t009:matrix] summary: evidence/clients/matrix-summary.json; log: evidence/tests/t009/matrix.log`);
process.exit(summary.pass ? 0 : 1);
