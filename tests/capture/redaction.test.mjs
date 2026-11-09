// T005 tests — redaction (src/capture/redact.ts).
// Run: npm run test:redaction
// Synthetic canaries only: the "secrets" below are invented test strings,
// never real credentials. Assertions count residual occurrences (0 = clean)
// and never print a canary value; test output therefore contains no secret.
import test from "node:test";
import assert from "node:assert/strict";
import {
  FAKE_KEY,
  REDACTED,
  envValuesToScrub,
  isSensitiveName,
  redactHeaders,
  redactLogLine,
  redactProviderRequest,
  redactText,
  redactValue,
  residualCount,
  residualCounts,
  summarizeRedaction,
} from "../../dist/capture/redact.js";

// Distinct synthetic canaries, one per channel, so a leak in any single
// channel is caught separately. Values are invented for this test only.
const CANARY_BEARER = "CANARY-BEARER-9f27c41e-6b3a-4d91";
const CANARY_API_KEY = "CANARY-APIKEY-51d8e0b2-77aa-4c04";
const CANARY_TOKEN = "CANARY-TOKEN-3c6f19ad-02be-49e5";
const CANARIES = [CANARY_BEARER, CANARY_API_KEY, CANARY_TOKEN];

function providerSample() {
  return {
    headers: {
      authorization: `Bearer ${CANARY_BEARER}`,
      "x-api-key": CANARY_API_KEY,
      "content-type": "application/json",
      "x-request-id": "req-plain-123",
    },
    body: JSON.stringify({
      model: "dualchannel-deterministic-v1",
      messages: [
        { role: "user", content: "synthetic prompt text" },
        { role: "tool", content: "Found 2 synthetic records." },
      ],
      token: CANARY_TOKEN,
      nested: { api_key: CANARY_API_KEY, count: 2 },
      auth: { access_token: CANARY_BEARER },
    }),
  };
}

test("canary sweep: Bearer api-key and token canaries leave 0 residuals", () => {
  const sample = providerSample();
  const result = redactProviderRequest(sample);
  const output = JSON.stringify(result);
  // Every canary, plus the fixed dummy key, must be gone from ALL output.
  assert.equal(residualCount(output, [...CANARIES, FAKE_KEY]), 0);
  assert.deepEqual(residualCounts(output, CANARIES), [0, 0, 0]);
  // Summary must not contain a canary either.
  assert.equal(residualCount(JSON.stringify(result.summary), CANARIES), 0);
});

test("redaction is irreversible replacement, not deletion: names stay, values are <REDACTED>", () => {
  const result = redactProviderRequest(providerSample());
  assert.equal(result.headers.authorization, REDACTED);
  assert.equal(result.headers["x-api-key"], REDACTED);
  // Non-sensitive headers survive verbatim.
  assert.equal(result.headers["content-type"], "application/json");
  assert.equal(result.headers["x-request-id"], "req-plain-123");
  assert.deepEqual(result.summary.redactedHeaders, ["authorization", "x-api-key"]);
  assert.equal(result.summary.authorization, REDACTED);
  const body = JSON.parse(result.body);
  assert.equal(body.token, REDACTED);
  assert.equal(body.nested.api_key, REDACTED);
  assert.equal(body.auth.access_token, REDACTED);
  // Field names and non-sensitive values are preserved.
  assert.equal(body.model, "dualchannel-deterministic-v1");
  assert.equal(body.nested.count, 2);
  assert.equal(body.messages[0].content, "synthetic prompt text");
  assert.ok(result.summary.redactedBodyFields.includes("token"));
  assert.ok(result.summary.redactedBodyFields.includes("nested.api_key"));
  assert.ok(result.summary.redactionCount >= 5);
});

test("fixed dummy key is redacted wherever it appears in text and bodies", () => {
  const text = `key is ${FAKE_KEY} and again ${FAKE_KEY}`;
  assert.equal(residualCount(redactText(text), [FAKE_KEY]), 0);
  assert.equal(redactText(text).split(REDACTED).length - 1, 2);
  const result = redactProviderRequest({
    headers: { authorization: `Bearer ${FAKE_KEY}` },
    body: JSON.stringify({ note: `uses ${FAKE_KEY} locally`, model: "m" }),
  });
  assert.equal(residualCount(JSON.stringify(result), [FAKE_KEY]), 0);
  assert.equal(result.summary.redactedFakeKey, true);
  assert.equal(result.headers.authorization, REDACTED);
});

