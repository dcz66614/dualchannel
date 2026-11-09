// T010 — API client for the local loopback API (same origin only).
// No external URLs are ever constructed here.

import type { Classification } from "./labels";

export interface FixtureFact {
  factId: string;
  sourcePaths: string[];
  expectedValue: unknown;
  required: boolean;
  expectedMultiplicity: number;
  allowedRepresentations: string[];
}

export interface FixtureSummary {
  fixtureId: string;
  category: string;
  expectedDisposition: string;
  facts: FixtureFact[];
  expectedClassification: Record<string, string>;
  sha256: string;
}

export interface ClientMatrix {
  id: string;
  version: string;
  fixtures: number;
  captures: number;
  linkable: number;
  meetsExpectation: number;
  factsTotal: number;
  requiredTotal: number;
  preservedRequired: number;
  retentionRate: number | null;
  classificationCounts: Record<Classification, number>;
}

export interface RunRecord {
  id: string;
  client: string;
  fixtureId: string;
  captureDir: string;
  envelopeRunId: string;
  status: string;
  createdAt: string;
}

export interface AnalysisFact {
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
  expectedClassification?: string;
  agreesWithExpected?: boolean | null;
  conflictOrigin: string;
  sourceConflict: boolean;
  evidence: { source: string[]; provider: string[] };
}

export interface Analysis {
  schemaVersion: string;
  fixtureId: string;
  clientId: string;
  facts: AnalysisFact[];
  summary: {
    counts: Record<Classification, number>;
    requiredTotal: number;
    preservedRequired: number;
    retentionRate: number | null;
    predictionAgreement: string;
  };
  problems: string[];
  fixtureSha256: string;
}

export interface Trace {
  run: RunRecord;
  fixtureId: string;
  client: string;
  envelopeRunId: string;
  mcp: {
    request: unknown;
    response: unknown;
    requestId: unknown;
    method: unknown;
    toolName: unknown;
    rawRequestSha256: unknown;
    rawResponseSha256: unknown;
    responseSeen: unknown;
    captureErrorCount: unknown;
  };
  provider: {
    model: unknown;
    messageCount: number;
    messages: Array<{ index: number; role: string; kind: string; excerpt: string; toolCalls: number }>;
    toolCallCount: number;
    path: unknown;
    requestIndex: unknown;
    containsToolResult: unknown;
    rawBodySha256: unknown;
    bodyBytes: number;
  };
  correlation: {
    mcpRequestId: unknown;
    providerRequestIndex: unknown;
    providerContainsToolResult: unknown;
    linkable: unknown;
  };
}

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`GET ${path} failed: ${res.status}`);
  return (await res.json()) as T;
}

export async function fetchClients(): Promise<{ clients: ClientMatrix[]; total: number; factsTotal: number; classificationCounts: Record<Classification, number> }> {
  return getJson("/api/clients");
}

export async function fetchFixtures(): Promise<{ fixtures: FixtureSummary[]; total: number }> {
  return getJson("/api/fixtures");
}

export async function createRun(client: string, fixtureId: string): Promise<RunRecord> {
  const res = await fetch("/api/runs", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ client, fixtureId }),
  });
  if (!res.ok) throw new Error(`POST /api/runs failed: ${res.status}`);
  return (await res.json()) as RunRecord;
}

export async function fetchTrace(runId: string): Promise<Trace> {
  return getJson(`/api/runs/${encodeURIComponent(runId)}/trace`);
}

export async function fetchAnalysis(runId: string): Promise<Analysis> {
  return getJson(`/api/runs/${encodeURIComponent(runId)}/analysis`);
}

export async function deleteRun(runId: string): Promise<void> {
  const res = await fetch(`/api/runs/${encodeURIComponent(runId)}`, { method: "DELETE" });
  if (!res.ok) throw new Error(`DELETE /api/runs/${runId} failed: ${res.status}`);
}

export async function fetchReportJson(runId: string): Promise<unknown> {
  return getJson(`/api/reports/${encodeURIComponent(runId)}.json`);
}

export async function fetchReportMarkdown(runId: string): Promise<string> {
  const res = await fetch(`/api/reports/${encodeURIComponent(runId)}.md`);
  if (!res.ok) throw new Error(`GET report markdown failed: ${res.status}`);
  return res.text();
}
