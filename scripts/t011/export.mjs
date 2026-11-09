// T011 export — generate the forensic reports from the frozen 64-combination
// evidence (evidence/clients/captures/) and validate them end to end.
// Usage: npm run test:export
// Exit 0 iff: all 64 per-combo reports build; the matrix report builds;
// every report round-trips JSON field-by-field; every Markdown covers
// every fact id / classification / expected + observed value / evidence
// location / hash; every report hash verifies; every evidence hash
// (fixture, source trace, provider trace) recomputes from the raw files.
// Outputs (evidence/tests/t011/):
//   reports/<client>-<fixture>.json/.md   — all 64 per-combo reports
//   example-report-cline-DC-001.json/.md  — highlighted example (PRESERVED)
//   example-report-goose-DC-025.json/.md  — highlighted example (CONFLICTED)
//   matrix-report.json/.md                — 64-combination matrix report
//   export-summary.json                   — counts for this run
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildAnalysisReport,
  buildMatrixReport,
  matrixReportToMarkdown,
  reportToMarkdown,
  roundTripReport,
  serializeReport,
  verifyEvidenceHashes,
  verifyMatrixHash,
  verifyReportHash,
} from "../../dist/analysis/report.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..", "..");
const FIXTURES_DIR = path.join(PROJECT_ROOT, "fixtures");
const CAPTURES_DIR = path.join(PROJECT_ROOT, "evidence", "clients", "captures");
const OUT_DIR = path.join(PROJECT_ROOT, "evidence", "tests", "t011");
const REPORTS_DIR = path.join(OUT_DIR, "reports");

function loadJson(p) {
  return JSON.parse(fs.readFileSync(p, "utf8"));
}

