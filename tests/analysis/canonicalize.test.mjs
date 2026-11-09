// T008 tests — deterministic canonicalization (src/analysis/canonicalize.ts).
// Run: npm run test:classify (includes this file)
// Coverage: key-order-insensitive canonical JSON, volatile-field
// exclusion (runId / timestamps / ports / PIDs / absolute paths),
// Provider-body normalization rules N1–N6, non-mutation of inputs,
// canonical analysis ordering + hashing.
import test from "node:test";
import assert from "node:assert/strict";
import {
  canonicalJson,
  canonicalHash,
  stripVolatile,
  normalizeProviderBodyText,
  normalizeProviderBody,
  providerBodyCanonicalSha256,
  canonicalAnalysis,
  canonicalAnalysisHash,
  canonicalSetHash,
  projectRoot,
} from "../../dist/analysis/canonicalize.js";

test("canonicalJson sorts keys recursively and is insensitive to key order", () => {
  assert.equal(canonicalJson({ b: 1, a: { d: 4, c: 3 } }), '{"a":{"c":3,"d":4},"b":1}');
  assert.equal(canonicalJson({ b: 1, a: 2 }), canonicalJson({ a: 2, b: 1 }));
  assert.equal(canonicalJson([3, 2, 1]), "[3,2,1]"); // array order is significant
  assert.equal(canonicalJson(undefined), "null");
  assert.equal(canonicalJson("a"), '"a"');
});

test("stripVolatile removes runId / timestamps / ports / PIDs, keeps evidence hashes", () => {
  const input = {
    runId: "RUN-123",
    timestamp: "2026-11-08T00:00:00Z",
    createdAt: "2026-11-08",
    port: 41169,
    mockPort: 41169,
    pid: 12345,
    processId: 99,
    fixtureSha256: "abc",
    providerBodySha256: "def",
    nested: { runId: "x", keep: 1 },
  };
  const out = stripVolatile(input);
  assert.deepEqual(out, {
    fixtureSha256: "abc",
    providerBodySha256: "def",
    nested: { keep: 1 },
  });
  assert.deepEqual(input.port, 41169); // input not mutated
});

test("normalizeProviderBodyText applies N1–N6 and leaves fact content alone", () => {
  const root = projectRoot();
  const text = [
    "user <turn-context><current-time>2026-11-07 23:35:00 +00:00</current-time>",
    `<working-directory>${root}</working-directory>`,
    "<turn-budget>12345</turn-budget></turn-context>",
    `<env>Date: 11/7/2026\nWorking Directory: ${root}\n</env>`,
    `path ${root}/fixtures/DC-001.json`,
    "Date: 11/7/2026 outside env stays", // N3 is scoped to <env>...</env>
    "fact SYNTHETIC-VALUE-A stays",
  ].join("\n");
  const out = normalizeProviderBodyText(text);
  assert.ok(!out.includes("23:35:00"), "N1: wall-clock time removed");
  assert.ok(out.includes("<current-time><NORMALIZED></current-time>"));
  assert.ok(!out.includes(root), "N2/N4/N6: absolute project path removed everywhere");
  assert.ok(out.includes("<working-directory><NORMALIZED></working-directory>"));
  assert.ok(out.includes("<turn-budget><NORMALIZED></turn-budget>"));
  assert.ok(out.includes("Date: <NORMALIZED>"), "N3 inside <env>");
  assert.ok(out.includes("Date: 11/7/2026 outside env stays"), "N3 must not touch text outside <env>");
  assert.ok(out.includes("fact SYNTHETIC-VALUE-A stays"), "fact-bearing text untouched");
});

test("normalizeProviderBody deep-copies, normalizes only string leaves, never mutates input", () => {
  const body = {
    model: "m",
    messages: [{ role: "user", content: "<current-time>2026-11-07 23:35:00 +00:00</current-time> hi" }],
    count: 2,
  };
  const out = normalizeProviderBody(body);
  assert.equal(out.messages[0].content, "<current-time><NORMALIZED></current-time> hi");
  assert.equal(out.count, 2);
  assert.ok(body.messages[0].content.includes("23:35:00"), "input not mutated");
});

test("providerBodyCanonicalSha256 is stable when only a timestamp differs", () => {
  const a = { messages: [{ role: "user", content: "<current-time>2026-11-07 23:35:00 +00:00</current-time>" }] };
  const b = { messages: [{ role: "user", content: "<current-time>2026-11-07 23:41:00 +00:00</current-time>" }] };
  assert.equal(providerBodyCanonicalSha256(a), providerBodyCanonicalSha256(b));
  assert.equal(providerBodyCanonicalSha256(null), null);
  const c = { messages: [{ role: "user", content: "different fact text" }] };
  assert.notEqual(providerBodyCanonicalSha256(a), providerBodyCanonicalSha256(c));
});

test("canonicalAnalysis sorts facts by factId and canonicalHash is order-stable", () => {
  const input = {
    fixtureId: "DC-019",
    clientId: "cline",
    fixtureSha256: "abc",
    mcpResponseSha256: "def",
    providerBodyCanonicalSha256: "123",
    facts: [
      { factId: "value-019-a", classification: "PRESERVED", multiplicity: 1, observedValues: ["SYNTHETIC-VALUE-A"] },
      { factId: "count-019", classification: "PRESERVED", multiplicity: 1, observedValues: [2] },
    ],
  };
  const canon = canonicalAnalysis(input);
  assert.deepEqual(canon.facts.map((f) => f.factId), ["count-019", "value-019-a"]);
  const reordered = { ...input, facts: [...input.facts].reverse() };
  assert.equal(canonicalAnalysisHash(input), canonicalAnalysisHash(reordered));
  const changed = {
    ...input,
    facts: input.facts.map((f) => (f.factId === "count-019" ? { ...f, classification: "MISSING" } : f)),
  };
  assert.notEqual(canonicalAnalysisHash(input), canonicalAnalysisHash(changed));
});

test("canonicalSetHash is order-stable across captures", () => {
  const one = {
    fixtureId: "DC-001", clientId: "cline", facts: [{ factId: "a", classification: "PRESERVED", multiplicity: 1, observedValues: ["x"] }],
  };
  const two = {
    fixtureId: "DC-001", clientId: "goose", facts: [{ factId: "a", classification: "MISSING", multiplicity: 0, observedValues: [] }],
  };
  assert.equal(canonicalSetHash([one, two]), canonicalSetHash([two, one]));
  assert.notEqual(canonicalSetHash([one, two]), canonicalSetHash([one]));
});
