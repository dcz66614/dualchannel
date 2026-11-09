// T011 — report templates (DualChannel).
//
// Presentation only: the JSON skeleton shape and the Markdown section
// builders. This module owns NO assembly, NO hashing and NO
// verification — that lives in report.ts, which composes these
// templates. Keeping the two apart means a wording/layout change
// never touches the hash contract, and a hash change never touches
// the wording.
//
// The Markdown is written to be readable WITHOUT the Dashboard: every
// conclusion carries its fact id, classification, values and the
// original evidence location (mcp-response.json:<path> /
// provider-request.json:<path>), plus a "How to verify" section that
// tells a reader exactly how to recompute every hash from the raw
// evidence files.

import type { AnalysisReport, MatrixReport, ReportFact } from "./report.js";

/** JSON skeleton of a per-capture analysis report (field order is documentary; hashing canonicalises keys). */
export function jsonReportTemplate(): Record<string, unknown> {
  return {
    schemaVersion: "dualchannel.analysis-report.v1",
    reportId: "<clientId>-<fixtureId>",
    kind: "capture",
    clientId: "<cline|goose>",
    clientVersion: "<frozen client version>",
    fixtureId: "<DC-NNN>",
    fixtureCategory: "<text|nested-json|image|structured|error>",
    expectedDisposition: "<MODEL_VISIBLE|EXPECTED_CLIENT_HANDLED>",
    fixtureSha256: "<fixture self-hash, sha256 field excluded>",
    sourceTraceHash: "<sha256 of raw mcp-response.json bytes>",
    providerTraceHash: "<sha256 of raw provider-request.json bytes>",
    providerBodyCanonicalSha256: "<sha256 of canonical NORMALIZED provider body, or null>",
    analysisSha256: "<sha256 of the canonical T008 classifier output>",
    envelopeCanonicalSha256: "<canonical envelope hash from envelope.json, or null>",
    sourceRunId: "<envelope runId; recorded for traceability, EXCLUDED from reportHash>",
    counts: {
      PRESERVED: 0,
      MISSING: 0,
      DUPLICATED: 0,
      REWRITTEN: 0,
      CONFLICTED: 0,
      EXPECTED_CLIENT_HANDLED: 0,
      CAPTURE_INCOMPLETE: 0,
    },
    requiredTotal: 0,
    preservedRequired: 0,
    retentionRate: null,
    predictionAgreement: "0/0",
    oracle: {
      factsChecked: 0,
      agreed: 0,
      disagreed: 0,
      notChecked: 0,
      agreement: "0/0",
    },
    facts: [jsonFactTemplate()],
    problems: [],
    notes: [],
    reportHash: "<sha256 of canonical JSON of this report WITHOUT reportHash and WITHOUT sourceRunId>",
  };
}

/** JSON skeleton of one fact entry (PROJECT_BOOK §2.2 / IMPLEMENTATION_PLAN §7.3). */
export function jsonFactTemplate(): Record<string, unknown> {
  return {
    factId: "<fact id>",
    classification: "<PRESERVED|MISSING|DUPLICATED|REWRITTEN|CONFLICTED|EXPECTED_CLIENT_HANDLED|CAPTURE_INCOMPLETE>",
    expectedValue: null,
    observedValues: [],
    multiplicity: 0,
    allowedMultiplicity: 1,
    sourcePaths: ["<$.path in the MCP result>"],
    providerPaths: ["<$.path in the Provider request, or []>"],
    representation: "<text|json|json-text|image|none>",
    witness: "<classifier witness sentence>",
    expectedClassification: null,
    agreesWithExpected: null,
    conflictOrigin: "<none|source|client|both>",
    sourceConflict: false,
    evidence: {
      source: ["mcp-response.json:<sourcePath>"],
      provider: ["provider-request.json:<providerPath>"],
    },
    oracleVerdict: "<AGREE|DISAGREE|NOT_CHECKED>",
    oracleClassification: null,
    oracleMultiplicity: null,
    fixtureSha256: "<fixture self-hash>",
    sourceTraceHash: "<sha256 of raw mcp-response.json bytes>",
    providerTraceHash: "<sha256 of raw provider-request.json bytes>",
  };
}

