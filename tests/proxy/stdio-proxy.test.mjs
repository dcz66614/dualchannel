// T004 integration tests — stdio proxy pass-through (src/proxy/stdio-proxy.ts).
// Run: npm run test:proxy  (builds first, then node --test tests/proxy/)
// These tests spawn the real compiled proxy. They assert the frozen
// pass-through contract: stdout bytes are byte-identical to the input,
// diagnostics never touch stdout, and unknown/invalid frames are recorded
// as capture errors instead of being dropped or rewritten.
import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const PROJECT_ROOT = path.resolve(import.meta.dirname, "..", "..");
const PROXY_PATH = path.join(PROJECT_ROOT, "dist", "proxy", "stdio-proxy.js");
const FIXTURE_SERVER_PATH = path.join(PROJECT_ROOT, "dist", "mcp-fixture", "server.js");

const sha256 = (b) => crypto.createHash("sha256").update(b).digest("hex");

function tmpDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "t004-proxy-"));
}

/** Run a process: feed `input` Buffers, end stdin after `settleMs`, collect stdio. */
function runProc(cmd, args, input, settleMs = 1200, timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: ["pipe", "pipe", "pipe"] });
    const outChunks = [];
    const errChunks = [];
    child.stdout.on("data", (d) => outChunks.push(d));
    child.stderr.on("data", (d) => errChunks.push(d));
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      reject(new Error(`timeout waiting for ${cmd} ${args.join(" ")}`));
    }, timeoutMs);
    child.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({
        code,
        stdout: Buffer.concat(outChunks),
        stderr: Buffer.concat(errChunks).toString("utf8"),
      });
    });
    for (const chunk of input) child.stdin.write(chunk);
    setTimeout(() => child.stdin.end(), settleMs);
  });
}

const ECHO_SERVER = `process.stdin.on("data", (d) => process.stdout.write(d));
process.stdin.on("end", () => process.exit(0));
`;

test("pass-through golden (echo server): stdout bytes identical to input, hash equal", async () => {
  const dir = tmpDir();
  const echoPath = path.join(dir, "echo-server.mjs");
  fs.writeFileSync(echoPath, ECHO_SERVER);
  const captureDir = path.join(dir, "capture");
  const input = Buffer.concat([
    Buffer.from('{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05"}}\n'),
    Buffer.from('{"jsonrpc":"2.0","method":"notifications/initialized"}\n'),
    Buffer.from('{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"get_fixture","arguments":{"fixture_id":"DC-019"}}}\n'),
    Buffer.from('{"jsonrpc":"2.0","id":3,"result":{"content":[{"type":"text","text":"ok"}]}}\n'),
  ]);
  const res = await runProc("node", [PROXY_PATH, "--capture-dir", captureDir, "--run-id", "T004-echo-golden", "--server", echoPath], [input]);
  assert.deepEqual(res.stdout, input, "proxy stdout must be byte-identical to proxy stdin");
  assert.equal(sha256(res.stdout), sha256(input));
  // stderr/stdout separation: diagnostics go to stderr only.
  assert.ok(!res.stdout.toString("utf8").includes("stdio-proxy"), "no diagnostics on MCP stdout");
  assert.match(res.stderr, /stdio-proxy: started/);
  assert.ok(!res.stderr.includes('"jsonrpc"'), "no MCP frames leak to stderr");
});

