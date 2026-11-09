// T004 — Frame boundary reader for the stdio JSON-RPC proxy (DualChannel).
// Pure splitter: it NEVER modifies bytes. It cuts an incoming byte stream
// into newline-terminated frames (JSON-RPC over stdio is one message per
// line), keeps every raw byte, and flags the abnormal cases instead of
// silently dropping or rewriting them:
//   - partial frame: stream ended without a trailing newline (flush())
//   - oversize frame: a single frame longer than maxFrameBytes
//   - invalid UTF-8: bytes that do not decode as UTF-8 (raw bytes kept,
//     text is null, the frame is still forwarded verbatim)
// A frame's `content` is the raw bytes minus the trailing "\n" and an
// optional preceding "\r" (CRLF tolerated); `raw` always includes the
// terminator when present, so sha256(raw) is the pass-through identity.
import crypto from "node:crypto";

export const DEFAULT_MAX_FRAME_BYTES = 16 * 1024 * 1024;

export function sha256Hex(data: string | Buffer): string {
  return crypto.createHash("sha256").update(data).digest("hex");
}

export interface Frame {
  /** Verbatim bytes of the frame, including the trailing "\n" when present. */
  raw: Buffer;
  /** Raw bytes minus the trailing "\n" and an optional preceding "\r". */
  content: Buffer;
  /** True when the frame was terminated by "\n". False for partial/oversize. */
  complete: boolean;
  /** UTF-8 decoded content, or null when the bytes are not valid UTF-8. */
  text: string | null;
  /** True when the bytes are not valid UTF-8. */
  invalidUtf8: boolean;
  /** True when the frame exceeded maxFrameBytes. */
  oversize: boolean;
  /** SHA-256 of `raw` (the pass-through identity of this frame). */
  sha256: string;
}

export type FrameErrorCode =
  | "INVALID_UTF8"
  | "INVALID_JSON"
  | "NOT_JSONRPC"
  | "OVERSIZE_FRAME"
  | "PARTIAL_FRAME";

export interface FrameError {
  code: FrameErrorCode;
  message: string;
}

export type JsonRpcKind =
  | "request"
  | "response"
  | "notification"
  | "error-response"
  | "invalid";

export interface ParsedFrame {
  kind: JsonRpcKind;
  id?: unknown;
  method?: string;
  toolName?: string;
  fixtureId?: string;
  hasResult?: boolean;
  hasError?: boolean;
  /** Present exactly when the frame must be recorded as a capture error. */
  captureError?: FrameError;
}

const utf8Fatal = new TextDecoder("utf-8", { fatal: true });

function decodeUtf8(buf: Buffer): string | null {
  try {
    return utf8Fatal.decode(buf);
  } catch {
    return null;
  }
}

function contentOf(raw: Buffer, complete: boolean): Buffer {
  let end = raw.length;
  if (complete && end > 0 && raw[end - 1] === 0x0a) end -= 1;
  if (end > 0 && raw[end - 1] === 0x0d) end -= 1;
  return raw.subarray(0, end);
}

function toFrame(raw: Buffer, complete: boolean, oversize: boolean): Frame {
  const content = contentOf(raw, complete);
  const text = decodeUtf8(content);
  return {
    raw,
    content,
    complete,
    text,
    invalidUtf8: text === null,
    oversize,
    sha256: sha256Hex(raw),
  };
}

/**
 * Splits a byte stream into newline-terminated frames.
 *
 * Oversize rule (deterministic, documented): while scanning, if the
 * buffered bytes exceed maxFrameBytes without a newline, the buffered
 * bytes are emitted immediately as one oversize frame (complete=false,
 * oversize=true) and scanning restarts. No bytes are dropped; the caller
 * still forwards every frame verbatim. A later newline therefore starts
 * a fresh frame — the oversize flag plus the capture-error record is what
 * makes the split auditable.
 */
export class FrameReader {
  private pending = Buffer.alloc(0);
  private readonly maxFrameBytes: number;

  constructor(maxFrameBytes: number = DEFAULT_MAX_FRAME_BYTES) {
    if (!Number.isInteger(maxFrameBytes) || maxFrameBytes <= 0) {
      throw new Error("FrameReader: maxFrameBytes must be a positive integer");
    }
    this.maxFrameBytes = maxFrameBytes;
  }

  push(chunk: Buffer): Frame[] {
    if (chunk.length === 0) return [];
    this.pending = Buffer.concat([this.pending, chunk]);
    const out: Frame[] = [];
    for (;;) {
      const idx = this.pending.indexOf(0x0a);
      if (idx >= 0) {
        const lineBuf = this.pending.subarray(0, idx + 1);
        out.push(toFrame(Buffer.from(lineBuf), true, lineBuf.length > this.maxFrameBytes));
        this.pending = this.pending.subarray(idx + 1);
        continue;
      }
      if (this.pending.length > this.maxFrameBytes) {
        out.push(toFrame(Buffer.from(this.pending), false, true));
        this.pending = Buffer.alloc(0);
      }
      break;
    }
    return out;
  }