/** JSON skeleton of the 64-combination matrix report. */
export function jsonMatrixTemplate(): Record<string, unknown> {
  return {
    schemaVersion: "dualchannel.matrix-report.v1",
    reportId: "matrix-64",
    kind: "matrix",
    clients: {
      cline: { version: "", fixtures: 0, captures: 0, linkable: 0, factsTotal: 0, requiredTotal: 0, preservedRequired: 0, retentionRate: null, classificationCounts: {} },
      goose: { version: "", fixtures: 0, captures: 0, linkable: 0, factsTotal: 0, requiredTotal: 0, preservedRequired: 0, retentionRate: null, classificationCounts: {} },
    },
    totalCombos: 0,
    factsTotal: 0,
    classificationCounts: {},
    oracle: { factsChecked: 0, agreed: 0, disagreed: 0, notChecked: 0, agreement: "0/0" },
    combos: [
      {
        clientId: "<cline|goose>",
        fixtureId: "<DC-NNN>",
        reportId: "<clientId>-<fixtureId>",
        reportHash: "<per-combo report hash>",
        fixtureSha256: "",
        sourceTraceHash: "",
        providerTraceHash: "",
        counts: {},
        retentionRate: null,
        predictionAgreement: "0/0",
        oracleAgreement: "0/0",
      },
    ],
    notes: [],
    matrixHash: "<sha256 of canonical JSON of this report WITHOUT matrixHash>",
  };
}

function escCell(s: string): string {
  return s.replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
}

function shortValue(v: unknown): string {
  const s = typeof v === "string" ? v : JSON.stringify(v);
  if (s === undefined) return "(undefined)";
  return s.length > 200 ? `${s.slice(0, 200)}…` : s;
}

function fmtRate(r: number | null): string {
  return r === null ? "n/a" : `${(r * 100).toFixed(1)}%`;
}

/** Markdown header + verdict summary for a per-capture report. */
export function markdownHeader(r: AnalysisReport): string {
  const lines: string[] = [];
  lines.push(`# DualChannel Forensic Report — ${r.fixtureId} / ${r.clientId}`);
  lines.push("");
  lines.push(`Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (\`mcp-response.json:<path>\` / \`provider-request.json:<path>\`).`);
  lines.push("");
  lines.push(`- Report ID: \`${r.reportId}\``);
  lines.push(`- Client: ${r.clientId} (version ${r.clientVersion})`);
  lines.push(`- Fixture: ${r.fixtureId} (category ${r.fixtureCategory}, expected disposition ${r.expectedDisposition})`);
  lines.push(`- Retention rate: ${fmtRate(r.retentionRate)} (${r.preservedRequired}/${r.requiredTotal} required facts preserved)`);
  lines.push(`- Prediction agreement: ${r.predictionAgreement} (classifier vs fixture expected classification)`);
  lines.push(`- Oracle agreement: ${r.oracle.agreement} (independent Python Oracle vs classifier, ${r.oracle.factsChecked} facts checked)`);
  if (r.problems.length > 0) {
    lines.push(`- Capture problems: ${r.problems.map(escCell).join("; ")}`);
  }
  lines.push("");
  return lines.join("\n");
}

/** Markdown classification-counts table for a per-capture report. */
export function markdownCountsTable(r: AnalysisReport): string {
  const lines: string[] = [];
  lines.push("## Classification counts");
  lines.push("");
  lines.push("| Classification | Count |");
  lines.push("| --- | ---: |");
  for (const [k, v] of Object.entries(r.counts)) lines.push(`| ${k} | ${v} |`);
  lines.push("");
  return lines.join("\n");
}

function markdownFactRow(f: ReportFact): string {
  const esc = escCell;
  const evidence = [...f.evidence.source, ...f.evidence.provider].join("; ") || "—";
  return `| ${esc(f.factId)} | ${esc(f.classification)} | ${esc(f.sourcePaths.join(", "))} | ${esc(f.providerPaths.join(", ") || "—")} | ${esc(shortValue(f.expectedValue))} | ${esc(shortValue(f.observedValues))} | ${f.multiplicity} / ${f.allowedMultiplicity} | ${esc(f.oracleVerdict)} | ${esc(evidence)} |`;
}