test("unknown frames / invalid JSON-RPC are recorded as capture errors, not dropped", async () => {
  const dir = tmpDir();
  const echoPath = path.join(dir, "echo-server.mjs");
  fs.writeFileSync(echoPath, ECHO_SERVER);
  const captureDir = path.join(dir, "capture");
  const input = Buffer.concat([
    Buffer.from('{"jsonrpc":"2.0","id":1,"method":"initialize"}\n'),
    Buffer.from('{"jsonrpc":"2.0","method":"notifications/initialized"}\n'),
    Buffer.from("this is not json\n"),
    Buffer.from("[1,2,3]\n"),
    Buffer.from('{"method":"tools/call"}\n'),
    Buffer.concat([Buffer.from('{"jsonrpc":"2.0","id":9,"x":"'), Buffer.from([0xff, 0xfe]), Buffer.from('"}\n')]),
    Buffer.from('{"jsonrpc":"2.0","id":10,"method":"tools/call"'), // partial, no newline
  ]);
  const res = await runProc("node", [PROXY_PATH, "--capture-dir", captureDir, "--run-id", "T004-errors", "--server", echoPath], [input]);
  assert.deepEqual(res.stdout, input, "even invalid frames must be forwarded verbatim");

  const trace = fs
    .readFileSync(path.join(captureDir, "mcp-trace.jsonl"), "utf8")
    .split("\n")
    .filter(Boolean)
    .map((l) => JSON.parse(l));
  // The echo server returns every frame, so the trace holds 7 frames in
  // each direction (14 total); none dropped on either side.
  assert.equal(trace.length, 14, "every non-empty frame captured in both directions");
  // Every trace record's raw hash recomputes from its raw bytes.
  for (const rec of trace) {
    const rawBytes = rec.raw !== null
      ? Buffer.from(rec.raw + (rec.frame_complete ? "\n" : ""), "utf8")
      : Buffer.from(rec.rawBytesBase64, "base64");
    assert.equal(sha256(rawBytes), rec.rawSha256, `trace hash mismatch for ${JSON.stringify(rec.raw)}`);
  }
  const errorCodes = trace.filter((r) => r.capture_error).map((r) => r.capture_error.code);
  // Five abnormal frames per direction (echo returns them all).
  assert.deepEqual(
    [...errorCodes].sort(),
    ["INVALID_JSON", "INVALID_JSON", "INVALID_UTF8", "INVALID_UTF8", "NOT_JSONRPC", "NOT_JSONRPC", "NOT_JSONRPC", "NOT_JSONRPC", "PARTIAL_FRAME", "PARTIAL_FRAME"].sort(),
    "all abnormal frames recorded with a capture error, in both directions",
  );
  // parse_error kept for S0 readers on the invalid-JSON record.
  assert.equal(trace.find((r) => r.capture_error?.code === "INVALID_JSON").parse_error, true);
  // capture-errors.jsonl mirrors the same ten errors.
  const errLines = fs
    .readFileSync(path.join(captureDir, "capture-errors.jsonl"), "utf8")
    .split("\n")
    .filter(Boolean)
    .map((l) => JSON.parse(l));
  assert.equal(errLines.length, 10);
  assert.deepEqual(
    errLines.map((e) => e.code).sort(),
    ["INVALID_JSON", "INVALID_JSON", "INVALID_UTF8", "INVALID_UTF8", "NOT_JSONRPC", "NOT_JSONRPC", "NOT_JSONRPC", "NOT_JSONRPC", "PARTIAL_FRAME", "PARTIAL_FRAME"].sort(),
  );
  for (const e of errLines) {
    assert.equal(typeof e.frameSha256, "string");
    assert.equal(e.frameSha256.length, 64);
  }
  // Valid frames carry correlation fields.
  const init = trace.find((r) => r.method === "initialize");
  assert.equal(String(init.request_id), "1");
});

test("pass-through golden (real fixture server): proxy output byte-identical to direct server output", { timeout: 30000 }, async () => {
  const input = Buffer.from(
    '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"t004-test","version":"0.0.0"}}}\n' +
      '{"jsonrpc":"2.0","method":"notifications/initialized"}\n' +
      '{"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}\n' +
      '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"get_fixture","arguments":{"fixture_id":"DC-019"}}}\n',
  );
  const direct = await runProc("node", [FIXTURE_SERVER_PATH], [input]);
  const directFrames = direct.stdout.toString("utf8").split("\n").filter(Boolean);
  assert.ok(directFrames.length >= 3, `direct server should answer 3 requests, got ${directFrames.length}: ${direct.stdout.toString("utf8")}`);
  const callResp = JSON.parse(directFrames.find((l) => JSON.parse(l).id === 3));
  assert.equal(callResp.result.structuredContent.count, 2, "DC-019 fixture returned");

  const dir = tmpDir();
  const captureDir = path.join(dir, "capture");
  const viaProxy = await runProc(
    "node",
    [PROXY_PATH, "--capture-dir", captureDir, "--run-id", "T004-fixture-golden"],
    [input],
  );
  assert.deepEqual(
    viaProxy.stdout,
    direct.stdout,
    "proxy output must be byte-identical to the fixture server's direct output",
  );
  assert.equal(sha256(viaProxy.stdout), sha256(direct.stdout));
  // The proxy trace captured the tools/call request AND its response.
  const trace = fs
    .readFileSync(path.join(captureDir, "mcp-trace.jsonl"), "utf8")
    .split("\n")
    .filter(Boolean)
    .map((l) => JSON.parse(l));
  const req = trace.find((r) => r.direction === "client-to-server" && r.method === "tools/call");
  assert.ok(req, "tools/call request captured");
  assert.equal(String(req.request_id), "3");
  const resp = trace.find(
    (r) => r.direction === "server-to-client" && String(r.request_id) === String(req.request_id),
  );
  assert.ok(resp, "tools/call response captured with the same request id");
  assert.equal(resp.rawSha256, sha256(Buffer.from(resp.raw + "\n", "utf8")));
  assert.equal(trace.filter((r) => r.capture_error).length, 0, "no capture errors on the clean golden run");
});
