// T010 — local read-only data layer for the Dashboard API.
//
// Reads ONLY local evidence produced by T003–T009:
//   fixtures/*.json, evidence/clients/matrix-summary.json and
//   evidence/clients/captures/<client>-<fixtureId>/*.
// Never reads user files, never touches the network, never computes
// classifications (it only re-serves the T008 classifier output).

import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

export type ClientId = "cline" | "goose";

export const CLIENTS: readonly ClientId[] = ["cline", "goose"] as const;

export type Classification =
  | "PRESERVED"
  | "MISSING"
  | "DUPLICATED"
  | "REWRITTEN"
  | "CONFLICTED"
  | "EXPECTED_CLIENT_HANDLED"
  | "CAPTURE_INCOMPLETE";

export const CLASSIFICATIONS: readonly Classification[] = [
  "PRESERVED",
  "MISSING",
  "DUPLICATED",
  "REWRITTEN",
  "CONFLICTED",
  "EXPECTED_CLIENT_HANDLED",
  "CAPTURE_INCOMPLETE",
] as const;

export function isClientId(v: unknown): v is ClientId {
  return v === "cline" || v === "goose";
}

export function emptyCounts(): Record<Classification, number> {
  return {
    PRESERVED: 0,
    MISSING: 0,
    DUPLICATED: 0,
    REWRITTEN: 0,
    CONFLICTED: 0,
    EXPECTED_CLIENT_HANDLED: 0,
    CAPTURE_INCOMPLETE: 0,
  };
}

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

export interface CaptureAnalysisFact {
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

export interface CaptureAnalysis {
  schemaVersion: string;
  fixtureId: string;
  clientId: string;
  facts: CaptureAnalysisFact[];
  summary: {
    counts: Record<Classification, number>;
    requiredTotal: number;
    preservedRequired: number;
    retentionRate: number | null;
    predictionAgreement: string;
  };
  problems: string[];
}

export interface ClientMatrix {
  id: ClientId;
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

export class DataError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function readJson<T>(path: string): T {
  try {
    return JSON.parse(readFileSync(path, "utf8")) as T;
  } catch (err) {
    throw new DataError(500, `cannot read JSON file ${path}: ${String((err as Error).message)}`);
  }
}

export function sha256Hex(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

/** Deterministic canonical JSON: sorted object keys, stable arrays. */
export function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`).join(",")}}`;
}

export class DataStore {
  readonly root: string;
  constructor(rootDir: string) {
    this.root = resolve(rootDir);
  }

  fixturePath(fixtureId: string): string {
    return join(this.root, "fixtures", `${fixtureId}.json`);
  }

  captureDir(client: ClientId, fixtureId: string): string {
    return join(this.root, "evidence", "clients", "captures", `${client}-${fixtureId}`);
  }

  listFixtureIds(): string[] {
    const dir = join(this.root, "fixtures");
    if (!existsSync(dir)) return [];
    return readdirSync(dir)
      .filter((f) => /^DC-\d{3}\.json$/.test(f))
      .map((f) => f.slice(0, -".json".length))
      .sort();
  }

  getFixture(fixtureId: string): FixtureSummary {
    if (!/^DC-\d{3}$/.test(fixtureId)) {
      throw new DataError(400, `invalid fixtureId: ${fixtureId}`);
    }
    const path = this.fixturePath(fixtureId);
    if (!existsSync(path)) throw new DataError(404, `fixture not found: ${fixtureId}`);
    const raw = readJson<Record<string, unknown>>(path);
    const facts = (raw.facts as FixtureFact[] | undefined) ?? [];
    return {
      fixtureId: raw.fixtureId as string,
      category: raw.category as string,
      expectedDisposition: raw.expectedDisposition as string,
      facts: facts.map((f) => ({
        factId: f.factId,
        sourcePaths: [...f.sourcePaths],
        expectedValue: f.expectedValue,
        required: f.required,
        expectedMultiplicity: f.expectedMultiplicity,
        allowedRepresentations: [...(f.allowedRepresentations ?? [])],
      })),
      expectedClassification: { ...((raw.expectedClassification as Record<string, string>) ?? {}) },
      sha256: raw.sha256 as string,
    };
  }

