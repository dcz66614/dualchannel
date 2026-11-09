// T011 — independent analysis report generator (DualChannel).
//
// Builds the §7.3 forensic report from ALREADY-FROZEN evidence only:
//   * the Capture Envelope (T004/T005) — trace hashes, run id, envelope hash;
//   * the fixture file (T006) — fixture hash, category, disposition;
//   * the T008 classifier output (analysis-classifier.json) — every
//     classification, value, multiplicity, witness and evidence
//     location, re-presented verbatim, NEVER recomputed here;
//   * the independent Python Oracle's analysis.json — per-fact
//     oracle verdict (AGREE / DISAGREE / NOT_CHECKED), re-presented
//     verbatim, never recomputed here.
//
// This module does NOT classify, does NOT read files, does NOT touch
// the network, the clock or randomness. All inputs are plain data
// supplied by the caller (scripts/tests read the files). That makes
// the generator pure, deterministic and independently re-runnable.
//
// Relationship to src/api/report.ts (T010) — NOT a fork, different
// contract, stated explicitly:
//   * T010 `buildReport` / `reportToMarkdown` serve the Dashboard API
//     (`GET /api/reports/:id.json|.md`, schema
//     `dualchannel.report.v1`). Its `runHash` covers the whole body
//     INCLUDING the volatile envelope runId, so it identifies one API
//     run, not a reproducible forensic artefact; and it carries no
//     oracle verdict, no conflict origin, no per-fact trace hashes
//     and no matrix view.
//   * This module (`dualchannel.analysis-report.v1` /
//     `dualchannel.matrix-report.v1`) is the §7.3 forensic contract:
//     per-fact fixture/source/provider trace hashes, oracle verdict,
//     conflict origin, expected-classification agreement, a 64-combo
//     matrix report, and a report hash whose input EXCLUDES the
//     volatile runId (and timestamps/ports/paths, per PLAN §8.2), so
//     the same evidence always yields the same hash and anyone can
//     recompute it from the raw files.
//   * Both consume the SAME T008 classifier output; neither computes
//     classifications. The API report is untouched by T011 and its
//     E2E still passes; this module shares only the canonical-hash
//     primitives from canonicalize.ts with it (via data.ts's copies
//     there — the canonical JSON algorithm is identical).
//   * If a future task unifies them, the API report must adopt this
//     module's hash input (exclude runId) and oracle fields — not the
//     other way round.
//
// Hash contract:
//   reportHash = SHA-256(canonicalJson(report WITHOUT reportHash AND
//   WITHOUT sourceRunId)). `sourceRunId` is recorded for traceability
//   but excluded, so re-running the export over the same frozen
//   evidence reproduces the hash exactly.
//   matrixHash = SHA-256(canonicalJson(matrix report WITHOUT
//   matrixHash)).
//
// Redaction contract (PROJECT_BOOK §11.1, PLAN §7.2):
//   the report contains ONLY hashes, relative evidence locations
//   (`mcp-response.json:<path>`), fixture ids, client ids/versions and
//   classifier witness text. It never contains raw Provider bodies,
//   envelope clientOutcome (ports/timings), absolute paths, real keys
//   or the dummy key. buildAnalysisReport/buildMatrixReport THROW if
//   any string in the assembled body contains the fixed dummy key
//   literal or an absolute home/tmp path — that would be a bug in the
//   inputs, and a report must fail loudly rather than leak it.

import { canonicalJson, sha256Hex } from "./canonicalize.js";
import type { CaptureClassification, Classification } from "./classify.js";
import {
  jsonFactTemplate,
  jsonMatrixTemplate,
  jsonReportTemplate,
  markdownCountsTable,
  markdownFactsSection,
  markdownHashesSection,
  markdownHeader,
  markdownMatrixHeader,
  markdownMatrixTable,
  markdownNotesSection,
} from "./report-templates.js";

export const ANALYSIS_REPORT_SCHEMA_VERSION = "dualchannel.analysis-report.v1";
export const MATRIX_REPORT_SCHEMA_VERSION = "dualchannel.matrix-report.v1";

export type OracleVerdict = "AGREE" | "DISAGREE" | "NOT_CHECKED";

