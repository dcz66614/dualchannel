// T005 tests — correlation (src/capture/correlation.ts).
// Run: npm run test:correlation
// Coverage source: the real S0 capture set (evidence/s0/captures/*/envelope.json,
// 64 envelopes) plus synthetic missing / duplicate request-id cases.
// No secret values are printed: assertions only compare keys, statuses and counts.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildCorrelationKey,
  correlateEnvelopes,
  CorrelationRegistry,
  envelopeToCorrelationInput,
  matchSides,
  normalizeRequestId,
} from "../../dist/capture/correlation.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..", "..");
const CAPTURES_DIR = path.join(PROJECT_ROOT, "evidence", "s0", "captures");

function loadS0Envelopes() {
  return fs
    .readdirSync(CAPTURES_DIR)
    .sort()
    .map((dir) =>
      JSON.parse(fs.readFileSync(path.join(CAPTURES_DIR, dir, "envelope.json"), "utf8")),
    );
}

test("stable key: same five fields give the same key, any field change changes it", () => {
  const base = {
    fixtureId: "DC-019",
    runId: "RUN-1",
    clientId: "cline",
    requestId: "3",
    toolName: "get_fixture",
  };
  const a = buildCorrelationKey(base);
  assert.equal(a.key, '["DC-019","RUN-1","cline","3","get_fixture"]');
  assert.equal(a.status, "linked");
  assert.equal(a.linkable, true);
  assert.deepEqual(a.missing, []);
  assert.equal(buildCorrelationKey(base).key, a.key);
  // Each field on its own changes the key.
  for (const [field, value] of [
    ["fixtureId", "DC-020"],
    ["runId", "RUN-2"],
    ["clientId", "goose"],
    ["requestId", "4"],
    ["toolName", "other_tool"],
  ]) {
    assert.notEqual(buildCorrelationKey({ ...base, [field]: value }).key, a.key, field);
  }
  // Numeric JSON-RPC id 3 normalises to the same slot as string "3"
  // (matches the T004 envelope's String(id) conversion).
  assert.equal(buildCorrelationKey({ ...base, requestId: 3 }).key, a.key);
  assert.equal(normalizeRequestId(3), "3");
  assert.equal(normalizeRequestId("3"), "3");
  assert.equal(normalizeRequestId(null), null);
  assert.equal(normalizeRequestId(undefined), null);
  assert.equal(normalizeRequestId(""), null);
});

test("missing request id is explicitly flagged, never silently linked", () => {
  const result = buildCorrelationKey({
    fixtureId: "DC-019",
    runId: "RUN-1",
    clientId: "cline",
    requestId: undefined,
    toolName: "get_fixture",
  });
  assert.equal(result.status, "missing-request-id");
  assert.equal(result.linkable, false);
  assert.deepEqual(result.missing, ["requestId"]);
  assert.equal(result.requestId, null);
  assert.equal(result.key, '["DC-019","RUN-1","cline",null,"get_fixture"]');
  // A missing id must not collide with a real id's key.
  assert.notEqual(
    result.key,
    buildCorrelationKey({
      fixtureId: "DC-019",
      runId: "RUN-1",
      clientId: "cline",
      requestId: "3",
      toolName: "get_fixture",
    }).key,
  );
});

test("missing tool name / fixture / run / client each get their own status", () => {
  const base = {
    fixtureId: "DC-019",
    runId: "RUN-1",
    clientId: "cline",
    requestId: "3",
    toolName: "get_fixture",
  };
  assert.equal(buildCorrelationKey({ ...base, toolName: null }).status, "missing-tool-name");
  assert.equal(buildCorrelationKey({ ...base, fixtureId: "" }).status, "missing-fixture-id");
  assert.equal(buildCorrelationKey({ ...base, runId: null }).status, "missing-run-id");
  assert.equal(buildCorrelationKey({ ...base, clientId: undefined }).status, "missing-client-id");
  for (const r of [
    buildCorrelationKey({ ...base, toolName: null }),
    buildCorrelationKey({ ...base, fixtureId: "" }),
  ]) {
    assert.equal(r.linkable, false);
  }
});

