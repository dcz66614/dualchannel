// T005 tests — retention / temporary store (src/capture/capture-store.ts).
// Run: npm run test:retention
// Every store is created under os.tmpdir() (fresh mkdtemp) and deleted by
// the test itself; assertions check the post-delete scan finds 0 files.
// Deletion logs list relative names only — tests assert no absolute store
// path appears in any log or stored envelope.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { CaptureStore, createCaptureStore } from "../../dist/capture/capture-store.js";
import { buildCaptureEnvelope } from "../../dist/capture/capture-envelope.js";

const MCP_REQ =
  '{"jsonrpc":"2.0","id":"req-7","method":"tools/call","params":{"name":"get_fixture","arguments":{"fixture_id":"DC-019"}}}';
const MCP_RESP =
  '{"jsonrpc":"2.0","id":"req-7","result":{"content":[{"type":"text","text":"Found 2 synthetic records."}]}}';
const PROVIDER_BODY = JSON.stringify({
  model: "dualchannel-deterministic-v1",
  messages: [{ role: "tool", content: "Found 2 synthetic records." }],
});

function sampleEnvelope(runId) {
  return buildCaptureEnvelope({
    runId,
    fixtureId: "DC-019",
    client: { id: "cline", version: "3.0.74" },
    protocolVersion: "2024-11-05",
    mcpRequest: { raw: MCP_REQ, id: "req-7", method: "tools/call", toolName: "get_fixture", fixtureId: "DC-019" },
    mcpResponse: { raw: MCP_RESP, id: "req-7" },
    provider: {
      endpoint: "127.0.0.1",
      path: "/v1/chat/completions",
      requestIndex: 2,
      rawBody: PROVIDER_BODY,
      headers: { authorization: "Bearer DUALCHANNEL_LOCAL_ONLY" },
      mcpRequestId: "req-7",
    },
    captureErrors: [],
  });
}

test("store writes runs, lists them, and counts files", () => {
  const store = createCaptureStore();
  try {
    assert.ok(fs.existsSync(store.root));
    assert.ok(store.root.startsWith(fs.realpathSync(os.tmpdir())));
    const { envelope, files } = sampleEnvelope("RUN-A");
    const written = store.writeEnvelope("RUN-A", envelope, files);
    assert.deepEqual(written.sort(), [
      "envelope.json",
      "mcp-request.json",
      "mcp-response.json",
      "provider-request.json",
    ]);
    store.writeRunFile("RUN-B", "proxy/mcp-trace.jsonl", '{"direction":"client-to-server"}\n');
    assert.deepEqual(store.listRuns(), ["RUN-A", "RUN-B"]);
    assert.equal(store.fileCount("RUN-A"), 4);
    assert.equal(store.fileCount("RUN-B"), 1);
    assert.equal(store.fileCount(), 5);
    assert.deepEqual(store.listFiles("RUN-B"), ["proxy/mcp-trace.jsonl"]);
    // Stored envelope is byte-identical to the built one.
    const stored = JSON.parse(
      fs.readFileSync(path.join(store.runDir("RUN-A"), "envelope.json"), "utf8"),
    );
    assert.equal(stored.canonicalSha256, envelope.canonicalSha256);
  } finally {
    store.clearAll();
  }
  assert.equal(fs.existsSync(store.root), false);
});

test("clearRun deletes only that run; deletion log has relative names only, 0 remaining", () => {
  const store = createCaptureStore();
  try {
    const { envelope, files } = sampleEnvelope("RUN-A");
    store.writeEnvelope("RUN-A", envelope, files);
    store.writeEnvelope("RUN-B", sampleEnvelope("RUN-B").envelope, sampleEnvelope("RUN-B").files);
    const log = store.clearRun("RUN-A");
    assert.equal(log.remainingFiles, 0);
    assert.equal(log.removedDirs, 1);
    assert.equal(log.removedFiles.length, 4);
    assert.deepEqual(store.listRuns(), ["RUN-B"]);
    assert.equal(store.fileCount("RUN-A"), 0);
    assert.equal(store.fileCount(), 4);
    // No absolute path (and therefore no user path) in the deletion log.
    assert.equal(JSON.stringify(log).includes(store.root), false);
    assert.ok(log.removedFiles.every((f) => !path.isAbsolute(f)));
    // Clearing a run that does not exist is a no-op, not an error.
    const again = store.clearRun("RUN-A");
    assert.equal(again.remainingFiles, 0);
    assert.equal(again.removedFiles.length, 0);
  } finally {
    store.clearAll();
  }
});