export interface ReportFact {
  factId: string;
  classification: Classification;
  expectedValue: unknown;
  observedValues: unknown[];
  multiplicity: number;
  allowedMultiplicity: number;
  sourcePaths: string[];
  providerPaths: string[];
  representation: string;
  witness: string;
  expectedClassification?: string | null;
  agreesWithExpected?: boolean | null;
  conflictOrigin: string;
  sourceConflict: boolean;
  evidence: { source: string[]; provider: string[] };
  oracleVerdict: OracleVerdict;
  oracleClassification?: string | null;
  oracleMultiplicity?: number | null;
  fixtureSha256: string;
  sourceTraceHash: string;
  providerTraceHash: string;
}

export interface ReportOracleSummary {
  factsChecked: number;
  agreed: number;
  disagreed: number;
  notChecked: number;
  agreement: string;
}

export interface AnalysisReport {
  schemaVersion: typeof ANALYSIS_REPORT_SCHEMA_VERSION;
  reportId: string;
  kind: "capture";
  clientId: string;
  clientVersion: string;
  fixtureId: string;
  fixtureCategory: string;
  expectedDisposition: string;
  fixtureSha256: string;
  sourceTraceHash: string;
  providerTraceHash: string;
  providerBodyCanonicalSha256: string | null;
  analysisSha256: string;
  envelopeCanonicalSha256: string | null;
  /** Envelope runId, for traceability only — EXCLUDED from reportHash. */
  sourceRunId: string | null;
  counts: Record<Classification, number>;
  requiredTotal: number;
  preservedRequired: number;
  retentionRate: number | null;
  predictionAgreement: string;
  oracle: ReportOracleSummary;
  facts: ReportFact[];
  problems: string[];
  notes: string[];
  reportHash: string;
}

export interface MatrixCombo {
  clientId: string;
  fixtureId: string;
  reportId: string;
  reportHash: string;
  fixtureSha256: string;
  sourceTraceHash: string;
  providerTraceHash: string;
  counts: Record<Classification, number>;
  retentionRate: number | null;
  predictionAgreement: string;
  oracleAgreement: string;
}

export interface MatrixClientSummary {
  version: string;
  fixtures: number;
  captures: number;
  linkable: number;
  factsTotal: number;
  requiredTotal: number;
  preservedRequired: number;
  retentionRate: number | null;
  classificationCounts: Record<Classification, number>;
}

export interface MatrixReport {
  schemaVersion: typeof MATRIX_REPORT_SCHEMA_VERSION;
  reportId: string;
  kind: "matrix";
  clients: Record<string, MatrixClientSummary>;
  totalCombos: number;
  factsTotal: number;
  classificationCounts: Record<Classification, number>;
  oracle: ReportOracleSummary;
  combos: MatrixCombo[];
  notes: string[];
  matrixHash: string;
}

/** Minimal envelope shape the generator reads (a parsed envelope.json). */
export interface ReportEnvelopeInput {
  runId?: string | null;
  client?: { id?: string; version?: string };
  mcpTrace?: { rawResponseSha256?: string | null };
  providerTrace?: { rawBodySha256?: string | null };
  correlation?: { linkable?: boolean };
  canonicalSha256?: string | null;
}

/** Minimal fixture shape the generator reads (a parsed fixture file). */
export interface ReportFixtureInput {
  fixtureId: string;
  category: string;
  expectedDisposition: string;
  sha256: string;
}

/** One Oracle fact (from the Oracle's analysis.json), for the verdict. */
export interface OracleFactInput {
  factId: string;
  classification: string;
  multiplicity: number;
}

export interface BuildAnalysisReportInput {
  envelope: ReportEnvelopeInput;
  fixture: ReportFixtureInput;
  /** T008 classifier output (analysis-classifier.json), re-presented verbatim. */
  analysis: CaptureClassification;
  /** Oracle facts for this capture; facts absent here are NOT_CHECKED. */
  oracleFacts?: OracleFactInput[];
  clientVersion: string;
  /** Canonical (N1–N6 normalized) Provider-body hash, when known. */
  providerBodyCanonicalSha256?: string | null;
}

