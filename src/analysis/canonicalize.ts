// T008 — deterministic canonicalization (DualChannel).
//
// Canonical form for analysis output: sorted object keys, compact
// separators, deterministic ordering of fact lists — the form that
// hashes and Oracle comparisons are computed over (PROJECT_BOOK §9.3,
// IMPLEMENTATION_PLAN §8.2). Hash input EXCLUDES timestamps, random
// runIds, temporary ports, process IDs and absolute paths; the raw
// evidence hashes themselves are kept untouched.
//
// Provider-body normalization (rules N1–N6, same contract as the
// independent Oracle's documented rules — re-implemented here from
// that contract, not imported from the Oracle):
//   N1  Goose <current-time>...</current-time> in the user message's
//       <turn-context> block: wall-clock timestamp -> placeholder.
//   N2  Goose <working-directory>...</working-directory>: absolute
//       checkout path -> placeholder.
//   N3  Cline system-prompt <env> block "Date: M/D/YYYY" line:
//       wall-clock date -> placeholder (scoped to <env>...</env> only).
//   N4  Cline <env> block "Working Directory: <path>" line: absolute
//       path -> placeholder (scoped to <env>...</env> only).
//   N5  (DEFENSIVE) Goose <turn-budget>...</turn-budget>: remaining-
//       budget counter, volatile by construction -> placeholder.
//   N6  Any other occurrence of the literal project-root absolute path
//       anywhere in the body -> placeholder.
// Deliberately NOT normalized: tool_call ids, model name, tool
// definitions, and the tool-message content itself (the MCP result
// text carrying the facts).
//
// Pure functions only: no I/O, no network, no clock, no randomness.

import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const CANONICAL_SCHEMA_VERSION = "dualchannel.canonical.v1";

/** Keys that must never enter a canonical hash input (volatile by construction). */
export const VOLATILE_KEYS = new Set([
  "runId",
  "run_id",
  "timestamp",
  "timestamps",
  "createdAt",
  "created_at",
  "updatedAt",
  "updated_at",
  "startedAt",
  "finishedAt",
  "port",
  "mockPort",
  "pid",
  "processId",
  "process_id",
]);

const CURRENT_TIME_RE = /<current-time>.*?<\/current-time>/gs;
const WORKING_DIR_RE = /<working-directory>.*?<\/working-directory>/gs;
const TURN_BUDGET_RE = /<turn-budget>.*?<\/turn-budget>/gs;
const ENV_BLOCK_RE = /<env>.*?<\/env>/gs;
const ENV_DATE_RE = /Date: \d{1,2}\/\d{1,2}\/\d{4}/g;
const ENV_WD_RE = /Working Directory: [^\n]*/g;

/** Absolute path of this project's root, derived from this file's location. */
export function projectRoot(): string {
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
}

/** Apply rules N1–N6 to one string leaf of a Provider body. */
export function normalizeProviderBodyText(text: string, absolutePaths: readonly string[] = [projectRoot()]): string {
  let out = text;
  out = out.replace(CURRENT_TIME_RE, "<current-time><NORMALIZED></current-time>");
  out = out.replace(WORKING_DIR_RE, "<working-directory><NORMALIZED></working-directory>");
  out = out.replace(TURN_BUDGET_RE, "<turn-budget><NORMALIZED></turn-budget>");
  out = out.replace(ENV_BLOCK_RE, (block) =>
    block.replace(ENV_DATE_RE, "Date: <NORMALIZED>").replace(ENV_WD_RE, "Working Directory: <NORMALIZED>"),
  );
  for (const p of absolutePaths) {
    if (p) out = out.split(p).join("<NORMALIZED-PATH>");
  }
  return out;
}

/** Return a normalized deep copy of a parsed Provider body (input never mutated). */
export function normalizeProviderBody(body: unknown, absolutePaths: readonly string[] = [projectRoot()]): unknown {
  if (Array.isArray(body)) return body.map((v) => normalizeProviderBody(v, absolutePaths));
  if (body !== null && typeof body === "object") {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(body as Record<string, unknown>).sort()) {
      out[key] = normalizeProviderBody((body as Record<string, unknown>)[key], absolutePaths);
    }
    return out;
  }
  if (typeof body === "string") return normalizeProviderBodyText(body, absolutePaths);
  return body;
}

/** SHA-256 of the canonical JSON of the NORMALIZED Provider body (null when no body). */
export function providerBodyCanonicalSha256(providerBody: unknown): string | null {
  if (providerBody === null || providerBody === undefined) return null;
  return sha256Hex(canonicalJson(normalizeProviderBody(providerBody)));
}

