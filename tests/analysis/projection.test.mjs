// T007 tests — client projections (src/analysis/adapters/cline.ts, goose.ts).
// Run: npm run test:projection
// Coverage source: the 64 real S0 captures in evidence/s0/captures/
// (cline-DC-*/goose-DC-*, each with envelope.json + mcp-response.json +
// provider-request.json) plus the frozen T006 fixture contracts.
// The adapters must reflect what the clients actually sent, not what the
// fixtures hoped they would send: Goose structuredContent loss is
// reported as absence, never reconstructed.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  CLINE_PROJECTION_CONTRACT,
  extractClineFacts,
  projectClineProviderBody,
} from "../../dist/analysis/adapters/cline.js";
import {
  GOOSE_PROJECTION_CONTRACT,
  extractGooseFacts,
  projectGooseProviderBody,
} from "../../dist/analysis/adapters/goose.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..", "..");
const FIXTURES_DIR = path.join(PROJECT_ROOT, "fixtures");
const CAPTURES_DIR = path.join(PROJECT_ROOT, "evidence", "s0", "captures");

function loadFixture(fixtureId) {
  return JSON.parse(fs.readFileSync(path.join(FIXTURES_DIR, `${fixtureId}.json`), "utf8"));
}

function loadCapture(client, fixtureId) {
  const dir = path.join(CAPTURES_DIR, `${client}-${fixtureId}`);
  const envelope = JSON.parse(fs.readFileSync(path.join(dir, "envelope.json"), "utf8"));
  const mcpResponse = JSON.parse(fs.readFileSync(path.join(dir, "mcp-response.json"), "utf8"));
  const providerBody = JSON.parse(fs.readFileSync(path.join(dir, "provider-request.json"), "utf8"));
  return { dir, envelope, mcpResponse, providerBody };
}

function sourceObject(mcpResponse) {
  if (mcpResponse && typeof mcpResponse === "object" && "result" in mcpResponse) return mcpResponse.result;
  if (mcpResponse && typeof mcpResponse === "object" && "error" in mcpResponse) return mcpResponse.error;
  return mcpResponse;
}

function captureDirs() {
  return fs.readdirSync(CAPTURES_DIR).filter((d) => /^(cline|goose)-DC-\d{3}$/.test(d)).sort();
}

test("projection contracts are frozen and independent", () => {
  assert.equal(CLINE_PROJECTION_CONTRACT.clientId, "cline");
  assert.equal(CLINE_PROJECTION_CONTRACT.clientVersion, "3.0.74");
  assert.equal(CLINE_PROJECTION_CONTRACT.toolMessageForm, "json");
  assert.equal(CLINE_PROJECTION_CONTRACT.preservesStructuredContent, true);
  assert.equal(CLINE_PROJECTION_CONTRACT.preservesImageData, true);
  assert.equal(GOOSE_PROJECTION_CONTRACT.clientId, "goose");
  assert.equal(GOOSE_PROJECTION_CONTRACT.clientVersion, "1.57.0");
  assert.equal(GOOSE_PROJECTION_CONTRACT.toolMessageForm, "text");
  assert.equal(GOOSE_PROJECTION_CONTRACT.preservesStructuredContent, false);
  assert.equal(GOOSE_PROJECTION_CONTRACT.preservesImageData, false);
  assert.equal(
    GOOSE_PROJECTION_CONTRACT.imagePlaceholderText,
    "This tool result included an image that was omitted as the model does not support vision.",
  );
  assert.equal(GOOSE_PROJECTION_CONTRACT.imagePlaceholderHasMime, false);
  assert.notEqual(CLINE_PROJECTION_CONTRACT.contractVersion, GOOSE_PROJECTION_CONTRACT.contractVersion);
});