export const REPORT_NOTES: readonly string[] = [
  "Synthetic fixtures only; no real model, real MCP service, real account or real key involved.",
  "Local loopback only; no external request was made to produce this report.",
  "USER_VALUE_NOT_MEASURED: this report proves field-level observation, not market demand.",
  "Classifications are the T008 deterministic classifier output; this report does not compute classifications.",
  "Oracle verdicts are the independent Python Oracle's own classifications for the same capture; a DISAGREE means the two implementations differ and must be investigated, never averaged away.",
  "A low retention rate is an observation about the client, not a failure of this report: the report's job is to observe and classify accurately.",
] as const;

export const MATRIX_NOTES: readonly string[] = [
  "Synthetic fixtures only; no real model, real MCP service, real account or real key involved.",
  "Local loopback only; no external request was made to produce this report.",
  "USER_VALUE_NOT_MEASURED: this report proves field-level observation, not market demand.",
  "Per-combo reports live in reports/<client>-<fixture>.json/.md; each carries fact-level evidence locations and hashes.",
] as const;

/** The fields of an AnalysisReport that the report hash covers (everything except reportHash and sourceRunId). */
export function reportHashInput(report: AnalysisReport): Record<string, unknown> {
  const { reportHash: _rh, sourceRunId: _rid, ...rest } = report as unknown as Record<string, unknown>;
  void _rh;
  void _rid;
  return rest;
}

/** SHA-256 of the canonical report JSON (reportHash and sourceRunId excluded). */
export function computeReportHash(report: AnalysisReport): string {
  return sha256Hex(canonicalJson(reportHashInput(report)));
}

/** The fields of a MatrixReport that the matrix hash covers (everything except matrixHash). */
export function matrixHashInput(report: MatrixReport): Record<string, unknown> {
  const { matrixHash: _mh, ...rest } = report as unknown as Record<string, unknown>;
  void _mh;
  return rest;
}

/** SHA-256 of the canonical matrix JSON (matrixHash excluded). */
export function computeMatrixHash(report: MatrixReport): string {
  return sha256Hex(canonicalJson(matrixHashInput(report)));
}

const DUMMY_KEY = "DUALCHANNEL_LOCAL_ONLY";
const ABS_PATH_RE = /(?:\/home\/|\/Users\/|\/tmp\/|[A-Za-z]:\\|\/workspace\/)/;

/**
 * Fail loudly if any string leaf of the assembled report body carries
 * the fixed dummy key or an absolute path. Reports must never leak
 * either; a hit means a bad input, not something to redact silently.
 */
export function assertNoSensitiveContent(value: unknown, where: string): void {
  if (typeof value === "string") {
    if (value.includes(DUMMY_KEY)) {
      throw new Error(`report input ${where} contains the dummy key literal; refusing to build a report`);
    }
    if (ABS_PATH_RE.test(value)) {
      throw new Error(`report input ${where} contains an absolute path (${JSON.stringify(value.slice(0, 120))}); refusing to build a report`);
    }
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((v, i) => assertNoSensitiveContent(v, `${where}[${i}]`));
    return;
  }
  if (value !== null && typeof value === "object") {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      assertNoSensitiveContent(v, `${where}.${k}`);
    }
  }
}

function oracleVerdictFor(
  factId: string,
  classification: Classification,
  multiplicity: number,
  oracleByFact: Map<string, OracleFactInput>,
): { verdict: OracleVerdict; oracleClassification: string | null; oracleMultiplicity: number | null } {
  const o = oracleByFact.get(factId);
  if (!o) return { verdict: "NOT_CHECKED", oracleClassification: null, oracleMultiplicity: null };
  const agree = o.classification === classification && o.multiplicity === multiplicity;
  return {
    verdict: agree ? "AGREE" : "DISAGREE",
    oracleClassification: o.classification,
    oracleMultiplicity: o.multiplicity,
  };
}

