// T004 — Capture Envelope generation (DualChannel).
// Pure functions: no I/O, no network, no clock, no randomness. The caller
// supplies the raw bytes it already saved; this module only hashes them,
// assembles the envelope in the frozen `dualchannel.capture.v1` shape
// (PROJECT_BOOK §6.2 / IMPLEMENTATION_PLAN §7.2), and derives the
// canonical hash whose inputs EXCLUDE timestamps, random runId, temporary
// ports, process ids and absolute paths (PLAN §7.2 / §8.2).
//
// The raw MCP request/response and the raw Provider body are NEVER
// normalised here: their SHA-256 is computed over the exact bytes the
// caller passes in, and the envelope records the file that holds those
// exact bytes so the hash can be recomputed independently.
import { sha256Hex } from "../proxy/frame-reader.js";

export const CAPTURE_SCHEMA_VERSION = "dualchannel.capture.v1";

export { sha256Hex };

/** Deterministic JSON: object keys sorted recursively, no whitespace. */
export function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`).join(",")}}`;
}

export interface CaptureErrorRecord {
  code: string;
  message: string;
  direction: "client-to-server" | "server-to-client";
  frameSha256: string;
}

export interface RedactionSummary {
  authorization: "<REDACTED>" | "absent";
  /** Lower-cased names of the headers whose values were redacted. Values never appear. */
  redactedHeaders: string[];
  note: string;
}

const SENSITIVE_HEADER = /^(authorization|proxy-authorization|x-api-key|api-key|cookie)$/i;
const SENSITIVE_NAME_PART = /token|secret|password|passwd|api[-_]?key|auth|credential/i;

/** Names of headers whose values must never be recorded. Values are never returned. */
export function sensitiveHeaderNames(
  headers: Record<string, string | string[] | undefined>,
): string[] {
  const names: string[] = [];
  for (const name of Object.keys(headers)) {
    if (SENSITIVE_HEADER.test(name) || SENSITIVE_NAME_PART.test(name)) {
      names.push(name.toLowerCase());
    }
  }
  return [...new Set(names)].sort();
}

/** Redaction summary for an envelope: header names only, never values. */
export function summarizeRedaction(
  headers: Record<string, string | string[] | undefined>,
): RedactionSummary {
  const redacted = sensitiveHeaderNames(headers);
  return {
    authorization:
      Object.keys(headers).some((n) => n.toLowerCase() === "authorization")
        ? "<REDACTED>"
        : "absent",
    redactedHeaders: redacted,
    note: "Authorization and other credential headers are redacted in the mock log; the only key used is the fixed dummy key (value redacted); no real keys, accounts or user paths are recorded.",
  };
}

/** Header map with sensitive values replaced by "<REDACTED>" (for logs). */
export function redactHeaders(
  headers: Record<string, string | string[] | undefined>,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(headers)) {
    out[k] =
      SENSITIVE_HEADER.test(k) || SENSITIVE_NAME_PART.test(k) ? "<REDACTED>" : v;
  }
  return out;
}

export interface EnvelopeMcpSide {
  raw: Buffer | string;
  id?: unknown;
  method?: string;
  toolName?: string;
  fixtureId?: string;
}

export interface EnvelopeProviderSide {
  endpoint: string;
  path: string;
  requestIndex: number | null;
  lastRequestIndex?: number;
  containsToolResult?: boolean;
  rawBody: Buffer | string;
  /** Raw request headers as seen by the Mock LLM (values redacted in the summary). */
  headers?: Record<string, string | string[] | undefined>;
  /** MCP request id whose tool result this Provider request carries (correlation). */
  mcpRequestId?: unknown;
}

export interface BuildEnvelopeInput {
  runId: string;
  fixtureId: string;
  client: { id: string; version: string };
  protocolVersion?: string;
  mcpRequest: EnvelopeMcpSide | null;
  mcpResponse: EnvelopeMcpSide | null;
  provider: EnvelopeProviderSide | null;
  captureErrors?: CaptureErrorRecord[];
  analysisFile?: string;
  /** Volatile run outcome (ports, timings, exit codes). Recorded, but NEVER hashed. */
  clientOutcome?: Record<string, unknown>;
}

export interface BuiltEnvelope {
  envelope: Record<string, unknown>;
  /** filename -> exact bytes to write alongside envelope.json */
  files: Record<string, string>;
}

const MCP_REQUEST_FILE = "mcp-request.json";
const MCP_RESPONSE_FILE = "mcp-response.json";
const PROVIDER_BODY_FILE = "provider-request.json";