  listFixtures(): FixtureSummary[] {
    return this.listFixtureIds().map((id) => this.getFixture(id));
  }

  /** Matrix summary written by T009 (evidence/clients/matrix-summary.json). */
  matrixSummary(): Record<string, unknown> {
    const path = join(this.root, "evidence", "clients", "matrix-summary.json");
    if (!existsSync(path)) throw new DataError(500, "matrix-summary.json missing");
    return readJson<Record<string, unknown>>(path);
  }

  /** Per-client aggregates, computed ONLY from the stored T009 evidence. */
  clientsMatrix(): { clients: ClientMatrix[]; total: number; factsTotal: number; classificationCounts: Record<Classification, number> } {
    const matrix = this.matrixSummary();
    const versions = (matrix.clients as Record<string, string>) ?? {};
    const results = (matrix.results as Array<Record<string, unknown>>) ?? [];
    const clients: ClientMatrix[] = CLIENTS.map((id) => {
      const counts = emptyCounts();
      let factsTotal = 0;
      let requiredTotal = 0;
      let preservedRequired = 0;
      let captures = 0;
      let linkable = 0;
      let meets = 0;
      for (const r of results) {
        if (r.client !== id) continue;
        captures += 1;
        if (r.linkable === true) linkable += 1;
        if (r.meetsExpectation === true) meets += 1;
        const cc = r.classificationCounts as Record<string, number> | undefined;
        if (cc) {
          for (const c of CLASSIFICATIONS) counts[c] += cc[c] ?? 0;
          factsTotal += CLASSIFICATIONS.reduce((s, c) => s + (cc[c] ?? 0), 0);
        }
        // Retention comes from the stored classifier output, not recomputed here.
        const analysis = this.tryAnalysis(id, r.fixtureId as string);
        if (analysis) {
          requiredTotal += analysis.summary.requiredTotal;
          preservedRequired += analysis.summary.preservedRequired;
        }
      }
      return {
        id,
        version: versions[id] ?? "unknown",
        fixtures: this.listFixtureIds().length,
        captures,
        linkable,
        meetsExpectation: meets,
        factsTotal,
        requiredTotal,
        preservedRequired,
        retentionRate: requiredTotal > 0 ? preservedRequired / requiredTotal : null,
        classificationCounts: counts,
      };
    });
    const totalCounts = emptyCounts();
    for (const c of clients) for (const k of CLASSIFICATIONS) totalCounts[k] += c.classificationCounts[k];
    return {
      clients,
      total: (matrix.total as number) ?? 0,
      factsTotal: (matrix.factsTotal as number) ?? 0,
      classificationCounts: totalCounts,
    };
  }

  tryAnalysis(client: ClientId, fixtureId: string): CaptureAnalysis | null {
    const dir = this.captureDir(client, fixtureId);
    const classifierPath = join(dir, "analysis-classifier.json");
    const fallbackPath = join(dir, "analysis.json");
    const path = existsSync(classifierPath) ? classifierPath : existsSync(fallbackPath) ? fallbackPath : null;
    if (!path) return null;
    try {
      return readJson<CaptureAnalysis>(path);
    } catch {
      return null;
    }
  }

  getAnalysis(client: ClientId, fixtureId: string): CaptureAnalysis {
    const analysis = this.tryAnalysis(client, fixtureId);
    if (!analysis) throw new DataError(404, `no analysis evidence for ${client}-${fixtureId}`);
    return analysis;
  }

  captureExists(client: ClientId, fixtureId: string): boolean {
    return existsSync(join(this.captureDir(client, fixtureId), "analysis-classifier.json")) ||
      existsSync(join(this.captureDir(client, fixtureId), "analysis.json"));
  }

  getEnvelope(client: ClientId, fixtureId: string): Record<string, unknown> | null {
    const path = join(this.captureDir(client, fixtureId), "envelope.json");
    if (!existsSync(path)) return null;
    try {
      return readJson<Record<string, unknown>>(path);
    } catch {
      return null;
    }
  }

  readCaptureJson(client: ClientId, fixtureId: string, file: string): unknown | null {
    const path = join(this.captureDir(client, fixtureId), file);
    if (!existsSync(path)) return null;
    try {
      return readJson<unknown>(path);
    } catch {
      return null;
    }
  }
}