export function buildAnalysisReport(input: BuildAnalysisReportInput): AnalysisReport {
  const { envelope, fixture, analysis, clientVersion } = input;
  const oracleByFact = new Map((input.oracleFacts ?? []).map((f) => [f.factId, f]));
  const sourceTraceHash = envelope.mcpTrace?.rawResponseSha256 ?? "";
  const providerTraceHash = envelope.providerTrace?.rawBodySha256 ?? "";
  if (!sourceTraceHash) throw new Error(`envelope for ${fixture.fixtureId}/${analysis.clientId} has no mcpTrace.rawResponseSha256`);
  if (!providerTraceHash) throw new Error(`envelope for ${fixture.fixtureId}/${analysis.clientId} has no providerTrace.rawBodySha256`);
  if (!fixture.sha256) throw new Error(`fixture ${fixture.fixtureId} has no sha256 field`);

  const facts: ReportFact[] = [...analysis.facts]
    .sort((a, b) => (a.factId < b.factId ? -1 : a.factId > b.factId ? 1 : 0))
    .map((f) => {
      const ov = oracleVerdictFor(f.factId, f.classification, f.multiplicity, oracleByFact);
      return {
        factId: f.factId,
        classification: f.classification,
        expectedValue: f.expectedValue,
        observedValues: [...f.observedValues],
        multiplicity: f.multiplicity,
        allowedMultiplicity: f.allowedMultiplicity,
        sourcePaths: [...f.sourcePaths],
        providerPaths: [...f.providerPaths],
        representation: f.representation,
        witness: f.witness,
        expectedClassification: f.expectedClassification ?? null,
        agreesWithExpected: f.agreesWithExpected ?? null,
        conflictOrigin: f.conflictOrigin,
        sourceConflict: f.sourceConflict,
        evidence: { source: [...f.evidence.source], provider: [...f.evidence.provider] },
        oracleVerdict: ov.verdict,
        oracleClassification: ov.oracleClassification,
        oracleMultiplicity: ov.oracleMultiplicity,
        fixtureSha256: fixture.sha256,
        sourceTraceHash,
        providerTraceHash,
      };
    });

  const oracle: ReportOracleSummary = {
    factsChecked: facts.filter((f) => f.oracleVerdict !== "NOT_CHECKED").length,
    agreed: facts.filter((f) => f.oracleVerdict === "AGREE").length,
    disagreed: facts.filter((f) => f.oracleVerdict === "DISAGREE").length,
    notChecked: facts.filter((f) => f.oracleVerdict === "NOT_CHECKED").length,
    agreement: `${facts.filter((f) => f.oracleVerdict === "AGREE").length}/${facts.filter((f) => f.oracleVerdict !== "NOT_CHECKED").length}`,
  };

  const body: Omit<AnalysisReport, "reportHash"> = {
    schemaVersion: ANALYSIS_REPORT_SCHEMA_VERSION,
    reportId: `${analysis.clientId}-${fixture.fixtureId}`,
    kind: "capture",
    clientId: analysis.clientId,
    clientVersion,
    fixtureId: fixture.fixtureId,
    fixtureCategory: fixture.category,
    expectedDisposition: fixture.expectedDisposition,
    fixtureSha256: fixture.sha256,
    sourceTraceHash,
    providerTraceHash,
    providerBodyCanonicalSha256: input.providerBodyCanonicalSha256 ?? null,
    analysisSha256: sha256Hex(canonicalJson(analysis)),
    envelopeCanonicalSha256: envelope.canonicalSha256 ?? null,
    sourceRunId: envelope.runId ?? null,
    counts: { ...analysis.summary.counts },
    requiredTotal: analysis.summary.requiredTotal,
    preservedRequired: analysis.summary.preservedRequired,
    retentionRate: analysis.summary.retentionRate,
    predictionAgreement: analysis.summary.predictionAgreement,
    oracle,
    facts,
    problems: [...analysis.problems],
    notes: [...REPORT_NOTES],
    // reportHash filled below.
  } as Omit<AnalysisReport, "reportHash">;
  assertNoSensitiveContent(body, "report body");
  const reportHash = sha256Hex(canonicalJson(reportHashInput({ ...body, reportHash: "" } as AnalysisReport)));
  return { ...body, reportHash };
}

const EMPTY_COUNTS: Record<Classification, number> = {
  PRESERVED: 0,
  MISSING: 0,
  DUPLICATED: 0,
  REWRITTEN: 0,
  CONFLICTED: 0,
  EXPECTED_CLIENT_HANDLED: 0,
  CAPTURE_INCOMPLETE: 0,
};