test("redactHeaders: array values keep their length, each element redacted", () => {
  const { headers, redactedHeaders } = redactHeaders({
    authorization: ["Bearer A", "Bearer B"],
    cookie: "session=abc",
    "content-type": "application/json",
  });
  assert.deepEqual(headers.authorization, [REDACTED, REDACTED]);
  assert.equal(headers.cookie, REDACTED);
  assert.equal(headers["content-type"], "application/json");
  assert.deepEqual(redactedHeaders, ["authorization", "cookie"]);
});

test("redactText: Bearer/Basic schemes, assignments, paths and env values are scrubbed", () => {
  const line = [
    `Authorization: Bearer ${CANARY_BEARER}`,
    `api_key=${CANARY_API_KEY}`,
    "Basic dXNlcjpwYXNz",
    "path /home/testuser/project/file.txt",
    "token is SECRET-ENV-VALUE-12345678 here",
  ].join(" | ");
  const scrubbed = redactLogLine(line, {
    homeDir: "/home/testuser",
    envValues: ["SECRET-ENV-VALUE-12345678"],
  });
  assert.equal(residualCount(scrubbed, [CANARY_BEARER, CANARY_API_KEY]), 0);
  assert.ok(!scrubbed.includes("dXNlcjpwYXNz"));
  assert.ok(!scrubbed.includes("/home/testuser"));
  assert.ok(scrubbed.includes("<HOME>"));
  assert.ok(!scrubbed.includes("SECRET-ENV-VALUE-12345678"));
  // Ordinary words survive.
  assert.ok(scrubbed.includes("path"));
  assert.ok(scrubbed.includes("project/file.txt"));
});

test("redactText: envValuesToScrub only keeps values of length >= 8", () => {
  assert.deepEqual(
    envValuesToScrub({ A: "short", B: "long-enough-value", C: undefined, D: "12345678" }),
    ["long-enough-value", "12345678"],
  );
});

test("redactValue: deep objects, arrays and non-string scalars", () => {
  const out = redactValue({
    list: [{ token: CANARY_TOKEN }, "plain", 42, true, null],
    password: CANARY_API_KEY,
    nested: { deep: { secret_key: CANARY_BEARER } },
    keep: "visible",
  });
  assert.equal(residualCount(JSON.stringify(out), CANARIES), 0);
  assert.equal(out.list[0].token, REDACTED);
  assert.equal(out.list[1], "plain");
  assert.equal(out.list[2], 42);
  assert.equal(out.list[3], true);
  assert.equal(out.list[4], null);
  assert.equal(out.password, REDACTED);
  assert.equal(out.nested.deep.secret_key, REDACTED);
  assert.equal(out.keep, "visible");
});

test("isSensitiveName covers Authorization / api-key / token families, not ordinary names", () => {
  for (const name of [
    "Authorization",
    "authorization",
    "X-Api-Key",
    "api_key",
    "access_token",
    "client_secret",
    "password",
    "Cookie",
    "proxy-authorization",
  ]) {
    assert.equal(isSensitiveName(name), true, name);
  }
  for (const name of ["content-type", "x-request-id", "model", "count", "messages"]) {
    assert.equal(isSensitiveName(name), false, name);
  }
});

test("summarizeRedaction never contains a secret value", () => {
  const summary = summarizeRedaction({
    authorization: `Bearer ${CANARY_BEARER}`,
    "X-Api-Key": CANARY_API_KEY,
    "content-type": "application/json",
  });
  assert.equal(summary.authorization, REDACTED);
  assert.deepEqual(summary.redactedHeaders, ["authorization", "x-api-key"]);
  assert.equal(residualCount(JSON.stringify(summary), CANARIES), 0);
  const absent = summarizeRedaction({ "content-type": "application/json" });
  assert.equal(absent.authorization, "absent");
  assert.deepEqual(absent.redactedHeaders, []);
});

test("non-JSON provider body is scrubbed as text; hashes and model text survive", () => {
  const body = `Bearer ${CANARY_BEARER} sha256: ${"a".repeat(64)} model dualchannel-deterministic-v1`;
  const result = redactProviderRequest({ headers: {}, body });
  assert.equal(residualCount(String(result.body), [CANARY_BEARER]), 0);
  // Evidence hashes are not secrets and must survive redaction.
  assert.ok(String(result.body).includes("a".repeat(64)));
  assert.ok(String(result.body).includes("dualchannel-deterministic-v1"));
});
