// T005 — Run correlation (DualChannel).
// Pure functions + one small in-memory registry: no I/O, no network, no
// clock, no randomness.
//
// A correlation key is built from exactly five fields, in this order:
//   fixtureId, runId, clientId, requestId, toolName
// and is rendered as a JSON array string, e.g.
//   ["DC-019","RUN-...","cline","3","get_fixture"]
// so no separator can ever collide with field content, and a missing
// field is visible as an explicit `null` in the key — never silently
// filled in or guessed.
//
// Rules (PROJECT_BOOK §5.3 / §5.4, IMPLEMENTATION_PLAN §T005):
//   - requestId is the link between the MCP side and the Provider side.
//     Both sides must carry the same id for a pair to be `linked`.
//   - A missing request id is NEVER guessed: the entry is flagged
//     `missing: ["requestId"]`, status `missing-request-id`, linkable false.
//     Two entries with a missing request id share the `null` slot in the
//     key but are still not linkable — the status says so explicitly.
//   - A request id seen more than once inside one registry is flagged
//     `duplicate: true`, status `duplicate-request-id`, linkable false:
//     the id no longer identifies one pair, and no pairing is guessed.
//   - requestId normalisation follows the T004 envelope (`String(id)`):
//     JSON-RPC id 3 and "3" map to the same key slot. The raw id type is
//     not part of the key; the envelope already stores the string form.
//   - The key contains no timestamps, ports, pids or absolute paths, so
//     it is stable across re-runs of the same run/fixture/client/id/tool.

export type CorrelationStatus =
  | "linked"
  | "missing-request-id"
  | "missing-fixture-id"
  | "missing-run-id"
  | "missing-client-id"
  | "missing-tool-name"
  | "duplicate-request-id";

export interface CorrelationInput {
  fixtureId?: string | null;
  runId?: string | null;
  clientId?: string | null;
  clientVersion?: string | null;
  /** JSON-RPC request id: string, number, null or undefined (missing). */
  requestId?: unknown;
  toolName?: string | null;
  method?: string | null;
}

export interface CorrelationKeyResult {
  /** Stable key: JSON array of [fixtureId, runId, clientId, requestId, toolName]. */
  key: string;
  fixtureId: string | null;
  runId: string | null;
  clientId: string | null;
  /** Normalised request id (`String(id)`), or null when missing. */
  requestId: string | null;
  toolName: string | null;
  /** Field names that were missing (subset of fixtureId/runId/clientId/requestId/toolName). */
  missing: string[];
  /** True when this key was registered more than once in one registry. */
  duplicate: boolean;
  /** 1-based occurrence of this key inside its registry (1 when built standalone). */
  occurrence: number;
  status: CorrelationStatus;
  /** True only when status is "linked": all five fields present, id unique so far. */
  linkable: boolean;
}

/** Normalises a JSON-RPC request id to its key slot, or null when missing. */
export function normalizeRequestId(id: unknown): string | null {
  if (id === undefined || id === null) return null;
  const s = String(id);
  return s === "" ? null : s;
}

function nonEmpty(value: string | null | undefined): string | null {
  return typeof value === "string" && value !== "" ? value : null;
}

function statusFor(missing: string[], duplicate: boolean): CorrelationStatus {
  if (missing.includes("requestId")) return "missing-request-id";
  if (duplicate) return "duplicate-request-id";
  if (missing.includes("fixtureId")) return "missing-fixture-id";
  if (missing.includes("runId")) return "missing-run-id";
  if (missing.includes("clientId")) return "missing-client-id";
  if (missing.includes("toolName")) return "missing-tool-name";
  return "linked";
}

/**
 * Builds the stable correlation key for one side (or one envelope).
 * Pure and standalone: `duplicate` is always false and `occurrence` is 1;
 * use {@link CorrelationRegistry} when duplicates must be detected.
 */
export function buildCorrelationKey(input: CorrelationInput): CorrelationKeyResult {
  const fixtureId = nonEmpty(input.fixtureId);
  const runId = nonEmpty(input.runId);
  const clientId = nonEmpty(input.clientId);
  const requestId = normalizeRequestId(input.requestId);
  const toolName = nonEmpty(input.toolName);
  const missing: string[] = [];
  if (fixtureId === null) missing.push("fixtureId");
  if (runId === null) missing.push("runId");
  if (clientId === null) missing.push("clientId");
  if (requestId === null) missing.push("requestId");
  if (toolName === null) missing.push("toolName");
  const key = JSON.stringify([fixtureId, runId, clientId, requestId, toolName]);
  const status = statusFor(missing, false);
  return {
    key,
    fixtureId,
    runId,
    clientId,
    requestId,
    toolName,
    missing,
    duplicate: false,
    occurrence: 1,
    status,
    linkable: status === "linked",
  };
}

/**
 * In-memory registry for one run set: tracks how many times each key was
 * seen so duplicate request ids are flagged explicitly instead of silently
 * overwriting or guessing a pairing. When a key is seen a second time,
 * ALL entries sharing that key become `duplicate: true` with status
 * `duplicate-request-id` (missing-request-id still takes precedence for
 * entries whose id is absent). Entries are returned by reference, so a
 * result object obtained from an earlier `register` call reflects the
 * later duplicate flag.
 */
export class CorrelationRegistry {
  private readonly byKey = new Map<string, CorrelationKeyResult[]>();