export function buildMatrixReport(reports: AnalysisReport[], linkableById?: Map<string, boolean>): MatrixReport {
  const sorted = [...reports].sort((a, b) =>
    `${a.clientId}/${a.fixtureId}`.localeCompare(`${b.clientId}/${b.fixtureId}`),
  );
  const counts: Record<Classification, number> = { ...EMPTY_COUNTS };
  let factsTotal = 0;
  const oracle: ReportOracleSummary = { factsChecked: 0, agreed: 0, disagreed: 0, notChecked: 0, agreement: "0/0" };
  const clients: Record<string, MatrixClientSummary> = {};
  const combos: MatrixCombo[] = sorted.map((r) => {
    for (const k of Object.keys(counts) as Classification[]) counts[k] += r.counts[k] ?? 0;
    factsTotal += r.facts.length;
    oracle.factsChecked += r.oracle.factsChecked;
    oracle.agreed += r.oracle.agreed;
    oracle.disagreed += r.oracle.disagreed;
    oracle.notChecked += r.oracle.notChecked;
    const c = (clients[r.clientId] ??= {
      version: r.clientVersion,
      fixtures: 0,
      captures: 0,
      linkable: 0,
      factsTotal: 0,
      requiredTotal: 0,
      preservedRequired: 0,
      retentionRate: null,
      classificationCounts: { ...EMPTY_COUNTS },
    });
    c.fixtures += 1;
    c.captures += 1;
    if (linkableById?.get(r.reportId) ?? true) c.linkable += 1;
    c.factsTotal += r.facts.length;
    c.requiredTotal += r.requiredTotal;
    c.preservedRequired += r.preservedRequired;
    for (const k of Object.keys(counts) as Classification[]) c.classificationCounts[k] += r.counts[k] ?? 0;
    return {
      clientId: r.clientId,
      fixtureId: r.fixtureId,
      reportId: r.reportId,
      reportHash: r.reportHash,
      fixtureSha256: r.fixtureSha256,
      sourceTraceHash: r.sourceTraceHash,
      providerTraceHash: r.providerTraceHash,
      counts: { ...r.counts },
      retentionRate: r.retentionRate,
      predictionAgreement: r.predictionAgreement,
      oracleAgreement: r.oracle.agreement,
    };
  });
  for (const c of Object.values(clients)) {
    c.retentionRate = c.requiredTotal > 0 ? c.preservedRequired / c.requiredTotal : null;
  }
  oracle.agreement = `${oracle.agreed}/${oracle.factsChecked}`;
  const body: Omit<MatrixReport, "matrixHash"> = {
    schemaVersion: MATRIX_REPORT_SCHEMA_VERSION,
    reportId: `matrix-${sorted.length}`,
    kind: "matrix",
    clients,
    totalCombos: sorted.length,
    factsTotal,
    classificationCounts: counts,
    oracle,
    combos,
    notes: [...MATRIX_NOTES],
  } as Omit<MatrixReport, "matrixHash">;
  assertNoSensitiveContent(body, "matrix body");
  const matrixHash = sha256Hex(canonicalJson(matrixHashInput({ ...body, matrixHash: "" } as MatrixReport)));
  return { ...body, matrixHash };
}

/** Serialize a report to JSON (2-space indent + trailing newline, the on-disk form). */
export function serializeReport(report: AnalysisReport | MatrixReport): string {
  return `${JSON.stringify(report, null, 2)}\n`;
}

/** Parse + structurally validate a per-capture report JSON string. Throws on invalid input. */
export function parseAnalysisReport(text: string): AnalysisReport {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (err) {
    throw new Error(`report JSON is not valid JSON: ${String((err as Error).message)}`);
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("report JSON must be a JSON object");
  }
  const r = parsed as Record<string, unknown>;
  if (r.schemaVersion !== ANALYSIS_REPORT_SCHEMA_VERSION) {
    throw new Error(`unexpected report schemaVersion: ${String(r.schemaVersion)}`);
  }
  if (r.kind !== "capture") throw new Error(`unexpected report kind: ${String(r.kind)}`);
  const required = [
    "reportId", "clientId", "clientVersion", "fixtureId", "fixtureCategory",
    "expectedDisposition", "fixtureSha256", "sourceTraceHash", "providerTraceHash",
    "analysisSha256", "counts", "facts", "reportHash",
  ];
  for (const k of required) {
    if (!(k in r)) throw new Error(`report JSON is missing required field: ${k}`);
  }
  if (!Array.isArray(r.facts)) throw new Error("report JSON facts must be an array");
  const factRequired = [
    "factId", "classification", "expectedValue", "observedValues", "multiplicity",
    "allowedMultiplicity", "sourcePaths", "providerPaths", "witness",
    "evidence", "oracleVerdict", "fixtureSha256", "sourceTraceHash", "providerTraceHash",
  ];
  (r.facts as Array<Record<string, unknown>>).forEach((f, i) => {
    for (const k of factRequired) {
      if (!(k in f)) throw new Error(`report JSON fact ${i} is missing required field: ${k}`);
    }
    const ev = f.evidence as Record<string, unknown> | undefined;
    if (!ev || !Array.isArray(ev.source) || !Array.isArray(ev.provider)) {
      throw new Error(`report JSON fact ${i} has malformed evidence locations`);
    }
  });
  return parsed as AnalysisReport;
}