test("duplicate request id: registry flags every sharing entry, none stays linked", () => {
  const registry = new CorrelationRegistry();
  const first = registry.register({
    fixtureId: "DC-019",
    runId: "RUN-1",
    clientId: "cline",
    requestId: "3",
    toolName: "get_fixture",
  });
  assert.equal(first.status, "linked");
  const second = registry.register({
    fixtureId: "DC-019",
    runId: "RUN-1",
    clientId: "cline",
    requestId: "3",
    toolName: "get_fixture",
  });
  assert.equal(second.status, "duplicate-request-id");
  assert.equal(second.duplicate, true);
  assert.equal(second.occurrence, 2);
  assert.equal(second.linkable, false);
  // The first entry is retroactively flagged too: the id no longer
  // identifies one pair, so no pairing may be guessed from it either.
  assert.equal(first.status, "duplicate-request-id");
  assert.equal(first.duplicate, true);
  assert.equal(first.linkable, false);
  assert.equal(registry.summary().duplicateRequestId, 2);
  assert.equal(registry.summary().linked, 0);
  // A third occurrence is still flagged, occurrence 3.
  const third = registry.register({
    fixtureId: "DC-019",
    runId: "RUN-1",
    clientId: "cline",
    requestId: "3",
    toolName: "get_fixture",
  });
  assert.equal(third.occurrence, 3);
  assert.equal(third.status, "duplicate-request-id");
});

test("missing request ids group together but stay unlinked (no guessed pairing)", () => {
  const registry = new CorrelationRegistry();
  const a = registry.register({
    fixtureId: "DC-019",
    runId: "RUN-1",
    clientId: "cline",
    requestId: null,
    toolName: "get_fixture",
  });
  const b = registry.register({
    fixtureId: "DC-019",
    runId: "RUN-1",
    clientId: "cline",
    requestId: undefined,
    toolName: "get_fixture",
  });
  assert.equal(a.key, b.key);
  assert.equal(a.status, "missing-request-id");
  assert.equal(b.status, "missing-request-id");
  assert.equal(a.linkable, false);
  assert.equal(b.linkable, false);
  assert.equal(a.duplicate, true);
  assert.equal(registry.summary().missingRequestId, 2);
});

test("matchSides: matched only when both ids present and equal", () => {
  assert.deepEqual(matchSides({ requestId: "3" }, { requestId: 3 }), {
    matched: true,
    status: "matched",
    requestId: "3",
  });
  assert.equal(matchSides({ requestId: null }, { requestId: "3" }).status, "missing-mcp-request-id");
  assert.equal(
    matchSides({ requestId: "3" }, { requestId: undefined }).status,
    "missing-provider-request-id",
  );
  assert.equal(matchSides({ requestId: "3" }, { requestId: "4" }).status, "mismatch");
  assert.equal(matchSides({ requestId: "3" }, { requestId: "4" }).matched, false);
});

test("S0 capture set: all 64 combinations correlate with stable, distinct, linked keys", () => {
  const envelopes = loadS0Envelopes();
  assert.equal(envelopes.length, 64);
  const { results, summary } = correlateEnvelopes(envelopes);
  assert.equal(summary.total, 64);
  assert.equal(summary.linked, 64);
  assert.equal(summary.missingRequestId, 0);
  assert.equal(summary.duplicateRequestId, 0);
  assert.equal(summary.missingOther, 0);
  assert.equal(summary.unlinked, 0);
  assert.equal(summary.distinctKeys, 64);
  // Every key is stable (rebuilt from the same envelope gives the same key).
  for (let i = 0; i < envelopes.length; i++) {
    const rebuilt = envelopeToCorrelationInput(envelopes[i]);
    assert.equal(buildCorrelationKey(rebuilt).key, results[i].key);
    assert.equal(results[i].linkable, true);
  }
  // Coverage by client: 32 cline + 32 goose, one key per fixture each.
  const byClient = new Map();
  for (const r of results) byClient.set(r.clientId, (byClient.get(r.clientId) ?? 0) + 1);
  assert.equal(byClient.get("cline"), 32);
  assert.equal(byClient.get("goose"), 32);
  const fixtureIds = new Set(results.map((r) => r.fixtureId));
  assert.equal(fixtureIds.size, 32);
});