function asString(raw: Buffer | string): string {
  return typeof raw === "string" ? raw : raw.toString("utf8");
}

/**
 * Builds a `dualchannel.capture.v1` envelope from already-saved raw bytes.
 * Hashes are computed over the exact input bytes; nothing is normalised.
 * The envelope's `canonicalSha256` is derived only from stable fields
 * (see canonicalEnvelopeHash) and can be recomputed without runId,
 * timestamps, ports, pids or absolute paths.
 */
export function buildCaptureEnvelope(input: BuildEnvelopeInput): BuiltEnvelope {
  const files: Record<string, string> = {};
  const mcpTrace: Record<string, unknown> = {
    requestId: null,
    method: null,
    toolName: null,
    fixtureId: input.fixtureId,
    rawRequestSha256: null,
    rawResponseSha256: null,
    rawRequestFile: null,
    rawResponseFile: null,
    responseSeen: false,
    captureErrorCount: (input.captureErrors ?? []).length,
  };
  if (input.mcpRequest) {
    const raw = asString(input.mcpRequest.raw);
    files[MCP_REQUEST_FILE] = raw.endsWith("\n") ? raw : raw + "\n";
    mcpTrace.requestId =
      input.mcpRequest.id !== undefined ? String(input.mcpRequest.id) : null;
    mcpTrace.method = input.mcpRequest.method ?? "tools/call";
    mcpTrace.toolName = input.mcpRequest.toolName ?? null;
    if (typeof input.mcpRequest.fixtureId === "string") {
      mcpTrace.fixtureId = input.mcpRequest.fixtureId;
    }
    mcpTrace.rawRequestSha256 = sha256Hex(input.mcpRequest.raw);
    mcpTrace.rawRequestFile = MCP_REQUEST_FILE;
  }
  if (input.mcpResponse) {
    const raw = asString(input.mcpResponse.raw);
    files[MCP_RESPONSE_FILE] = raw.endsWith("\n") ? raw : raw + "\n";
    mcpTrace.rawResponseSha256 = sha256Hex(input.mcpResponse.raw);
    mcpTrace.rawResponseFile = MCP_RESPONSE_FILE;
    mcpTrace.responseSeen = true;
    if (input.mcpResponse.id !== undefined && mcpTrace.requestId === null) {
      mcpTrace.requestId = String(input.mcpResponse.id);
    }
  }

  let providerTrace: Record<string, unknown> | null = null;
  if (input.provider) {
    const rawBody = asString(input.provider.rawBody);
    files[PROVIDER_BODY_FILE] = rawBody.endsWith("\n") ? rawBody : rawBody + "\n";
    providerTrace = {
      endpoint: input.provider.endpoint,
      path: input.provider.path,
      requestIndex: input.provider.requestIndex,
      lastRequestIndex: input.provider.lastRequestIndex ?? null,
      containsToolResult: input.provider.containsToolResult ?? false,
      rawBodySha256: sha256Hex(input.provider.rawBody),
      bodyFile: PROVIDER_BODY_FILE,
      requestId:
        input.provider.mcpRequestId !== undefined
          ? String(input.provider.mcpRequestId)
          : (mcpTrace.requestId as string | null),
    };
  }

  const redaction = summarizeRedaction(input.provider?.headers ?? {});

  const envelope: Record<string, unknown> = {
    schemaVersion: CAPTURE_SCHEMA_VERSION,
    runId: input.runId,
    fixtureId: input.fixtureId,
    client: { id: input.client.id, version: input.client.version },
    protocolVersion: input.protocolVersion ?? "client-negotiated",
    mcpTrace,
    providerTrace,
    correlation: {
      mcpRequestId: mcpTrace.requestId,
      providerRequestIndex: providerTrace?.requestIndex ?? null,
      providerContainsToolResult: providerTrace?.containsToolResult ?? false,
      linkable: Boolean(mcpTrace.responseSeen) && providerTrace !== null,
    },
    captureErrors: input.captureErrors ?? [],
    redaction,
    analysisFile: input.analysisFile ?? "analysis.json",
  };
  if (input.clientOutcome !== undefined) envelope.clientOutcome = input.clientOutcome;
  envelope.canonicalSha256 = canonicalEnvelopeHash(envelope);
  return { envelope, files };
}