test("clearAll removes the whole store: root gone, scan finds 0 files", () => {
  const store = createCaptureStore();
  const { envelope, files } = sampleEnvelope("RUN-A");
  store.writeEnvelope("RUN-A", envelope, files);
  store.writeRunFile("RUN-B", "a.txt", "x");
  store.writeRunFile("RUN-B", "sub/b.txt", "y");
  assert.equal(store.scanRemaining().count, 6);
  const log = store.clearAll();
  assert.equal(log.rootRemoved, true);
  assert.equal(log.remainingFiles, 0);
  assert.equal(log.removedFiles.length, 6);
  assert.equal(fs.existsSync(store.root), false);
  assert.deepEqual(store.scanRemaining(), { files: [], count: 0 });
  assert.deepEqual(store.listRuns(), []);
  assert.equal(JSON.stringify(log).includes(store.root), false);
});

test("path traversal is rejected for run ids and file names", () => {
  const store = createCaptureStore();
  try {
    assert.throws(() => store.createRun("../escape"), /runId/);
    assert.throws(() => store.createRun("a/b"), /runId/);
    assert.throws(() => store.createRun(""), /runId/);
    assert.throws(() => store.writeRunFile("RUN-A", "../evil.txt", "x"), /file name/);
    assert.throws(() => store.writeRunFile("RUN-A", "/abs/path.txt", "x"), /file name/);
    assert.throws(() => store.writeRunFile("RUN-A", "sub/../../evil.txt", "x"), /file name/);
    assert.throws(() => store.clearRun(".."), /runId/);
    assert.equal(store.scanRemaining().count, 0);
  } finally {
    store.clearAll();
  }
});

test("storage path never enters the canonical hash: same envelope, two stores, same hash", () => {
  const storeA = createCaptureStore();
  const storeB = createCaptureStore();
  try {
    assert.notEqual(storeA.root, storeB.root);
    const { envelope, files } = sampleEnvelope("RUN-SAME");
    storeA.writeEnvelope("RUN-SAME", envelope, files);
    storeB.writeEnvelope("RUN-SAME", envelope, files);
    const storedA = fs.readFileSync(path.join(storeA.runDir("RUN-SAME"), "envelope.json"), "utf8");
    const storedB = fs.readFileSync(path.join(storeB.runDir("RUN-SAME"), "envelope.json"), "utf8");
    assert.equal(storedA, storedB);
    assert.equal(JSON.parse(storedA).canonicalSha256, envelope.canonicalSha256);
    // Neither stored envelope contains either absolute store path.
    assert.equal(storedA.includes(storeA.root), false);
    assert.equal(storedA.includes(storeB.root), false);
  } finally {
    storeA.clearAll();
    storeB.clearAll();
  }
});

test("store refuses an envelope whose content contains the absolute store path", () => {
  const store = createCaptureStore();
  try {
    const bad = { schemaVersion: "dualchannel.capture.v1", leakedPath: store.root };
    assert.throws(() => store.writeEnvelope("RUN-A", bad, {}), /absolute store path/);
    assert.equal(store.scanRemaining().count, 0);
  } finally {
    store.clearAll();
  }
});

test("explicit root is honoured and removed by clearAll; dispose is an alias", () => {
  const explicit = path.join(
    fs.realpathSync(os.tmpdir()),
    `dualchannel-t005-test-${process.pid}`,
  );
  const store = new CaptureStore({ root: explicit });
  try {
    assert.equal(store.root, explicit);
    store.writeRunFile("RUN-A", "x.txt", "data");
    assert.equal(store.fileCount(), 1);
  } finally {
    const log = store.dispose();
    assert.equal(log.rootRemoved, true);
    assert.equal(log.remainingFiles, 0);
    assert.equal(fs.existsSync(explicit), false);
  }
});