/** Markdown per-fact table + per-fact detail (witness, conflict origin, hashes). */
export function markdownFactsSection(r: AnalysisReport): string {
  const lines: string[] = [];
  lines.push("## Facts");
  lines.push("");
  lines.push("| Fact | Classification | Source paths | Provider paths | Expected value | Observed values | Count (observed / allowed) | Oracle | Evidence |");
  lines.push("| --- | --- | --- | --- | --- | --- | --- | --- | --- |");
  for (const f of r.facts) lines.push(markdownFactRow(f));
  lines.push("");
  for (const f of r.facts) {
    lines.push(`### ${f.factId} — ${f.classification}`);
    lines.push("");
    lines.push(`- Witness: ${f.witness}`);
    lines.push(`- Representation: ${f.representation}; conflict origin: ${f.conflictOrigin}${f.sourceConflict ? " (source conflict)" : ""}`);
    if (f.expectedClassification !== undefined && f.expectedClassification !== null) {
      lines.push(`- Expected classification: ${f.expectedClassification}; agrees with expected: ${f.agreesWithExpected === null || f.agreesWithExpected === undefined ? "n/a" : String(f.agreesWithExpected)}`);
    }
    lines.push(`- Oracle: ${f.oracleVerdict}${f.oracleClassification !== null && f.oracleClassification !== undefined ? ` (oracle classification ${f.oracleClassification}, multiplicity ${f.oracleMultiplicity})` : ""}`);
    lines.push(`- Source evidence: ${f.evidence.source.join("; ") || "—"}`);
    lines.push(`- Provider evidence: ${f.evidence.provider.join("; ") || "—"}`);
    lines.push(`- Fixture SHA-256: \`${f.fixtureSha256}\``);
    lines.push(`- Source trace SHA-256: \`${f.sourceTraceHash}\``);
    lines.push(`- Provider trace SHA-256: \`${f.providerTraceHash}\``);
    lines.push("");
  }
  return lines.join("\n");
}

/** Markdown hashes + how-to-verify section for a per-capture report. */
export function markdownHashesSection(r: AnalysisReport): string {
  const lines: string[] = [];
  lines.push("## Hashes");
  lines.push("");
  lines.push(`- Fixture SHA-256: \`${r.fixtureSha256}\``);
  lines.push(`- Source trace SHA-256 (raw \`mcp-response.json\` bytes): \`${r.sourceTraceHash}\``);
  lines.push(`- Provider trace SHA-256 (raw \`provider-request.json\` bytes): \`${r.providerTraceHash}\``);
  lines.push(`- Provider body canonical SHA-256 (normalized, rules N1–N6): \`${r.providerBodyCanonicalSha256 ?? "n/a"}\``);
  lines.push(`- Analysis SHA-256 (canonical T008 classifier output): \`${r.analysisSha256}\``);
  lines.push(`- Envelope canonical SHA-256: \`${r.envelopeCanonicalSha256 ?? "n/a"}\``);
  lines.push(`- Report hash (SHA-256 of the canonical report JSON without \`reportHash\` and without \`sourceRunId\`): \`${r.reportHash}\``);
  lines.push("");
  lines.push("## How to verify this report");
  lines.push("");
  lines.push("1. Recompute the report hash: take this report's JSON, remove the `reportHash` field and the `sourceRunId` field, serialize with sorted object keys and no whitespace, and SHA-256 it. It must equal `reportHash` above. (`npm run verify:report-hashes` does this independently.)");
  lines.push("2. Recompute the fixture hash: take the fixture file, remove its `sha256` field, serialize with sorted object keys and no whitespace, and SHA-256 it. It must equal the fixture SHA-256 above.");
  lines.push("3. Recompute the source trace hash: SHA-256 the raw bytes of `mcp-response.json` in the capture directory (a single trailing newline, added when the file was written, is ignored). It must equal the source trace SHA-256 above.");
  lines.push("4. Recompute the provider trace hash: SHA-256 the raw bytes of `provider-request.json` in the capture directory (same trailing-newline rule). It must equal the provider trace SHA-256 above.");
  lines.push("5. Every fact's evidence location names the exact file and JSONPath to re-read: `mcp-response.json:<sourcePath>` for the MCP side, `provider-request.json:<providerPath>` for the model-input side.");
  lines.push("");
  return lines.join("\n");
}