/**
 * Canonical hash of an envelope. Inputs are ONLY the stable fields:
 * schemaVersion, fixtureId, client id/version, protocolVersion, MCP
 * request id/method/tool name/fixture id, the raw MCP request/response
 * SHA-256s, the Provider path/request index/raw-body SHA-256/correlated
 * request id, the correlation triple, capture-error codes (in order) and
 * the redacted header names. EXCLUDED by construction: runId, timestamps,
 * temporary ports, process ids, absolute paths, clientOutcome (ports,
 * timings, exit codes) and the canonicalSha256 field itself.
 */
export function canonicalEnvelopeHash(envelope: Record<string, unknown>): string {
  const mcp = (envelope.mcpTrace ?? {}) as Record<string, unknown>;
  const prov = (envelope.providerTrace ?? {}) as Record<string, unknown>;
  const corr = (envelope.correlation ?? {}) as Record<string, unknown>;
  const red = (envelope.redaction ?? {}) as Record<string, unknown>;
  const errors = (envelope.captureErrors ?? []) as Array<Record<string, unknown>>;
  const stable = {
    schemaVersion: envelope.schemaVersion,
    fixtureId: envelope.fixtureId,
    client: envelope.client,
    protocolVersion: envelope.protocolVersion,
    mcpTrace: {
      requestId: mcp.requestId ?? null,
      method: mcp.method ?? null,
      toolName: mcp.toolName ?? null,
      fixtureId: mcp.fixtureId ?? null,
      rawRequestSha256: mcp.rawRequestSha256 ?? null,
      rawResponseSha256: mcp.rawResponseSha256 ?? null,
    },
    providerTrace:
      envelope.providerTrace === null || envelope.providerTrace === undefined
        ? null
        : {
            path: prov.path ?? null,
            requestIndex: prov.requestIndex ?? null,
            rawBodySha256: prov.rawBodySha256 ?? null,
            requestId: prov.requestId ?? null,
          },
    correlation: {
      mcpRequestId: corr.mcpRequestId ?? null,
      providerRequestIndex: corr.providerRequestIndex ?? null,
      providerContainsToolResult: corr.providerContainsToolResult ?? false,
    },
    captureErrorCodes: errors.map((e) => String(e.code ?? "")),
    redactedHeaders: (red.redactedHeaders as string[] | undefined) ?? [],
  };
  return sha256Hex(stableStringify(stable));
}

export interface HashCheckResult {
  ok: boolean;
  mismatches: string[];
}

/**
 * Recomputes the raw-body hashes recorded in an envelope from the files
 * that hold the exact bytes. `readFile` returns the file bytes (or null
 * when missing). The caller supplies the reader, so this stays pure.
 * NOTE: S0 wrote mcp-request.json / mcp-response.json / provider-request.json
 * with a trailing "\n" appended to the raw frame/body; the envelope hashes
 * are over the raw bytes WITHOUT that trailing newline. A file therefore
 * matches when its bytes equal the raw bytes, or the raw bytes plus one
 * trailing "\n". Both spellings are accepted; anything else mismatches.
 */
export function checkEnvelopeHashes(
  envelope: Record<string, unknown>,
  readFile: (name: string) => Buffer | string | null,
): HashCheckResult {
  const mismatches: string[] = [];
  const mcp = (envelope.mcpTrace ?? {}) as Record<string, unknown>;
  const prov = (envelope.providerTrace ?? {}) as Record<string, unknown>;
  const checks: Array<[string | null, string | null, string]> = [
    [mcp.rawRequestFile as string | null, mcp.rawRequestSha256 as string | null, "mcp request"],
    [mcp.rawResponseFile as string | null, mcp.rawResponseSha256 as string | null, "mcp response"],
    [prov.bodyFile as string | null, prov.rawBodySha256 as string | null, "provider body"],
  ];
  for (const [file, expected, label] of checks) {
    if (!file || !expected) continue;
    const bytes = readFile(file);
    if (bytes === null) {
      mismatches.push(`${label}: file ${file} missing`);
      continue;
    }
    const buf = typeof bytes === "string" ? Buffer.from(bytes, "utf8") : bytes;
    const exact = sha256Hex(buf) === expected;
    const withTrailingNewline =
      buf.length > 0 &&
      buf[buf.length - 1] === 0x0a &&
      sha256Hex(buf.subarray(0, buf.length - 1)) === expected;
    if (!exact && !withTrailingNewline) {
      mismatches.push(`${label}: file ${file} hash does not match envelope`);
    }
  }
  return { ok: mismatches.length === 0, mismatches };
}
