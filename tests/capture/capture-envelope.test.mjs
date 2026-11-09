// T004 unit tests — Capture Envelope (src/capture/capture-envelope.ts).
// Run: npm run test:capture  (builds first, then node --test tests/capture/)
import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import {
  buildCaptureEnvelope,
  canonicalEnvelopeHash,
  checkEnvelopeHashes,
  redactHeaders,
  stableStringify,
  summarizeRedaction,
  sha256Hex,
} from "../../dist/capture/capture-envelope.js";

const MCP_REQ = '{"jsonrpc":"2.0","id":"req-7","method":"tools/call","params":{"name":"get_fixture","arguments":{"fixture_id":"DC-019"}}}';
const MCP_RESP =
  '{"jsonrpc":"2.0","id":"req-7","result":{"content":[{"type":"text","text":"Found 2 synthetic records."}],"structuredContent":{"count":2}}}';
const PROVIDER_BODY = JSON.stringify({
  model: "dualchannel-deterministic-v1",
  messages: [{ role: "tool", content: "Found 2 synthetic records." }],
});

function baseInput(overrides = {}) {
  return {
    runId: "RUN-TEST-001",
    fixtureId: "DC-019",
    client: { id: "cline", version: "3.0.74" },
    protocolVersion: "2024-11-05",
    mcpRequest: { raw: MCP_REQ, id: "req-7", method: "tools/call", toolName: "get_fixture", fixtureId: "DC-019" },
    mcpResponse: { raw: MCP_RESP, id: "req-7" },
    provider: {
      endpoint: "127.0.0.1",
      path: "/v1/chat/completions",
      requestIndex: 2,
      lastRequestIndex: 3,
      containsToolResult: true,
      rawBody: PROVIDER_BODY,
      headers: { authorization: "Bearer DUALCHANNEL_LOCAL_ONLY", "content-type": "application/json" },
      mcpRequestId: "req-7",
    },
    captureErrors: [],
    analysisFile: "analysis.json",
    clientOutcome: { mockPort: 34301, runMs: 3520, runExitCode: 0 },
    ...overrides,
  };
}

test("envelope records raw hashes that recompute from the exact bytes", () => {
  const { envelope, files } = buildCaptureEnvelope(baseInput());
  assert.equal(envelope.schemaVersion, "dualchannel.capture.v1");
  assert.equal(envelope.mcpTrace.rawRequestSha256, sha256Hex(MCP_REQ));
  assert.equal(envelope.mcpTrace.rawResponseSha256, sha256Hex(MCP_RESP));
  assert.equal(envelope.providerTrace.rawBodySha256, sha256Hex(PROVIDER_BODY));
  assert.equal(envelope.mcpTrace.requestId, "req-7");
  assert.equal(envelope.mcpTrace.method, "tools/call");
  assert.equal(envelope.mcpTrace.toolName, "get_fixture");
  assert.equal(envelope.providerTrace.bodyFile, "provider-request.json");
  // Files hold the exact raw bytes (plus the S0 trailing-newline spelling).
  assert.equal(files["mcp-request.json"], MCP_REQ + "\n");
  assert.equal(files["mcp-response.json"], MCP_RESP + "\n");
  assert.equal(files["provider-request.json"], PROVIDER_BODY + "\n");
  const check = checkEnvelopeHashes(envelope, (name) =>
    files[name] !== undefined ? Buffer.from(files[name], "utf8") : null,
  );
  assert.deepEqual(check, { ok: true, mismatches: [] });
});

test("request id correlates MCP request/response with the Provider request", () => {
  const { envelope } = buildCaptureEnvelope(baseInput());
  assert.equal(envelope.correlation.mcpRequestId, "req-7");
  assert.equal(envelope.providerTrace.requestId, "req-7");
  assert.equal(envelope.correlation.providerRequestIndex, 2);
  assert.equal(envelope.correlation.providerContainsToolResult, true);
  assert.equal(envelope.correlation.linkable, true);
});

test("canonical hash excludes runId, ports, timings and absolute paths", () => {
  const a = buildCaptureEnvelope(baseInput()).envelope;
  const b = buildCaptureEnvelope(
    baseInput({
      runId: "RUN-DIFFERENT-999",
      clientOutcome: { mockPort: 59999, runMs: 1, runExitCode: 0, pid: 12345 },
    }),
  ).envelope;
  assert.equal(a.canonicalSha256, b.canonicalSha256);
  assert.equal(canonicalEnvelopeHash(a), canonicalEnvelopeHash(b));
  // ...but changes when a stable input changes (raw provider body).
  const c = buildCaptureEnvelope(
    baseInput({
      provider: {
        endpoint: "127.0.0.1",
        path: "/v1/chat/completions",
        requestIndex: 2,
        rawBody: PROVIDER_BODY + " ",
        headers: {},
      },
    }),
  ).envelope;
  assert.notEqual(a.canonicalSha256, c.canonicalSha256);
});

