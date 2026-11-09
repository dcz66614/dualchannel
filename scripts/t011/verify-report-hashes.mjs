// T011 independent hash verification — verify:report-hashes.
//
// Recomputes EVERY hash in the exported reports from first principles
// and compares against the declared values. Nothing here trusts a hash
// stated in a report, and nothing here imports the generator's own
// canonicalisation: the canonical JSON used below is an independent
// re-implementation (sorted keys, compact separators, undefined -> null),
// so a bug in src/analysis/canonicalize.ts cannot silently confirm
// itself through this script.
//
// Checks, per per-combo report (evidence/tests/t011/reports/*.json):
//   1. reportHash — strip reportHash + sourceRunId, canonical-JSON, SHA-256;
//   2. fixture hash — parse fixtures/<id>.json, drop its sha256 field,
//      canonical-JSON, SHA-256;
//   3. source trace hash — SHA-256 of raw mcp-response.json bytes
//      (one trailing newline tolerated, per the envelope convention);
//   4. provider trace hash — SHA-256 of raw provider-request.json bytes
//      (same rule);
//   5. analysis hash — canonical-JSON of analysis-classifier.json, SHA-256.
// Per matrix report (evidence/tests/t011/matrix-report.json):
//   6. matrixHash — strip matrixHash, canonical-JSON, SHA-256;
//   7. every combo's reportHash equals the matching per-combo report file's
//      declared reportHash AND its independently recomputed hash.
// Usage: npm run verify:report-hashes [report.json ...]
//   (default: all reports under evidence/tests/t011/reports/ + matrix-report.json)
// Exit 0 iff every check passes.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..", "..");
const FIXTURES_DIR = path.join(PROJECT_ROOT, "fixtures");
const CAPTURES_DIR = path.join(PROJECT_ROOT, "evidence", "clients", "captures");
const T011_DIR = path.join(PROJECT_ROOT, "evidence", "tests", "t011");
const REPORTS_DIR = path.join(T011_DIR, "reports");

// Independent canonical JSON: sorted keys, compact separators.
function canonicalJson(value) {
  if (value === undefined) return "null";
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  return `{${Object.keys(value)
    .sort()
    .map((k) => `${JSON.stringify(k)}:${canonicalJson(value[k])}`)
    .join(",")}}`;
}

function sha256(data) {
  return crypto.createHash("sha256").update(data).digest("hex");
}

function rawHashMatches(buf, expected) {
  if (sha256(buf) === expected) return { ok: true, actual: sha256(buf), note: "exact bytes" };
  if (buf.length > 0 && buf[buf.length - 1] === 0x0a && sha256(buf.subarray(0, buf.length - 1)) === expected) {
    return { ok: true, actual: sha256(buf), note: "after removing one trailing newline" };
  }
  return { ok: false, actual: sha256(buf), note: "mismatch" };
}