/** Parse + structurally validate a matrix report JSON string. Throws on invalid input. */
export function parseMatrixReport(text: string): MatrixReport {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (err) {
    throw new Error(`matrix report JSON is not valid JSON: ${String((err as Error).message)}`);
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("matrix report JSON must be a JSON object");
  }
  const r = parsed as Record<string, unknown>;
  if (r.schemaVersion !== MATRIX_REPORT_SCHEMA_VERSION) {
    throw new Error(`unexpected matrix schemaVersion: ${String(r.schemaVersion)}`);
  }
  if (r.kind !== "matrix") throw new Error(`unexpected matrix kind: ${String(r.kind)}`);
  for (const k of ["reportId", "clients", "totalCombos", "factsTotal", "classificationCounts", "oracle", "combos", "matrixHash"]) {
    if (!(k in r)) throw new Error(`matrix report JSON is missing required field: ${k}`);
  }
  if (!Array.isArray(r.combos)) throw new Error("matrix report JSON combos must be an array");
  if (r.combos.length !== r.totalCombos) throw new Error("matrix report totalCombos does not match combos length");
  return parsed as MatrixReport;
}

/** Round-trip: serialize -> parse -> canonical-compare. Returns field-comparison counts. */
export function roundTripReport(report: AnalysisReport): { equal: boolean; fieldsCompared: number; mismatchedFields: string[] } {
  const parsed = parseAnalysisReport(serializeReport(report));
  const mismatched: string[] = [];
  let fieldsCompared = 0;
  const compare = (path: string, a: unknown, b: unknown) => {
    fieldsCompared += 1;
    if (canonicalJson(a) !== canonicalJson(b)) mismatched.push(path);
  };
  for (const k of Object.keys(report)) compare(k, (report as unknown as Record<string, unknown>)[k], (parsed as unknown as Record<string, unknown>)[k]);
  report.facts.forEach((f, i) => {
    for (const k of Object.keys(f)) compare(`facts[${i}].${k}`, (f as unknown as Record<string, unknown>)[k], ((parsed.facts[i] as unknown) as Record<string, unknown>)[k]);
  });
  return { equal: mismatched.length === 0, fieldsCompared, mismatchedFields: mismatched };
}

/** Verify a report's own hash (recomputed from the body, never trusted from the field). */
export function verifyReportHash(report: AnalysisReport): { ok: boolean; expected: string; actual: string } {
  const actual = computeReportHash(report);
  return { ok: actual === report.reportHash, expected: report.reportHash, actual };
}

/** Verify a matrix report's own hash (recomputed from the body). */
export function verifyMatrixHash(report: MatrixReport): { ok: boolean; expected: string; actual: string } {
  const actual = computeMatrixHash(report);
  return { ok: actual === report.matrixHash, expected: report.matrixHash, actual };
}

export interface EvidenceHashCheck {
  name: string;
  expected: string | null;
  actual: string | null;
  ok: boolean;
  detail: string;
}

export interface EvidenceHashResult {
  ok: boolean;
  checks: EvidenceHashCheck[];
  mismatches: string[];
}