/** Markdown notes section (shared by capture and matrix reports). */
export function markdownNotesSection(notes: string[]): string {
  const lines: string[] = [];
  lines.push("## Notes");
  lines.push("");
  for (const n of notes) lines.push(`- ${n}`);
  lines.push("");
  return lines.join("\n");
}

/** Markdown header + totals for the 64-combination matrix report. */
export function markdownMatrixHeader(r: MatrixReport): string {
  const lines: string[] = [];
  lines.push("# DualChannel Forensic Report — 64-combination matrix (Cline × Goose × 32 fixtures)");
  lines.push("");
  lines.push("Standalone report. Readable without the Dashboard. Each row links one client–fixture combination to its per-combo report hash; every per-combo report carries the fact-level evidence locations and hashes needed to re-check it.");
  lines.push("");
  lines.push(`- Report ID: \`${r.reportId}\``);
  lines.push(`- Matrix hash (SHA-256 of the canonical matrix JSON without \`matrixHash\`): \`${r.matrixHash}\``);
  lines.push(`- Total combinations: ${r.totalCombos}; facts total: ${r.factsTotal}`);
  lines.push(`- Oracle agreement: ${r.oracle.agreement} (${r.oracle.factsChecked} facts checked)`);
  for (const [clientId, c] of Object.entries(r.clients)) {
    lines.push(`- ${clientId} ${c.version}: ${c.captures} captures, ${c.linkable} linkable, retention ${fmtRate(c.retentionRate)} (${c.preservedRequired}/${c.requiredTotal} required facts preserved)`);
  }
  lines.push("");
  lines.push("## Classification counts (all combinations)");
  lines.push("");
  lines.push("| Classification | Count |");
  lines.push("| --- | ---: |");
  for (const [k, v] of Object.entries(r.classificationCounts)) lines.push(`| ${k} | ${v} |`);
  lines.push("");
  return lines.join("\n");
}

/** Markdown per-combo table for the matrix report. */
export function markdownMatrixTable(r: MatrixReport): string {
  const lines: string[] = [];
  lines.push("## Combinations");
  lines.push("");
  lines.push("| Client | Fixture | Report hash | Fixture SHA-256 | Source trace SHA-256 | Provider trace SHA-256 | Retention | Prediction | Oracle |");
  lines.push("| --- | --- | --- | --- | --- | --- | --- | --- | --- |");
  for (const c of r.combos) {
    lines.push(
      `| ${c.clientId} | ${c.fixtureId} | \`${c.reportHash.slice(0, 16)}…\` | \`${c.fixtureSha256.slice(0, 16)}…\` | \`${c.sourceTraceHash.slice(0, 16)}…\` | \`${c.providerTraceHash.slice(0, 16)}…\` | ${fmtRate(c.retentionRate)} | ${c.predictionAgreement} | ${c.oracleAgreement} |`,
    );
  }
  lines.push("");
  lines.push("Full 64-character hashes live in the per-combo report JSON files (`reports/<client>-<fixture>.json`) and in `matrix-report.json`.");
  lines.push("");
  lines.push("## How to verify this report");
  lines.push("");
  lines.push("1. Recompute the matrix hash: take `matrix-report.json`, remove the `matrixHash` field, serialize with sorted object keys and no whitespace, and SHA-256 it. It must equal `matrixHash`. (`npm run verify:report-hashes` does this independently.)");
  lines.push("2. For any row, recompute that combination's report hash from its per-combo report JSON the same way and compare it with the row's `reportHash` in `matrix-report.json`.");
  lines.push("3. Each per-combo report documents how to recompute its fixture, source-trace and provider-trace hashes from the raw evidence files.");
  lines.push("");
  return lines.join("\n");
}
