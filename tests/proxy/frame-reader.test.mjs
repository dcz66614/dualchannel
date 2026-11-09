// T004 unit tests — FrameReader + parseJsonRpc (src/proxy/frame-reader.ts).
// Run: npm run test:proxy  (builds first, then node --test tests/proxy/)
import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { FrameReader, parseJsonRpc, sha256Hex } from "../../dist/proxy/frame-reader.js";

const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");

test("splits frames across arbitrary chunk boundaries, raw bytes preserved", () => {
  const reader = new FrameReader();
  const input = Buffer.from(
    '{"jsonrpc":"2.0","id":1,"method":"initialize"}\n{"jsonrpc":"2.0","id":2,"method":"tools/list"}\n',
  );
  // Feed byte-by-byte in odd chunks.
  const frames = [];
  for (let i = 0; i < input.length; i += 7) {
    frames.push(...reader.push(input.subarray(i, Math.min(i + 7, input.length))));
  }
  frames.push(...reader.flush());
  assert.equal(frames.length, 2);
  assert.equal(Buffer.concat(frames.map((f) => f.raw)).toString("utf8"), input.toString("utf8"));
  assert.ok(frames.every((f) => f.complete));
  assert.equal(frames[0].sha256, sha('{"jsonrpc":"2.0","id":1,"method":"initialize"}\n'));
  assert.equal(frames[0].text, '{"jsonrpc":"2.0","id":1,"method":"initialize"}');
});

test("CRLF: content strips CRLF, raw keeps it, hash is over raw", () => {
  const reader = new FrameReader();
  const [frame] = reader.push(Buffer.from('{"jsonrpc":"2.0","id":9}\r\n'));
  assert.equal(frame.text, '{"jsonrpc":"2.0","id":9}');
  assert.equal(frame.raw.toString("utf8"), '{"jsonrpc":"2.0","id":9}\r\n');
  assert.equal(frame.sha256, sha('{"jsonrpc":"2.0","id":9}\r\n'));
});

test("partial frame at end of stream is emitted on flush, flagged, raw kept", () => {
  const reader = new FrameReader();
  const frames = reader.push(Buffer.from('{"jsonrpc":"2.0","id":1}'));
  assert.equal(frames.length, 0);
  const flushed = reader.flush();
  assert.equal(flushed.length, 1);
  assert.equal(flushed[0].complete, false);
  assert.equal(flushed[0].text, '{"jsonrpc":"2.0","id":1}');
  assert.equal(flushed[0].raw.toString("utf8"), '{"jsonrpc":"2.0","id":1}');
  const parsed = parseJsonRpc(flushed[0]);
  assert.equal(parsed.captureError?.code, "PARTIAL_FRAME");
  assert.equal(reader.flush().length, 0, "second flush is empty");
});

test("oversize frame is emitted with flag, no bytes dropped", () => {
  const reader = new FrameReader(10);
  const input = Buffer.from("0123456789ABCDEFGHIJ\nshort\n");
  const frames = reader.push(input);
  frames.push(...reader.flush());
  assert.equal(Buffer.concat(frames.map((f) => f.raw)).toString("utf8"), input.toString("utf8"));
  // A newline-terminated line longer than max is still complete, but flagged.
  assert.equal(frames[0].oversize, true);
  assert.equal(frames[0].complete, true);
  assert.equal(parseJsonRpc(frames[0]).captureError?.code, "OVERSIZE_FRAME");
  assert.equal(frames[1].oversize, false);
  assert.equal(frames[1].complete, true);
});

test("oversize frame without a newline is emitted immediately, incomplete", () => {
  const reader = new FrameReader(10);
  const frames = reader.push(Buffer.from("0123456789ABCDEF"));
  assert.equal(frames.length, 1);
  assert.equal(frames[0].oversize, true);
  assert.equal(frames[0].complete, false);
  assert.equal(frames[0].raw.toString("utf8"), "0123456789ABCDEF");
  assert.deepEqual(reader.flush(), []);
});