function main() {
  fs.mkdirSync(REPORTS_DIR, { recursive: true });
  const matrixSummary = loadJson(path.join(PROJECT_ROOT, "evidence", "clients", "matrix-summary.json"));
  const versions = matrixSummary.clients ?? {};
  const linkableById = new Map(
    (matrixSummary.results ?? []).map((r) => [`${r.client}-${r.fixtureId}`, r.linkable === true]),
  );
  const dirs = fs.readdirSync(CAPTURES_DIR).filter((d) => /^(cline|goose)-DC-\d{3}$/.test(d)).sort();
  if (dirs.length !== 64) {
    console.log(`FAIL: expected 64 capture dirs, found ${dirs.length}`);
    return 1;
  }

  const reports = [];
  let factsTotal = 0;
  let roundTripFields = 0;
  let roundTripMismatches = 0;
  let markdownChecks = 0;
  let markdownMissing = 0;
  let hashOk = 0;
  let evidenceOk = 0;
  const failures = [];

  for (const dir of dirs) {
    const [client, num] = dir.split("-DC-");
    const fixtureId = `DC-${num}`;
    const captureDir = path.join(CAPTURES_DIR, dir);
    const fixture = loadJson(path.join(FIXTURES_DIR, `${fixtureId}.json`));
    const envelope = loadJson(path.join(captureDir, "envelope.json"));
    const analysis = loadJson(path.join(captureDir, "analysis-classifier.json"));
    const oracle = loadJson(path.join(captureDir, "analysis.json"));
    const report = buildAnalysisReport({
      envelope,
      fixture,
      analysis,
      oracleFacts: oracle.facts,
      clientVersion: versions[client] ?? envelope.client.version,
      providerBodyCanonicalSha256: oracle.providerBodyCanonicalSha256 ?? null,
    });
    reports.push(report);
    factsTotal += report.facts.length;

    // JSON round-trip, field by field.
    const rt = roundTripReport(report);
    roundTripFields += rt.fieldsCompared;
    if (!rt.equal) {
      roundTripMismatches += rt.mismatchedFields.length;
      failures.push(`${report.reportId}: round-trip mismatches ${rt.mismatchedFields.join(", ")}`);
    }

    // Markdown coverage: every fact id, classification, expected +
    // observed value, evidence location and hash must appear.
    const md = reportToMarkdown(report);
    const needles = [
      report.reportId, report.clientId, report.fixtureId, report.reportHash,
      report.fixtureSha256, report.sourceTraceHash, report.providerTraceHash,
    ];
    for (const f of report.facts) {
      needles.push(
        f.factId, f.classification, f.witness, f.oracleVerdict, String(f.expectedValue),
        ...f.observedValues.map((v) => String(v)),
        ...f.evidence.source, ...f.evidence.provider,
      );
    }
    for (const n of needles) {
      markdownChecks += 1;
      if (!md.includes(n)) {
        markdownMissing += 1;
        failures.push(`${report.reportId}: Markdown missing ${JSON.stringify(n.slice(0, 80))}`);
      }
    }

    // Report hash + evidence hashes recomputed from raw files.
    if (verifyReportHash(report).ok) hashOk += 1;
    else failures.push(`${report.reportId}: report hash mismatch`);
    const readFile = (name) => {
      if (name.startsWith("fixtures/")) return fs.readFileSync(path.join(PROJECT_ROOT, name));
      const p = path.join(captureDir, name);
      return fs.existsSync(p) ? fs.readFileSync(p) : null;
    };
    const ev = verifyEvidenceHashes(report, readFile);
    if (ev.ok) evidenceOk += 1;
    else failures.push(`${report.reportId}: evidence hashes: ${ev.mismatches.join("; ")}`);

    fs.writeFileSync(path.join(REPORTS_DIR, `${report.reportId}.json`), serializeReport(report));
    fs.writeFileSync(path.join(REPORTS_DIR, `${report.reportId}.md`), md);
  }

  const matrix = buildMatrixReport(reports, linkableById);
  if (verifyMatrixHash(matrix).ok) hashOk += 1;
  else failures.push("matrix: matrix hash mismatch");
  const matrixMd = matrixReportToMarkdown(matrix);
  for (const c of matrix.combos) {
    markdownChecks += 1;
    if (!matrixMd.includes(c.fixtureId)) {
      markdownMissing += 1;
      failures.push(`matrix Markdown missing ${c.fixtureId}`);
    }
  }
  fs.writeFileSync(path.join(OUT_DIR, "matrix-report.json"), serializeReport(matrix));
  fs.writeFileSync(path.join(OUT_DIR, "matrix-report.md"), matrixMd);

  // Highlighted examples (byte-identical copies of the per-combo reports).
  for (const id of ["cline-DC-001", "goose-DC-025"]) {
    fs.copyFileSync(path.join(REPORTS_DIR, `${id}.json`), path.join(OUT_DIR, `example-report-${id}.json`));
    fs.copyFileSync(path.join(REPORTS_DIR, `${id}.md`), path.join(OUT_DIR, `example-report-${id}.md`));
  }

  const summary = {
    task: "T011",
    combos: reports.length,
    factsTotal,
    classificationCounts: matrix.classificationCounts,
    oracleAgreement: matrix.oracle.agreement,
    clients: matrix.clients,
    matrixHash: matrix.matrixHash,
    roundTrip: { fieldsCompared: roundTripFields, mismatchedFields: roundTripMismatches },
    markdown: { checks: markdownChecks, missing: markdownMissing },
    hashes: { reportHashOk: hashOk, reportHashTotal: reports.length + 1, evidenceOk, evidenceTotal: reports.length },
    failures,
  };
  fs.writeFileSync(path.join(OUT_DIR, "export-summary.json"), `${JSON.stringify(summary, null, 2)}\n`);

  console.log(`export: ${reports.length}/64 per-combo reports built, ${factsTotal} facts`);
  console.log(`export: matrix ${matrix.reportId}, oracle agreement ${matrix.oracle.agreement}, matrix hash ${matrix.matrixHash.slice(0, 16)}…`);
  console.log(`export: round-trip fields compared ${roundTripFields}, mismatched ${roundTripMismatches}`);
  console.log(`export: Markdown coverage checks ${markdownChecks}, missing ${markdownMissing}`);
  console.log(`export: report hashes OK ${hashOk}/${reports.length + 1}, evidence hashes OK ${evidenceOk}/${reports.length}`);
  if (failures.length) {
    console.log(`FAILURES (${failures.length}):`);
    for (const f of failures.slice(0, 20)) console.log(`  - ${f}`);
    return 1;
  }
  console.log("=== test:export PASS ===");
  return 0;
}

process.exit(main());