/**
 * Recompute a report's evidence hashes from raw bytes supplied by the
 * caller (`readFile` maps a relative evidence name to its exact bytes,
 * or null when missing). Checks:
 *   1. fixture self-hash — parse `fixtures/<fixtureId>.json`, drop its
 *      `sha256` field, canonical-JSON it, SHA-256 it;
 *   2. source trace hash — SHA-256 of `mcp-response.json` bytes
 *      (one trailing newline tolerated, per the envelope convention);
 *   3. provider trace hash — SHA-256 of `provider-request.json` bytes
 *      (same trailing-newline rule);
 *   4. the report's own hash (verifyReportHash).
 * Never trusts a hash stated in the report itself.
 */
export function verifyEvidenceHashes(
  report: AnalysisReport,
  readFile: (name: string) => Buffer | string | null,
): EvidenceHashResult {
  const checks: EvidenceHashCheck[] = [];
  const mismatches: string[] = [];
  const push = (c: EvidenceHashCheck) => {
    checks.push(c);
    if (!c.ok) mismatches.push(`${c.name}: ${c.detail}`);
  };

  // 1. fixture self-hash.
  const fixtureName = `fixtures/${report.fixtureId}.json`;
  const fixtureRaw = readFile(fixtureName);
  if (fixtureRaw === null) {
    push({ name: "fixture", expected: report.fixtureSha256, actual: null, ok: false, detail: `${fixtureName} missing` });
  } else {
    try {
      const fixtureObj = JSON.parse(typeof fixtureRaw === "string" ? fixtureRaw : fixtureRaw.toString("utf8")) as Record<string, unknown>;
      const { sha256: _s, ...rest } = fixtureObj;
      void _s;
      const actual = sha256Hex(canonicalJson(rest));
      push({
        name: "fixture", expected: report.fixtureSha256, actual,
        ok: actual === report.fixtureSha256,
        detail: actual === report.fixtureSha256 ? "matches" : `recomputed ${actual.slice(0, 16)}… != declared ${report.fixtureSha256.slice(0, 16)}…`,
      });
    } catch (err) {
      push({ name: "fixture", expected: report.fixtureSha256, actual: null, ok: false, detail: `cannot parse ${fixtureName}: ${String((err as Error).message)}` });
    }
  }

  // 2 & 3. raw trace bytes (trailing-newline tolerant, per envelope convention).
  for (const [name, file, expected] of [
    ["source trace", "mcp-response.json", report.sourceTraceHash],
    ["provider trace", "provider-request.json", report.providerTraceHash],
  ] as const) {
    const raw = readFile(file);
    if (raw === null) {
      push({ name, expected, actual: null, ok: false, detail: `${file} missing` });
      continue;
    }
    const buf = typeof raw === "string" ? Buffer.from(raw, "utf8") : raw;
    const exact = sha256Hex(buf) === expected;
    const trimmed =
      buf.length > 0 && buf[buf.length - 1] === 0x0a && sha256Hex(buf.subarray(0, buf.length - 1)) === expected;
    const actual = sha256Hex(buf);
    push({
      name, expected, actual,
      ok: exact || trimmed,
      detail: exact ? "matches" : trimmed ? "matches after removing one trailing newline" : `recomputed ${actual.slice(0, 16)}… != declared ${expected.slice(0, 16)}…`,
    });
  }

  // 4. report's own hash.
  const rh = verifyReportHash(report);
  push({
    name: "report hash", expected: rh.expected, actual: rh.actual,
    ok: rh.ok, detail: rh.ok ? "matches" : "recomputed report hash differs from declared reportHash",
  });

  return { ok: mismatches.length === 0, checks, mismatches };
}

/** Markdown forensic report for one capture (standalone-readable, no Dashboard needed). */
export function reportToMarkdown(report: AnalysisReport): string {
  return [
    markdownHeader(report),
    markdownCountsTable(report),
    markdownFactsSection(report),
    markdownHashesSection(report),
    markdownNotesSection(report.notes),
  ].join("\n");
}

/** Markdown forensic report for the 64-combination matrix. */
export function matrixReportToMarkdown(report: MatrixReport): string {
  return [
    markdownMatrixHeader(report),
    markdownMatrixTable(report),
    markdownNotesSection(report.notes),
  ].join("\n");
}

/** Templates (separate module) re-exported for callers that need the skeleton shape. */
export { jsonFactTemplate, jsonMatrixTemplate, jsonReportTemplate };
