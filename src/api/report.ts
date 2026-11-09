// T010 — deterministic JSON / Markdown report builder.
//
// Assembles a report ONLY from already-frozen evidence: the fixture
// file, the T008 classifier output (analysis-classifier.json) and the
// capture envelope. No classification is computed here; the report
// re-presents the classifier's facts and hashes them canonically.

import { sha256Hex, stableStringify, type CaptureAnalysis, type DataStore, type FixtureSummary } from "./data.js";

export interface RunRecord {
  id: string;
  client: string;
  fixtureId: string;
  captureDir: string;
  envelopeRunId: string;
  status: "complete";
  createdAt: string;
}

export interface ReportJson {
  schemaVersion: "dualchannel.report.v1";
  reportId: string;
  runId: string;
  client: string;
  fixtureId: string;
  clientVersion: string;
  fixtureSha256: string;
  mcpResponseSha256: string | null;
  providerBodySha256: string | null;
  analysisSha256: string;
  counts: Record<string, number>;
  retentionRate: number | null;
  predictionAgreement: string;
  facts: Array<{
    factId: string;
    classification: string;
    expectedValue: unknown;
    observedValues: unknown[];
    multiplicity: number;
    allowedMultiplicity: number;
    sourcePaths: string[];
    providerPaths: string[];
    evidence: { source: string[]; provider: string[] };
    witness: string;
  }>;
  notes: string[];
  runHash: string;
}

function shortValue(v: unknown): string {
  const s = typeof v === "string" ? v : JSON.stringify(v);
  if (s === undefined) return "(undefined)";
  return s.length > 200 ? `${s.slice(0, 200)}…` : s;
}

export function buildReport(
  store: DataStore,
  run: RunRecord,
  fixture: FixtureSummary,
  analysis: CaptureAnalysis,
  clientVersion: string,
): ReportJson {
  const envelope = store.getEnvelope(run.client as "cline" | "goose", run.fixtureId);
  const mcpTrace = (envelope?.mcpTrace as Record<string, unknown> | undefined) ?? {};
  const providerTrace = (envelope?.providerTrace as Record<string, unknown> | undefined) ?? {};
  const analysisRaw = JSON.stringify(analysis);
  const body: Omit<ReportJson, "runHash"> = {
    schemaVersion: "dualchannel.report.v1",
    reportId: run.id,
    runId: run.envelopeRunId,
    client: run.client,
    fixtureId: run.fixtureId,
    clientVersion,
    fixtureSha256: fixture.sha256,
    mcpResponseSha256: (mcpTrace.rawResponseSha256 as string | undefined) ?? null,
    providerBodySha256: (providerTrace.rawBodySha256 as string | undefined) ?? null,
    analysisSha256: sha256Hex(analysisRaw),
    counts: { ...analysis.summary.counts },
    retentionRate: analysis.summary.retentionRate,
    predictionAgreement: analysis.summary.predictionAgreement,
    facts: analysis.facts.map((f) => ({
      factId: f.factId,
      classification: f.classification,
      expectedValue: f.expectedValue,
      observedValues: f.observedValues,
      multiplicity: f.multiplicity,
      allowedMultiplicity: f.allowedMultiplicity,
      sourcePaths: [...f.sourcePaths],
      providerPaths: [...f.providerPaths],
      evidence: { source: [...f.evidence.source], provider: [...f.evidence.provider] },
      witness: f.witness,
    })),
    notes: [
      "Synthetic fixtures only; no real model, real MCP service, real account or real key involved.",
      "Local loopback only; no external request was made to produce this report.",
      "USER_VALUE_NOT_MEASURED: this report proves field-level observation, not market demand.",
      "Classifications are the T008 deterministic classifier output; the UI and this report do not compute classifications.",
    ],
  };
  const runHash = sha256Hex(stableStringify(body));
  return { ...body, runHash };
}

export function reportToMarkdown(report: ReportJson): string {
  const lines: string[] = [];
  lines.push(`# DualChannel Report — ${report.fixtureId} / ${report.client}`);
  lines.push("");
  lines.push(`- Report ID: \`${report.reportId}\``);
  lines.push(`- Run ID: \`${report.runId}\``);
  lines.push(`- Client: ${report.client} (version ${report.clientVersion})`);
  lines.push(`- Fixture: ${report.fixtureId}`);
  lines.push(`- Fixture SHA-256: \`${report.fixtureSha256}\``);
  lines.push(`- MCP response SHA-256: \`${report.mcpResponseSha256 ?? "n/a"}\``);
  lines.push(`- Provider body SHA-256: \`${report.providerBodySha256 ?? "n/a"}\``);
  lines.push(`- Analysis SHA-256: \`${report.analysisSha256}\``);
  lines.push(`- Run hash (SHA-256 of canonical report JSON): \`${report.runHash}\``);
  lines.push(`- Retention rate: ${report.retentionRate === null ? "n/a" : `${(report.retentionRate * 100).toFixed(1)}%`}`);
  lines.push(`- Prediction agreement: ${report.predictionAgreement}`);
  lines.push("");
  lines.push("## Classification counts");
  lines.push("");
  lines.push("| Classification | Count |");
  lines.push("| --- | ---: |");
  for (const [k, v] of Object.entries(report.counts)) lines.push(`| ${k} | ${v} |`);
  lines.push("");
  lines.push("## Facts");
  lines.push("");
  lines.push("| Fact | Classification | Source paths | Provider paths | Expected value | Observed values | Count (observed / allowed) | Evidence |");
  lines.push("| --- | --- | --- | --- | --- | --- | --- | --- |");
  for (const f of report.facts) {
    const esc = (s: string) => s.replace(/\|/g, "\\|").replace(/\n/g, " ");
    lines.push(
      `| ${esc(f.factId)} | ${esc(f.classification)} | ${esc(f.sourcePaths.join(", "))} | ${esc(f.providerPaths.join(", ") || "—")} | ${esc(shortValue(f.expectedValue))} | ${esc(shortValue(f.observedValues))} | ${f.multiplicity} / ${f.allowedMultiplicity} | ${esc([...f.evidence.source, ...f.evidence.provider].join("; "))} |`,
    );
  }
  lines.push("");
  lines.push("## Notes");
  lines.push("");
  for (const n of report.notes) lines.push(`- ${n}`);
  lines.push("");
  return lines.join("\n");
}