function main() {
  const args = process.argv.slice(2);
  let reportFiles;
  if (args.length > 0) {
    reportFiles = args.map((a) => path.resolve(a));
  } else {
    if (!fs.existsSync(REPORTS_DIR)) {
      console.log(`FAIL: no exported reports found at ${REPORTS_DIR} — run npm run test:export first`);
      return 1;
    }
    reportFiles = fs
      .readdirSync(REPORTS_DIR)
      .filter((f) => f.endsWith(".json"))
      .sort()
      .map((f) => path.join(REPORTS_DIR, f));
    const matrixPath = path.join(T011_DIR, "matrix-report.json");
    if (fs.existsSync(matrixPath)) reportFiles.push(matrixPath);
  }

  let checks = 0;
  let passed = 0;
  const failures = [];
  const check = (label, ok, detail = "") => {
    checks += 1;
    if (ok) passed += 1;
    else failures.push(`${label}: ${detail}`);
    console.log(`  ${ok ? "ok  " : "FAIL"} ${label}${detail && !ok ? ` — ${detail}` : ""}`);
  };

  const perComboHashes = new Map(); // reportId -> { declared, recomputed }

  for (const file of reportFiles) {
    const report = JSON.parse(fs.readFileSync(file, "utf8"));
    if (report.kind === "matrix") continue; // handled after the loop
    const id = report.reportId;
    const [client, num] = id.split("-DC-");
    const fixtureId = `DC-${num}`;
    const captureDir = path.join(CAPTURES_DIR, id);

    // 1. reportHash, recomputed independently.
    const { reportHash: _rh, sourceRunId: _rid, ...body } = report;
    const recomputed = sha256(canonicalJson(body));
    check(`${id} reportHash`, recomputed === report.reportHash, `recomputed ${recomputed.slice(0, 16)}… != declared ${String(report.reportHash).slice(0, 16)}…`);
    perComboHashes.set(id, { declared: report.reportHash, recomputed });

    // 2. fixture self-hash.
    const fixtureObj = JSON.parse(fs.readFileSync(path.join(FIXTURES_DIR, `${fixtureId}.json`), "utf8"));
    const { sha256: _s, ...fixtureRest } = fixtureObj;
    const fixtureHash = sha256(canonicalJson(fixtureRest));
    check(`${id} fixtureHash`, fixtureHash === report.fixtureSha256, `recomputed ${fixtureHash.slice(0, 16)}… != declared ${String(report.fixtureSha256).slice(0, 16)}…`);

    // 3. source trace hash from raw bytes.
    const src = rawHashMatches(fs.readFileSync(path.join(captureDir, "mcp-response.json")), report.sourceTraceHash);
    check(`${id} sourceTraceHash`, src.ok, `recomputed ${src.actual.slice(0, 16)}… != declared ${String(report.sourceTraceHash).slice(0, 16)}…`);

    // 4. provider trace hash from raw bytes.
    const prov = rawHashMatches(fs.readFileSync(path.join(captureDir, "provider-request.json")), report.providerTraceHash);
    check(`${id} providerTraceHash`, prov.ok, `recomputed ${prov.actual.slice(0, 16)}… != declared ${String(report.providerTraceHash).slice(0, 16)}…`);

    // 5. analysis hash from the classifier output.
    const analysis = JSON.parse(fs.readFileSync(path.join(captureDir, "analysis-classifier.json"), "utf8"));
    const analysisHash = sha256(canonicalJson(analysis));
    check(`${id} analysisHash`, analysisHash === report.analysisSha256, `recomputed ${analysisHash.slice(0, 16)}… != declared ${String(report.analysisSha256).slice(0, 16)}…`);
  }

  // 6 & 7. matrix report.
  const matrixPath = args.length > 0
    ? reportFiles.find((f) => {
        try { return JSON.parse(fs.readFileSync(f, "utf8")).kind === "matrix"; } catch { return false; }
      })
    : path.join(T011_DIR, "matrix-report.json");
  if (matrixPath && fs.existsSync(matrixPath)) {
    const matrix = JSON.parse(fs.readFileSync(matrixPath, "utf8"));
    const { matrixHash: _mh, ...mbody } = matrix;
    const recomputed = sha256(canonicalJson(mbody));
    check("matrix matrixHash", recomputed === matrix.matrixHash, `recomputed ${recomputed.slice(0, 16)}… != declared ${String(matrix.matrixHash).slice(0, 16)}…`);
    let comboOk = 0;
    for (const c of matrix.combos) {
      const entry = perComboHashes.get(c.reportId);
      const ok = entry !== undefined && entry.declared === c.reportHash && entry.recomputed === c.reportHash;
      checks += 1;
      if (ok) { passed += 1; comboOk += 1; }
      else failures.push(`matrix combo ${c.reportId}: matrix lists ${String(c.reportHash).slice(0, 16)}…, per-combo report ${entry ? `declares ${String(entry.declared).slice(0, 16)}… / recomputes ${entry.recomputed.slice(0, 16)}…` : "not found among verified reports"}`);
    }
    console.log(`  matrix combos cross-checked: ${comboOk}/${matrix.combos.length}`);
  } else {
    console.log("  (no matrix-report.json found; skipping matrix checks)");
  }

  console.log(`verify:report-hashes: ${passed}/${checks} checks passed`);
  if (failures.length) {
    console.log(`FAILURES (${failures.length}):`);
    for (const f of failures.slice(0, 20)) console.log(`  - ${f}`);
    return 1;
  }
  console.log("=== verify:report-hashes PASS ===");
  return 0;
}

process.exit(main());