  /**
   * End of stream: whatever is left without a newline is a partial frame.
   * Returns [] when nothing is pending. The partial frame is still
   * forwarded verbatim by the caller and recorded as a capture error.
   */
  flush(): Frame[] {
    if (this.pending.length === 0) return [];
    const frame = toFrame(Buffer.from(this.pending), false, this.pending.length > this.maxFrameBytes);
    this.pending = Buffer.alloc(0);
    return [frame];
  }
}

/**
 * Classifies one frame as JSON-RPC or as a capture error. Unknown frames
 * and invalid JSON-RPC are NEVER silently rewritten or dropped: they come
 * back with kind "invalid" and a captureError the caller must record.
 * Correlation fields (id / method / tool name / fixture_id) are extracted
 * on a best-effort basis only when the frame parses.
 */
export function parseJsonRpc(frame: Frame): ParsedFrame {
  if (frame.oversize) {
    const base = parseJsonRpcLenient(frame);
    return {
      ...base,
      captureError: {
        code: "OVERSIZE_FRAME",
        message: `frame of ${frame.raw.length} bytes exceeds maxFrameBytes`,
      },
    };
  }
  if (!frame.complete) {
    const base = parseJsonRpcLenient(frame);
    return {
      ...base,
      captureError: {
        code: "PARTIAL_FRAME",
        message: "frame not terminated by newline before end of stream",
      },
    };
  }
  if (frame.invalidUtf8 || frame.text === null) {
    return {
      kind: "invalid",
      captureError: {
        code: "INVALID_UTF8",
        message: "frame bytes are not valid UTF-8",
      },
    };
  }
  let msg: unknown;
  try {
    msg = JSON.parse(frame.text);
  } catch {
    return {
      kind: "invalid",
      captureError: { code: "INVALID_JSON", message: "frame is not valid JSON" },
    };
  }
  if (msg === null || typeof msg !== "object" || Array.isArray(msg)) {
    return {
      kind: "invalid",
      captureError: {
        code: "NOT_JSONRPC",
        message: "frame is valid JSON but not a JSON-RPC object",
      },
    };
  }
  const obj = msg as Record<string, unknown>;
  if (obj.jsonrpc !== "2.0") {
    return {
      kind: "invalid",
      captureError: {
        code: "NOT_JSONRPC",
        message: "JSON object is not a JSON-RPC 2.0 message (missing or wrong jsonrpc field)",
      },
    };
  }
  const out: ParsedFrame = { kind: "invalid" };
  if (obj.id !== undefined) out.id = obj.id;
  if (typeof obj.method === "string") {
    out.method = obj.method;
    out.kind = obj.id === undefined ? "notification" : "request";
    const params = obj.params as Record<string, unknown> | undefined;
    if (params && typeof params === "object") {
      if (typeof params.name === "string") out.toolName = params.name;
      const argsObj = params.arguments as Record<string, unknown> | undefined;
      if (argsObj && typeof argsObj === "object" && typeof argsObj.fixture_id === "string") {
        out.fixtureId = argsObj.fixture_id;
      }
    }
    return out;
  }
  if ("result" in obj) {
    out.kind = "response";
    out.hasResult = true;
    const result = obj.result as Record<string, unknown> | null;
    if (result && typeof result === "object") {
      const sc = result.structuredContent as Record<string, unknown> | undefined;
      if (sc && typeof sc === "object" && typeof sc.fixture_id === "string") {
        out.fixtureId = sc.fixture_id;
      }
    }
    return out;
  }
  if ("error" in obj) {
    out.kind = "error-response";
    out.hasError = true;
    return out;
  }
  out.captureError = {
    code: "NOT_JSONRPC",
    message: "JSON-RPC 2.0 object has neither method, result nor error",
  };
  return out;
}

/** Best-effort parse used for oversize/partial frames: never throws. */
function parseJsonRpcLenient(frame: Frame): ParsedFrame {
  if (frame.text === null) {
    return {
      kind: "invalid",
      captureError: { code: "INVALID_UTF8", message: "frame bytes are not valid UTF-8" },
    };
  }
  try {
    const msg = JSON.parse(frame.text) as Record<string, unknown>;
    if (msg && typeof msg === "object" && !Array.isArray(msg)) {
      const out: ParsedFrame = { kind: "invalid" };
      if (msg.id !== undefined) out.id = msg.id;
      if (typeof msg.method === "string") {
        out.method = msg.method;
        out.kind = msg.id === undefined ? "notification" : "request";
        const params = msg.params as Record<string, unknown> | undefined;
        if (params && typeof params === "object") {
          if (typeof params.name === "string") out.toolName = params.name;
          const argsObj = params.arguments as Record<string, unknown> | undefined;
          if (argsObj && typeof argsObj === "object" && typeof argsObj.fixture_id === "string") {
            out.fixtureId = argsObj.fixture_id;
          }
        }
        return out;
      }
      if ("result" in msg) {
        out.kind = "response";
        out.hasResult = true;
        return out;
      }
      if ("error" in msg) {
        out.kind = "error-response";
        out.hasError = true;
        return out;
      }
    }
  } catch {
    // Fall through to "invalid" with no extra error: the caller's
    // oversize/partial error is the recorded one.
  }
  return { kind: "invalid" };
}