test("canonical hash is deterministic across key order and repeated builds", () => {
  const a = buildCaptureEnvelope(baseInput()).envelope;
  const b = buildCaptureEnvelope(baseInput()).envelope;
  assert.equal(a.canonicalSha256, b.canonicalSha256);
  assert.equal(stableStringify({ b: 1, a: { d: 4, c: 3 } }), '{"a":{"c":3,"d":4},"b":1}');
  assert.equal(canonicalEnvelopeHash(a), a.canonicalSha256);
});

test("redaction summary never contains a secret value", () => {
  const summary = summarizeRedaction({
    authorization: "Bearer SUPER-SECRET-VALUE",
    "X-Api-Key": "also-secret",
    "content-type": "application/json",
  });
  assert.equal(summary.authorization, "<REDACTED>");
  assert.deepEqual(summary.redactedHeaders, ["authorization", "x-api-key"]);
  assert.ok(!JSON.stringify(summary).includes("SUPER-SECRET-VALUE"));
  assert.ok(!JSON.stringify(summary).includes("also-secret"));
  // FIX-T013-P1-02: the note must state that a fixed dummy key was used
  // without ever spelling its value (redact.ts contract: the value must
  // never reach a log or a report in the clear). Pin the exact wording.
  assert.equal(
    summary.note,
    "Authorization and other credential headers are redacted in the mock log; the only key used is the fixed dummy key (value redacted); no real keys, accounts or user paths are recorded.",
  );
  const redacted = redactHeaders({
    authorization: "Bearer SUPER-SECRET-VALUE",
    "content-type": "application/json",
  });
  assert.equal(redacted.authorization, "<REDACTED>");
  assert.equal(redacted["content-type"], "application/json");
  assert.ok(!JSON.stringify(redacted).includes("SUPER-SECRET-VALUE"));
});

test("capture errors are carried in the envelope and affect the canonical hash", () => {
  const errors = [
    { code: "INVALID_JSON", message: "frame is not valid JSON", direction: "client-to-server", frameSha256: "aa" },
  ];
  const { envelope } = buildCaptureEnvelope(baseInput({ captureErrors: errors }));
  assert.equal(envelope.captureErrors.length, 1);
  assert.equal(envelope.mcpTrace.captureErrorCount, 1);
  assert.notEqual(
    envelope.canonicalSha256,
    buildCaptureEnvelope(baseInput()).envelope.canonicalSha256,
  );
});

test("hash check detects a tampered provider body file", () => {
  const { envelope, files } = buildCaptureEnvelope(baseInput());
  const tampered = { ...files, "provider-request.json": PROVIDER_BODY.replace("Found", "Forged") + "\n" };
  const check = checkEnvelopeHashes(envelope, (name) =>
    tampered[name] !== undefined ? Buffer.from(tampered[name], "utf8") : null,
  );
  assert.equal(check.ok, false);
  assert.equal(check.mismatches.length, 1);
  assert.match(check.mismatches[0], /provider body/);
});

test("missing MCP response / provider still builds a well-formed envelope", () => {
  const { envelope } = buildCaptureEnvelope(
    baseInput({ mcpResponse: null, provider: null }),
  );
  assert.equal(envelope.mcpTrace.responseSeen, false);
  assert.equal(envelope.mcpTrace.rawResponseSha256, null);
  assert.equal(envelope.providerTrace, null);
  assert.equal(envelope.correlation.linkable, false);
  assert.equal(typeof envelope.canonicalSha256, "string");
  assert.equal(envelope.canonicalSha256.length, 64);
  assert.ok(/^[0-9a-f]{64}$/.test(envelope.canonicalSha256));
});

test("raw bytes hashed as bytes: invalid UTF-8 provider body keeps its hash", () => {
  const raw = Buffer.concat([Buffer.from('{"a":"'), Buffer.from([0xff]), Buffer.from('"}')]);
  const { envelope, files } = buildCaptureEnvelope(
    baseInput({
      provider: {
        endpoint: "127.0.0.1",
        path: "/v1/chat/completions",
        requestIndex: 1,
        rawBody: raw,
        headers: {},
      },
    }),
  );
  assert.equal(
    envelope.providerTrace.rawBodySha256,
    crypto.createHash("sha256").update(raw).digest("hex"),
  );
  // File content is the lossy UTF-8 rendering; the hash still refers to the
  // exact input bytes, so a byte-exact reader can recompute it.
  assert.equal(files["provider-request.json"].endsWith("\n"), true);
});
