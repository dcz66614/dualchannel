// T002 — stdio-to-stdio JSON-RPC pass-through proxy (DualChannel, S0).
// T004 upgrade: frame boundaries, partial/oversize/invalid-UTF-8 handling
// and capture-error recording now live in src/proxy/frame-reader.ts; this
// file only wires the reader to the two byte streams. The proxy contract
// is unchanged and frozen:
//   The client (Cline / Goose) spawns this proxy as its MCP server; the
//   proxy spawns the local synthetic fixture server as a child process and
//   forwards bytes verbatim in both directions. The proxy NEVER modifies a
//   message and NEVER emits its own JSON-RPC messages.
//
// Capture (side channel only, never stdout):
//   <capture-dir>/mcp-trace.jsonl — one JSON object per complete frame,
//   with the raw line preserved verbatim plus parsed correlation fields
//   (direction, run_id, request id, method, tool name, fixture_id) and
//   the frame's raw SHA-256. Unknown frames / invalid JSON-RPC are NOT
//   dropped or rewritten: the frame is still forwarded verbatim, and the
//   trace record carries `capture_error` (+ `parse_error: true` for
//   invalid JSON, kept for S0 readers) while a matching line is appended
//   to <capture-dir>/capture-errors.jsonl.
// Diagnostics go to stderr only. MCP stdout carries forwarded frames only.
// Usage:
//   node dist/proxy/stdio-proxy.js --capture-dir <dir> --run-id <id>
//     [--server <path-to-fixture-server.js>]
// Defaults: --server resolves to ../mcp-fixture/server.js next to this file,
// spawned with the same node executable that runs this proxy.
import { spawn, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  FrameReader,
  parseJsonRpc,
  type Frame,
} from "./frame-reader.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const args = process.argv.slice(2);
function argValue(name: string): string | undefined {
  const i = args.indexOf(name);
  return i >= 0 && i + 1 < args.length ? args[i + 1] : undefined;
}

const captureDir = argValue("--capture-dir");
const runId = argValue("--run-id") ?? "unknown";
const serverPath =
  argValue("--server") ??
  path.resolve(__dirname, "..", "mcp-fixture", "server.js");

if (!captureDir) {
  process.stderr.write("stdio-proxy: --capture-dir <dir> is required\n");
  process.exit(2);
}
fs.mkdirSync(captureDir, { recursive: true });
const traceFile = path.join(captureDir, "mcp-trace.jsonl");
const errorsFile = path.join(captureDir, "capture-errors.jsonl");

function diag(msg: string): void {
  process.stderr.write(`stdio-proxy: ${msg}\n`);
}

function capture(direction: "client-to-server" | "server-to-client", frame: Frame): void {
  const parsed = parseJsonRpc(frame);
  const record: Record<string, unknown> = {
    ts: new Date().toISOString(),
    run_id: runId,
    direction,
    // Verbatim raw line (without the trailing newline) when valid UTF-8;
    // null + base64 when the bytes are not valid UTF-8, so no byte is lost.
    raw: frame.text,
    rawSha256: frame.sha256,
    frame_complete: frame.complete,
    frame_oversize: frame.oversize,
    frame_invalid_utf8: frame.invalidUtf8,
  };
  if (frame.invalidUtf8) {
    // Full verbatim frame bytes (including terminator) as base64, so the
    // raw bytes are recoverable and rawSha256 recomputes exactly.
    record.rawBytesBase64 = frame.raw.toString("base64");
  }
  if (parsed.id !== undefined) record.request_id = parsed.id;
  if (parsed.method !== undefined) record.method = parsed.method;
  if (parsed.toolName !== undefined) record.tool_name = parsed.toolName;
  if (parsed.fixtureId !== undefined) record.fixture_id = parsed.fixtureId;
  if (parsed.captureError) {
    record.capture_error = parsed.captureError;
    // Kept for S0 readers (scripts/s0/common.mjs proxyTraceSummary).
    if (parsed.captureError.code === "INVALID_JSON") record.parse_error = true;
    const errRecord = {
      ts: record.ts,
      run_id: runId,
      direction,
      code: parsed.captureError.code,
      message: parsed.captureError.message,
      frameSha256: frame.sha256,
      request_id: parsed.id !== undefined ? parsed.id : null,
    };
    fs.appendFileSync(errorsFile, JSON.stringify(errRecord) + "\n");
  }
  fs.appendFileSync(traceFile, JSON.stringify(record) + "\n");
}

// Frame-based forwarder: forwards each frame's raw bytes verbatim
// (including its terminator) and captures it on the side channel.
// Chunk boundaries are not preserved; frame bytes are.
function makeForwarder(
  direction: "client-to-server" | "server-to-client",
  write: (buf: Buffer) => boolean,
): { push: (chunk: Buffer) => void; flush: () => void } {
  const reader = new FrameReader();
  const handle = (frames: Frame[]): void => {
    for (const frame of frames) {
      write(frame.raw);
      // Empty lines are forwarded but not captured (S0 behaviour).
      if (frame.content.length > 0) capture(direction, frame);
    }
  };
  return {
    push(chunk: Buffer): void {
      handle(reader.push(chunk));
    },
    flush(): void {
      handle(reader.flush());
    },
  };
}

const child: ChildProcess = spawn(process.execPath, [serverPath], {
  stdio: ["pipe", "pipe", "pipe"],
});

child.on("error", (err) => {
  diag(`fixture server spawn failed: ${err.message}`);
  process.exit(1);
});
child.stderr?.on("data", (d: Buffer) => {
  // Fixture server diagnostics are not MCP stdout; relay them to our stderr.
  process.stderr.write(`stdio-proxy [fixture-server stderr]: ${d.toString()}`);
});

const toServer = makeForwarder("client-to-server", (buf) => {
  if (child.stdin && !child.stdin.destroyed) return child.stdin.write(buf);
  return false;
});
const toClient = makeForwarder("server-to-client", (buf) => process.stdout.write(buf));

process.stdin.on("data", (chunk: Buffer) => toServer.push(chunk));
process.stdin.on("end", () => {
  toServer.flush();
  child.stdin?.end();
});
process.stdin.on("error", (err) => diag(`stdin error: ${err.message}`));

child.stdout?.on("data", (chunk: Buffer) => toClient.push(chunk));
child.stdout?.on("end", () => toClient.flush());
child.stdout?.on("error", (err) => diag(`fixture server stdout error: ${err.message}`));

child.on("close", (code) => {
  toClient.flush();
  diag(`fixture server exited with code ${String(code)}; proxy exiting`);
  // Give stdout a moment to flush, then exit with the child's code.
  setTimeout(() => process.exit(code ?? 0), 50);
});

process.on("SIGTERM", () => {
  child.kill("SIGTERM");
});
process.on("SIGINT", () => {
  child.kill("SIGTERM");
});

diag(`started run_id=${runId} server=${serverPath} capture=${traceFile}`);