  register(input: CorrelationInput): CorrelationKeyResult {
    const base = buildCorrelationKey(input);
    const group = this.byKey.get(base.key) ?? [];
    group.push(base);
    this.byKey.set(base.key, group);
    base.occurrence = group.length;
    if (group.length > 1) {
      for (const entry of group) {
        entry.duplicate = true;
        entry.occurrence = group.indexOf(entry) + 1;
        entry.status = statusFor(entry.missing, true);
        entry.linkable = entry.status === "linked";
      }
    }
    return base;
  }

  registerAll(inputs: CorrelationInput[]): CorrelationKeyResult[] {
    return inputs.map((input) => this.register(input));
  }

  entries(): CorrelationKeyResult[] {
    return [...this.byKey.values()].flat();
  }

  keys(): string[] {
    return [...this.byKey.keys()];
  }

  summary(): {
    total: number;
    distinctKeys: number;
    linked: number;
    missingRequestId: number;
    duplicateRequestId: number;
    missingOther: number;
    unlinked: number;
  } {
    const all = this.entries();
    const linked = all.filter((e) => e.status === "linked").length;
    const missingRequestId = all.filter((e) => e.status === "missing-request-id").length;
    const duplicateRequestId = all.filter((e) => e.status === "duplicate-request-id").length;
    const missingOther = all.filter(
      (e) =>
        e.status === "missing-fixture-id" ||
        e.status === "missing-run-id" ||
        e.status === "missing-client-id" ||
        e.status === "missing-tool-name",
    ).length;
    return {
      total: all.length,
      distinctKeys: this.byKey.size,
      linked,
      missingRequestId,
      duplicateRequestId,
      missingOther,
      unlinked: all.length - linked,
    };
  }
}

export interface SideRequestId {
  requestId?: unknown;
}

export type SideMatchStatus =
  | "matched"
  | "missing-mcp-request-id"
  | "missing-provider-request-id"
  | "mismatch";

/**
 * Matches one MCP side against one Provider side on request id alone.
 * Matched only when both ids are present and their normalised forms are
 * equal; every other outcome is named, never silently treated as a link.
 */
export function matchSides(
  mcp: SideRequestId,
  provider: SideRequestId,
): { matched: boolean; status: SideMatchStatus; requestId: string | null } {
  const mcpId = normalizeRequestId(mcp.requestId);
  const providerId = normalizeRequestId(provider.requestId);
  if (mcpId === null) {
    return { matched: false, status: "missing-mcp-request-id", requestId: null };
  }
  if (providerId === null) {
    return { matched: false, status: "missing-provider-request-id", requestId: mcpId };
  }
  if (mcpId !== providerId) {
    return { matched: false, status: "mismatch", requestId: mcpId };
  }
  return { matched: true, status: "matched", requestId: mcpId };
}

/** Minimal envelope shape accepted by {@link envelopeToCorrelationInput}. */
export interface EnvelopeLike {
  runId?: unknown;
  fixtureId?: unknown;
  client?: { id?: unknown; version?: unknown } | null;
  mcpTrace?: {
    requestId?: unknown;
    toolName?: unknown;
    method?: unknown;
    fixtureId?: unknown;
  } | null;
  providerTrace?: { requestId?: unknown; requestIndex?: unknown } | null;
  correlation?: { mcpRequestId?: unknown } | null;
}

/**
 * Extracts correlation fields from a capture envelope — both the T004
 * `dualchannel.capture.v1` shape (mcpTrace.requestId, providerTrace,
 * correlation.mcpRequestId) and the older S0 shape (same mcpTrace fields,
 * no correlation block). Provider request id falls back to the MCP
 * request id, matching the T004 envelope builder, which records the MCP
 * id on the provider trace when no separate provider id exists.
 */
export function envelopeToCorrelationInput(envelope: EnvelopeLike): CorrelationInput {
  const mcp = envelope.mcpTrace ?? {};
  const provider = envelope.providerTrace ?? {};
  const correlation = envelope.correlation ?? {};
  const requestId =
    mcp.requestId !== undefined && mcp.requestId !== null
      ? mcp.requestId
      : provider.requestId !== undefined && provider.requestId !== null
        ? provider.requestId
        : correlation.mcpRequestId;
  return {
    fixtureId:
      typeof envelope.fixtureId === "string"
        ? envelope.fixtureId
        : typeof mcp.fixtureId === "string"
          ? mcp.fixtureId
          : null,
    runId: typeof envelope.runId === "string" ? envelope.runId : null,
    clientId:
      envelope.client && typeof envelope.client.id === "string" ? envelope.client.id : null,
    clientVersion:
      envelope.client && typeof envelope.client.version === "string"
        ? envelope.client.version
        : null,
    requestId,
    toolName: typeof mcp.toolName === "string" ? mcp.toolName : null,
    method: typeof mcp.method === "string" ? mcp.method : null,
  };
}

export interface CorrelateEnvelopesResult {
  results: CorrelationKeyResult[];
  summary: ReturnType<CorrelationRegistry["summary"]>;
}

/** Correlates a set of envelopes (e.g. the 64 S0 captures) in one registry. */
export function correlateEnvelopes(envelopes: EnvelopeLike[]): CorrelateEnvelopesResult {
  const registry = new CorrelationRegistry();
  const results = registry.registerAll(envelopes.map(envelopeToCorrelationInput));
  return { results, summary: registry.summary() };
}