/**
 * Deterministic canonical JSON: object keys sorted recursively,
 * compact separators, arrays in order. `undefined` has no JSON
 * representation and is rendered as null (documented, deterministic).
 */
export function canonicalJson(value: unknown): string {
  if (value === undefined) return "null";
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  const obj = value as Record<string, unknown>;
  return `{${Object.keys(obj)
    .sort()
    .map((k) => `${JSON.stringify(k)}:${canonicalJson(obj[k])}`)
    .join(",")}}`;
}

/** Alias: the canonical string form of a value. */
export function canonicalize(value: unknown): string {
  return canonicalJson(value);
}

export function sha256Hex(data: string | Buffer): string {
  return createHash("sha256").update(data).digest("hex");
}

/** SHA-256 of a value's canonical JSON. */
export function canonicalHash(value: unknown): string {
  return sha256Hex(canonicalJson(value));
}

/**
 * Recursively drop volatile keys (VOLATILE_KEYS) from a value.
 * String leaves are left untouched here — Provider-body text
 * normalization is normalizeProviderBody's job, applied by callers
 * that know the value is a Provider body.
 */
export function stripVolatile(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stripVolatile);
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      if (VOLATILE_KEYS.has(key)) continue;
      out[key] = stripVolatile((value as Record<string, unknown>)[key]);
    }
    return out;
  }
  return value;
}

export interface CanonicalFact {
  factId: string;
  classification: string;
  multiplicity: number;
  observedValues: unknown[];
}

export interface CanonicalAnalysis {
  schemaVersion: string;
  fixtureId: string;
  clientId: string;
  fixtureSha256?: string;
  mcpResponseSha256?: string | null;
  providerBodyCanonicalSha256?: string | null;
  facts: CanonicalFact[];
}

/**
 * Canonical form of one capture's analysis, for hashing and Oracle
 * comparison. Facts are sorted by factId; only the stable fields that
 * decide the verdict are kept (classification, multiplicity, observed
 * values). Volatile fields (runId, timestamps, ports, PIDs, absolute
 * paths) are excluded by construction — they are never read here.
 * `providerBodyCanonicalSha256` must be computed from the NORMALIZED
 * Provider body (providerBodyCanonicalSha256()); passing the raw body
 * hash would carry client-injected timestamps into the hash.
 */
export function canonicalAnalysis(input: {
  fixtureId: string;
  clientId: string;
  fixtureSha256?: string;
  mcpResponseSha256?: string | null;
  providerBodyCanonicalSha256?: string | null;
  facts: Array<{ factId: string; classification: string; multiplicity: number; observedValues: unknown[] }>;
}): CanonicalAnalysis {
  const facts = [...input.facts]
    .sort((a, b) => (a.factId < b.factId ? -1 : a.factId > b.factId ? 1 : 0))
    .map((f) => ({
      factId: f.factId,
      classification: f.classification,
      multiplicity: f.multiplicity,
      // Observed values are sorted by their canonical form (the
      // Oracle's sorted-distinct convention): order of discovery must
      // not change the hash.
      observedValues: [...f.observedValues].sort((a, b) =>
        canonicalJson(a) < canonicalJson(b) ? -1 : canonicalJson(a) > canonicalJson(b) ? 1 : 0,
      ),
    }));
  return {
    schemaVersion: CANONICAL_SCHEMA_VERSION,
    fixtureId: input.fixtureId,
    clientId: input.clientId,
    fixtureSha256: input.fixtureSha256,
    mcpResponseSha256: input.mcpResponseSha256 ?? null,
    providerBodyCanonicalSha256: input.providerBodyCanonicalSha256 ?? null,
    facts,
  };
}

/** SHA-256 of one capture's canonical analysis. */
export function canonicalAnalysisHash(input: Parameters<typeof canonicalAnalysis>[0]): string {
  return canonicalHash(canonicalAnalysis(input));
}

/** SHA-256 over a whole capture set's canonical analyses (sorted by client, then fixture). */
export function canonicalSetHash(analyses: Array<Parameters<typeof canonicalAnalysis>[0]>): string {
  const items = [...analyses]
    .sort((a, b) => `${a.clientId}/${a.fixtureId}`.localeCompare(`${b.clientId}/${b.fixtureId}`))
    .map((a) => canonicalAnalysis(a));
  return canonicalHash(items);
}
