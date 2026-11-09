// T005 — Redaction (DualChannel).
// Pure string/object scrubbers: no I/O, no network, no clock, no randomness.
//
// Contract (PROJECT_BOOK §11.1 / §11.2, IMPLEMENTATION_PLAN §T005):
//   - Authorization / api-key / token-like sensitive header values and
//     sensitive JSON fields are IRREVERSIBLY replaced by "<REDACTED>".
//     The field/header NAME is kept, so presence is still visible; the
//     VALUE is gone and cannot be recovered from the output.
//   - The fixed dummy key DUALCHANNEL_LOCAL_ONLY is redacted wherever it
//     appears in text, headers or bodies — it must never reach a log or
//     a report in the clear.
//   - Logs and reports must not contain real secrets, user paths or
//     environment-variable values: redactText() also scrubs home/cwd
//     paths and caller-supplied env values on request.
//   - No redaction summary ever contains a secret value — only header /
//     field names and counts.
//   - What is NOT redacted here, by design: SHA-256 hex digests (they are
//     evidence, not secrets), fixture ids, model names and ordinary
//     message text. A generic "long hex string" scrubber would destroy
//     evidence hashes, so redaction is name- and pattern-targeted only.

export const REDACTED = "<REDACTED>";
export const FAKE_KEY = "DUALCHANNEL_LOCAL_ONLY";
export const HOME_PLACEHOLDER = "<HOME>";
export const WORKDIR_PLACEHOLDER = "<WORKDIR>";

/** Exact sensitive header names (case-insensitive). */
const SENSITIVE_HEADER_EXACT =
  /^(authorization|proxy-authorization|x-api-key|api-key|apikey|cookie|set-cookie|x-auth-token|access-token|refresh-token|id-token|client-secret|session|sessionid)$/i;

/** Sensitive substrings in a header / field name (case-insensitive). */
const SENSITIVE_NAME_PART =
  /token|secret|password|passwd|api[-_]?key|auth|credential|private[-_]?key|session[-_]?id/i;

/** True when a header or JSON field name marks a sensitive value. */
export function isSensitiveName(name: string): boolean {
  return SENSITIVE_HEADER_EXACT.test(name) || SENSITIVE_NAME_PART.test(name);
}