test("all 64 S0 captures project to exactly one tool message with the contracted form", () => {
  const dirs = captureDirs();
  assert.equal(dirs.length, 64);
  let clineJson = 0;
  let clineJsonError = 0;
  let gooseText = 0;
  for (const dir of dirs) {
    const [client, fixtureId] = dir.split("-DC-");
    const { providerBody } = loadCapture(client, `DC-${fixtureId}`);
    if (client === "cline") {
      const projection = projectClineProviderBody(providerBody);
      assert.equal(projection.toolMessages.length, 1, dir);
      assert.equal(projection.problems.length, 0, dir);
      const form = projection.toolMessages[0].form;
      if (form === "json") clineJson += 1;
      else if (form === "json-error") clineJsonError += 1;
      else assert.fail(`${dir}: unexpected Cline form ${form}`);
      assert.equal(projection.toolMessages[0].formMismatch, false, dir); // json and json-error are both contracted Cline forms
    } else {
      const projection = projectGooseProviderBody(providerBody);
      assert.equal(projection.toolMessages.length, 1, dir);
      assert.equal(projection.problems.length, 0, dir);
      assert.equal(projection.toolMessages[0].form, "text", dir);
      assert.equal(projection.toolMessages[0].formMismatch, false, dir);
      gooseText += 1;
    }
  }
  assert.equal(clineJson, 29); // 32 Cline captures minus 3 protocol-error renderings
  assert.equal(clineJsonError, 3); // DC-029, DC-030, DC-032
  assert.equal(gooseText, 32);
});

test("Cline DC-019: all five structured facts extract as matched JSON", () => {
  const fixture = loadFixture("DC-019");
  const { mcpResponse, providerBody } = loadCapture("cline", "DC-019");
  const outcomes = extractClineFacts(fixture, sourceObject(mcpResponse), providerBody);
  assert.equal(outcomes.length, 5);
  for (const outcome of outcomes) {
    assert.equal(outcome.status, "matched", outcome.factId);
    assert.equal(outcome.representation, "json", outcome.factId);
  }
});

test("Goose DC-019: structured facts are honestly absent, not reconstructed", () => {
  const fixture = loadFixture("DC-019");
  const { mcpResponse, providerBody } = loadCapture("goose", "DC-019");
  const outcomes = extractGooseFacts(fixture, sourceObject(mcpResponse), providerBody);
  assert.equal(outcomes.length, 5);
  for (const outcome of outcomes) {
    assert.equal(outcome.status, "absent", outcome.factId);
    assert.equal(outcome.multiplicity, 0, outcome.factId);
  }
  // The Goose tool message really is just the content text.
  const projection = projectGooseProviderBody(providerBody);
  assert.equal(projection.toolMessages[0].raw, "Found two synthetic records.");
});

test("Cline DC-013: image fact matches by data SHA-256; Goose DC-013: image honestly absent", () => {
  const fixture = loadFixture("DC-013");
  const cline = loadCapture("cline", "DC-013");
  const clineOutcomes = extractClineFacts(fixture, sourceObject(cline.mcpResponse), cline.providerBody);
  const imageCline = clineOutcomes.find((o) => o.factId === "image-013");
  assert.equal(imageCline.status, "matched");
  assert.equal(imageCline.representation, "image-data");
  const goose = loadCapture("goose", "DC-013");
  const gooseOutcomes = extractGooseFacts(fixture, sourceObject(goose.mcpResponse), goose.providerBody);
  const imageGoose = gooseOutcomes.find((o) => o.factId === "image-013");
  assert.equal(imageGoose.status, "absent");
  assert.equal(gooseOutcomes.find((o) => o.factId === "image-id-013").status, "absent");
});

test("DC-025: source conflict is flagged on both clients before any provider check", () => {
  const fixture = loadFixture("DC-025");
  for (const client of ["cline", "goose"]) {
    const { mcpResponse, providerBody } = loadCapture(client, "DC-025");
    const outcomes = client === "cline"
      ? extractClineFacts(fixture, sourceObject(mcpResponse), providerBody)
      : extractGooseFacts(fixture, sourceObject(mcpResponse), providerBody);
    const value = outcomes.find((o) => o.factId === "value-025");
    assert.equal(value.sourceConflict, true, client);
    // Cline carries both conflicting values in its JSON tool message
    // (provider-side conflict); Goose only forwards the content text,
    // so its provider-side outcome is absent — the CONFLICTED class
    // comes from the source-conflict-first mapping (see cross-check).
    assert.equal(value.status, client === "cline" ? "conflicting-values" : "absent", client);
  }
});