test("invalid UTF-8: text null, raw bytes preserved, parse error recorded", () => {
  const reader = new FrameReader();
  const bad = Buffer.concat([Buffer.from('{"jsonrpc":"2.0","id":1,"x":"'), Buffer.from([0xff, 0xfe]), Buffer.from('"}\n')]);
  const [frame] = reader.push(bad);
  assert.equal(frame.invalidUtf8, true);
  assert.equal(frame.text, null);
  assert.deepEqual(frame.raw, bad);
  assert.equal(frame.sha256, sha256Hex(bad));
  assert.equal(parseJsonRpc(frame).captureError?.code, "INVALID_UTF8");
});

test("empty input yields no frames; empty line is a complete empty frame", () => {
  const reader = new FrameReader();
  assert.deepEqual(reader.push(Buffer.alloc(0)), []);
  assert.deepEqual(reader.flush(), []);
  const [frame] = reader.push(Buffer.from("\n"));
  assert.equal(frame.complete, true);
  assert.equal(frame.text, "");
  assert.equal(frame.content.length, 0);
});

test("parseJsonRpc extracts request correlation fields", () => {
  const reader = new FrameReader();
  const [frame] = reader.push(
    Buffer.from(
      '{"jsonrpc":"2.0","id":"abc-1","method":"tools/call","params":{"name":"get_fixture","arguments":{"fixture_id":"DC-019"}}}\n',
    ),
  );
  const p = parseJsonRpc(frame);
  assert.equal(p.kind, "request");
  assert.equal(p.id, "abc-1");
  assert.equal(p.method, "tools/call");
  assert.equal(p.toolName, "get_fixture");
  assert.equal(p.fixtureId, "DC-019");
  assert.equal(p.captureError, undefined);
});

test("parseJsonRpc classifies notification, response, error-response", () => {
  const reader = new FrameReader();
  const frames = reader.push(
    Buffer.from(
      '{"jsonrpc":"2.0","method":"notifications/initialized"}\n' +
        '{"jsonrpc":"2.0","id":3,"result":{"structuredContent":{"fixture_id":"DC-019"}}}\n' +
        '{"jsonrpc":"2.0","id":4,"error":{"code":-32602,"message":"Invalid params"}}\n',
    ),
  );
  assert.equal(frames.length, 3);
  const [n, r, e] = frames.map(parseJsonRpc);
  assert.equal(n.kind, "notification");
  assert.equal(n.method, "notifications/initialized");
  assert.equal(r.kind, "response");
  assert.equal(r.id, 3);
  assert.equal(r.fixtureId, "DC-019");
  assert.equal(e.kind, "error-response");
  assert.equal(e.hasError, true);
  assert.equal(e.id, 4);
});

test("parseJsonRpc records unknown frames and invalid JSON-RPC as capture errors", () => {
  const reader = new FrameReader();
  const frames = reader.push(
    Buffer.from(
      'this is not json\n' +
        '[1,2,3]\n' +
        '{"method":"tools/call"}\n' +
        '{"jsonrpc":"2.0"}\n' +
        '{"jsonrpc":"2.0","id":1,"result":{"ok":true}}\n',
    ),
  );
  assert.equal(frames.length, 5);
  const parsed = frames.map(parseJsonRpc);
  assert.equal(parsed[0].kind, "invalid");
  assert.equal(parsed[0].captureError?.code, "INVALID_JSON");
  assert.equal(parsed[1].captureError?.code, "NOT_JSONRPC"); // valid JSON, not an object
  assert.equal(parsed[2].captureError?.code, "NOT_JSONRPC"); // missing jsonrpc field
  assert.equal(parsed[3].captureError?.code, "NOT_JSONRPC"); // no method/result/error
  assert.equal(parsed[4].kind, "response");
  assert.equal(parsed[4].captureError, undefined);
});

test("constructor rejects non-positive maxFrameBytes", () => {
  assert.throws(() => new FrameReader(0), /positive integer/);
  assert.throws(() => new FrameReader(-5), /positive integer/);
});