export interface RedactTextOptions {
  /** Extra literal secrets to scrub (e.g. test canaries). Values are never logged. */
  extraSecrets?: string[];
  /** Absolute home directory to replace with <HOME> (caller-supplied; never read here). */
  homeDir?: string;
  /** Absolute working directory to replace with <WORKDIR>. */
  cwd?: string;
  /** Environment-variable values to scrub (only values of length >= 8 are used). */
  envValues?: string[];
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Scrubs one free-text string. Replaces, in order: extra secrets, the
 * fixed dummy key, `Bearer <token>` / `Basic <credentials>` schemes,
 * `name=value` assignments for sensitive names, home/cwd paths and long
 * env values. Returns the scrubbed text; the input is never mutated.
 */
export function redactText(text: string, options: RedactTextOptions = {}): string {
  let out = text;
  const secrets = [...(options.extraSecrets ?? [])];
  // Longest first so a secret that contains a shorter one is fully replaced.
  secrets.sort((a, b) => b.length - a.length);
  for (const secret of secrets) {
    if (secret !== "") out = out.split(secret).join(REDACTED);
  }
  if (out.includes(FAKE_KEY)) out = out.split(FAKE_KEY).join(REDACTED);
  // Authorization schemes: keep the scheme word, drop the credential.
  out = out.replace(/\bBearer\s+[^\s"',}\]]+/gi, `Bearer ${REDACTED}`);
  out = out.replace(/\bBasic\s+[^\s"',}\]]+/gi, `Basic ${REDACTED}`);
  // Sensitive name=value / name: value assignments in free text.
  out = out.replace(
    /((?:api[-_]?key|access[-_]?token|auth[-_]?token|secret|password|passwd)\s*[:=]\s*["']?)[^"'\s,;}\]]+/gi,
    `$1${REDACTED}`,
  );
  if (options.homeDir) {
    out = out.split(options.homeDir).join(HOME_PLACEHOLDER);
  }
  if (options.cwd) {
    out = out.split(options.cwd).join(WORKDIR_PLACEHOLDER);
  }
  const envValues = [...(options.envValues ?? [])]
    .filter((v) => typeof v === "string" && v.length >= 8)
    .sort((a, b) => b.length - a.length);
  for (const value of envValues) {
    if (out.includes(value)) out = out.split(value).join(REDACTED);
  }
  return out;
}

/** Alias for log lines: same scrubber, same guarantees. */
export function redactLogLine(line: string, options: RedactTextOptions = {}): string {
  return redactText(line, options);
}

/**
 * Extracts scrub-worthy values (>= 8 chars) from an env record.
 * The caller decides which record to pass; this function never reads
 * process.env itself, so no environment value is captured by default.
 */
export function envValuesToScrub(env: Record<string, string | undefined>): string[] {
  return Object.values(env).filter(
    (v): v is string => typeof v === "string" && v.length >= 8,
  );
}

export type HeaderValue = string | string[] | undefined;

/**
 * Redacts a header map. Sensitive header values become "<REDACTED>"
 * (array values keep their length, each element redacted); the header
 * name and presence are preserved; non-sensitive values pass through
 * unchanged. Header names are returned lower-cased in the redacted list.
 */
export function redactHeaders(
  headers: Record<string, HeaderValue>,
): { headers: Record<string, unknown>; redactedHeaders: string[] } {
  const out: Record<string, unknown> = {};
  const redactedHeaders: string[] = [];
  for (const [name, value] of Object.entries(headers)) {
    if (isSensitiveName(name)) {
      redactedHeaders.push(name.toLowerCase());
      out[name] = Array.isArray(value) ? value.map(() => REDACTED) : REDACTED;
    } else {
      out[name] = value;
    }
  }
  return { headers: out, redactedHeaders: [...new Set(redactedHeaders)].sort() };
}

export interface RedactValueOptions extends RedactTextOptions {
  /** Maximum recursion depth; deeper subtrees become "<REDACTED>". */
  maxDepth?: number;
  /** Receives dotted paths of fields whose values were redacted. */
  onRedactedField?: (path: string) => void;
}

/**
 * Deep-redacts any JSON-like value. Object keys whose name is sensitive
 * keep the key: a scalar value becomes "<REDACTED>", while an object or
 * array value is recursed into (its leaves are redacted the same way),
 * so inner field names stay visible as presence markers. All other
 * strings are scrubbed with redactText(); numbers, booleans and null
 * pass through unchanged. Returns a new value; the input is never mutated.
 */
export function redactValue(
  value: unknown,
  options: RedactValueOptions = {},
  path = "",
  depth = 0,
): unknown {
  const maxDepth = options.maxDepth ?? 100;
  if (depth > maxDepth) return REDACTED;
  if (typeof value === "string") return redactText(value, options);
  if (Array.isArray(value)) {
    return value.map((item, i) => redactValue(item, options, `${path}[${i}]`, depth + 1));
  }
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      const childPath = path === "" ? k : `${path}.${k}`;
      if (isSensitiveName(k)) {
        options.onRedactedField?.(childPath);
        // Scalar secret: replace the whole value. Structured value:
        // recurse so inner field names survive as presence markers and
        // every leaf secret is still redacted.
        out[k] =
          v !== null && typeof v === "object"
            ? redactValue(v, options, childPath, depth + 1)
            : REDACTED;
      } else {
        out[k] = redactValue(v, options, childPath, depth + 1);
      }
    }
    return out;
  }
  return value;
}

export interface RedactProviderRequestInput {
  headers?: Record<string, HeaderValue>;
  /** Raw Provider body: a JSON string, a parsed object, or other text. */
  body?: string | Record<string, unknown> | unknown;
}

export interface RedactProviderRequestResult {
  headers: Record<string, unknown>;
  /** Redacted body in the same shape as the input (string stays a string). */
  body: unknown;
  summary: {
    authorization: "<REDACTED>" | "absent";
    redactedHeaders: string[];
    /** Dotted paths of body fields whose values were redacted. */
    redactedBodyFields: string[];
    /** True when the fixed dummy key was found and scrubbed anywhere. */
    redactedFakeKey: boolean;
    /** Total number of redacted header values + body fields. */
    redactionCount: number;
    note: string;
  };
}

/**
 * Redacts one captured Provider request (headers + body) for logs and
 * reports. A JSON body is parsed and deep-redacted (field names kept);
 * a non-JSON body is scrubbed as text. The summary holds names and
 * counts only — never a secret value.
 */
export function redactProviderRequest(
  input: RedactProviderRequestInput,
  options: RedactTextOptions = {},
): RedactProviderRequestResult {
  const { headers: redactedHeadersMap, redactedHeaders } = redactHeaders(input.headers ?? {});
  const redactedBodyFields: string[] = [];
  let body: unknown = input.body ?? null;
  let redactedFakeKey = false;
  const before = JSON.stringify(input.body ?? null);
  if (typeof input.body === "string") {
    let parsed: unknown = null;
    let isJson = false;
    try {
      parsed = JSON.parse(input.body);
      isJson = true;
    } catch {
      isJson = false;
    }
    if (isJson) {
      body = redactValue(parsed, {
        ...options,
        onRedactedField: (p) => redactedBodyFields.push(p),
      });
      body = JSON.stringify(body);
    } else {
      body = redactText(input.body, options);
    }
  } else if (input.body !== undefined && input.body !== null) {
    body = redactValue(input.body, {
      ...options,
      onRedactedField: (p) => redactedBodyFields.push(p),
    });
  }
  const after = JSON.stringify(body);
  // The dummy key was present in the input and is gone from the output.
  redactedFakeKey =
    before !== null &&
    before.includes(FAKE_KEY) &&
    !(after !== null && after.includes(FAKE_KEY));
  const authorization =
    Object.keys(input.headers ?? {}).some((n) => n.toLowerCase() === "authorization")
      ? "<REDACTED>"
      : "absent";
  return {
    headers: redactedHeadersMap,
    body,
    summary: {
      authorization,
      redactedHeaders,
      redactedBodyFields,
      redactedFakeKey,
      redactionCount:
        redactedHeaders.length + redactedBodyFields.length + (redactedFakeKey ? 1 : 0),
      note: "Sensitive header values and fields are irreversibly replaced with <REDACTED>; field/header names are kept as presence markers. The only key used is the fixed dummy key; no real keys, accounts, user paths or environment values are recorded.",
    },
  };
}

/**
 * Counts residual occurrences of each secret in `text`, in input order.
 * Returns counts only — never the secret values — so the result is safe
 * to print in test output and reports.
 */
export function residualCounts(text: string, secrets: string[]): number[] {
  return secrets.map((secret) => {
    if (secret === "") return 0;
    return text.split(secret).length - 1;
  });
}

/** Total residual occurrences of any of the secrets in `text` (0 = clean). */
export function residualCount(text: string, secrets: string[]): number {
  return residualCounts(text, secrets).reduce((a, b) => a + b, 0);
}

/**
 * Redaction summary for an envelope-style header map: header names only,
 * never values. Compatible in shape with the T004 envelope redaction
 * summary (authorization + redactedHeaders + note).
 */
export function summarizeRedaction(headers: Record<string, HeaderValue>): {
  authorization: "<REDACTED>" | "absent";
  redactedHeaders: string[];
  note: string;
} {
  const { redactedHeaders } = redactHeaders(headers);
  return {
    authorization: Object.keys(headers).some((n) => n.toLowerCase() === "authorization")
      ? "<REDACTED>"
      : "absent",
    redactedHeaders,
    note: "Authorization and other credential headers are redacted; the only key used is the fixed dummy key; no real keys, accounts or user paths are recorded.",
  };
}