test("DC-029/030/032: protocol-error facts extract from both clients' error renderings", () => {
  for (const fixtureId of ["DC-029", "DC-030", "DC-032"]) {
    const fixture = loadFixture(fixtureId);
    for (const client of ["cline", "goose"]) {
      const { mcpResponse, providerBody } = loadCapture(client, fixtureId);
      const outcomes = client === "cline"
        ? extractClineFacts(fixture, sourceObject(mcpResponse), providerBody)
        : extractGooseFacts(fixture, sourceObject(mcpResponse), providerBody);
      for (const outcome of outcomes) {
        assert.equal(outcome.status, "matched", `${client} ${fixtureId} ${outcome.factId}`);
      }
    }
  }
});

test("DC-021/DC-026: declared mirrors are matched at the contract multiplicity on both clients", () => {
  for (const fixtureId of ["DC-021", "DC-026"]) {
    const fixture = loadFixture(fixtureId);
    const cline = loadCapture("cline", fixtureId);
    const clineOutcomes = extractClineFacts(fixture, sourceObject(cline.mcpResponse), cline.providerBody);
    for (const outcome of clineOutcomes) {
      assert.equal(outcome.status, "matched", `cline ${fixtureId} ${outcome.factId}`);
    }
    const goose = loadCapture("goose", fixtureId);
    const gooseOutcomes = extractGooseFacts(fixture, sourceObject(goose.mcpResponse), goose.providerBody);
    for (const outcome of gooseOutcomes) {
      if (fixtureId === "DC-026" && outcome.factId === "mirror-count-026") {
        // mirror_count lives only in structuredContent, which Goose drops.
        assert.equal(outcome.status, "absent", `goose ${fixtureId} ${outcome.factId}`);
      } else {
        assert.equal(outcome.status, "matched", `goose ${fixtureId} ${outcome.factId}`);
      }
    }
  }
});

test("DC-023: explicit null is matched on Cline and absent on Goose; optional absence is consistent", () => {
  const fixture = loadFixture("DC-023");
  const cline = loadCapture("cline", "DC-023");
  const clineOutcomes = extractClineFacts(fixture, sourceObject(cline.mcpResponse), cline.providerBody);
  assert.equal(clineOutcomes.find((o) => o.factId === "null-023").status, "matched");
  assert.equal(clineOutcomes.find((o) => o.factId === "absent-023").status, "absent");
  assert.equal(clineOutcomes.find((o) => o.factId === "absent-023").sourceAbsent, true);
  const goose = loadCapture("goose", "DC-023");
  const gooseOutcomes = extractGooseFacts(fixture, sourceObject(goose.mcpResponse), goose.providerBody);
  assert.equal(gooseOutcomes.find((o) => o.factId === "null-023").status, "absent");
  assert.equal(gooseOutcomes.find((o) => o.factId === "absent-023").status, "absent");
  assert.equal(gooseOutcomes.find((o) => o.factId === "absent-023").sourceAbsent, true);
});

test("every fact of every capture extracts to a defined outcome (no crash, no undefined status)", () => {
  const dirs = captureDirs();
  let facts = 0;
  for (const dir of dirs) {
    const [client, fixtureId] = dir.split("-DC-");
    const fixture = loadFixture(`DC-${fixtureId}`);
    const { mcpResponse, providerBody } = loadCapture(client, `DC-${fixtureId}`);
    const outcomes = client === "cline"
      ? extractClineFacts(fixture, sourceObject(mcpResponse), providerBody)
      : extractGooseFacts(fixture, sourceObject(mcpResponse), providerBody);
    assert.equal(outcomes.length, fixture.facts.length, dir);
    for (const outcome of outcomes) {
      assert.ok(["matched", "absent", "different-value", "conflicting-values", "exceeds-allowed"].includes(outcome.status), `${dir} ${outcome.factId}`);
      assert.equal(typeof outcome.multiplicity, "number", `${dir} ${outcome.factId}`);
      assert.ok(outcome.multiplicity >= 0, `${dir} ${outcome.factId}`);
      facts += 1;
    }
  }
  assert.equal(facts, 166);
});

test("projection of a body without tool messages reports the problem instead of guessing", () => {
  const empty = projectClineProviderBody({ model: "x", messages: [{ role: "user", content: "hi" }] });
  assert.equal(empty.toolMessages.length, 0);
  assert.ok(empty.problems.length >= 1);
  const notObject = projectGooseProviderBody(null);
  assert.equal(notObject.toolMessages.length, 0);
  assert.ok(notObject.problems.length >= 1);
  const noMessages = projectGooseProviderBody({ model: "x" });
  assert.ok(noMessages.problems.length >= 1);
});
