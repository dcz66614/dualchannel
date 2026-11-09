// T007 tests — allowedRepresentations decoding (src/analysis/fact-matcher.ts).
// Run: npm run test:representations
// Coverage source: PROJECT_BOOK §5.5/§5.6/§5.8 + fixture contracts
// (DC-009/010/021/023/025/026 image + json-text + mirror cases).
// No new dependencies; node:test only.
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  candidatesFromJsonPayload,
  candidatesFromText,
  carriedValue,
  countTextOccurrences,
  detectTextSlotRewrite,
  extractSourceValues,
  leafMatches,
  matchFact,
  strictEqual,
} from "../../dist/analysis/fact-matcher.js";

function fact(overrides) {
  return {
    factId: "f-1",
    sourcePaths: ["$.structuredContent.value"],
    expectedValue: "SYNTHETIC-VALUE-A",
    required: true,
    expectedMultiplicity: 1,
    allowedRepresentations: ["json"],
    ...overrides,
  };
}

const PNG_1X1_B64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==";
const PNG_1X1_SHA = createHash("sha256").update(Buffer.from(PNG_1X1_B64, "base64")).digest("hex");

test("strictEqual: number vs numeric string, bool vs number, null, order", () => {
  assert.equal(strictEqual(42, "42"), false);
  assert.equal(strictEqual(42, 42), true);
  assert.equal(strictEqual(42, 42.0), true);
  assert.equal(strictEqual(19.95, "19.95"), false);
  assert.equal(strictEqual(true, 1), false);
  assert.equal(strictEqual(null, null), true);
  assert.equal(strictEqual(null, undefined), false);
  assert.equal(strictEqual(null, 0), false);
  assert.equal(strictEqual([1, 2], [2, 1]), false); // arrays: order-sensitive
  assert.equal(strictEqual([1, 2], [1, 2]), true);
  assert.equal(strictEqual({ a: 1, b: 2 }, { b: 2, a: 1 }), true); // objects: key order irrelevant
  assert.equal(strictEqual({ a: 1 }, { a: "1" }), false);
});

test("json: direct structured comparison at the declared path", () => {
  const payload = { structuredContent: { value: "SYNTHETIC-VALUE-A" } };
  const source = payload;
  const candidates = candidatesFromJsonPayload(payload, fact(), source, JSON.stringify(payload));
  const out = matchFact(fact(), candidates, { allowedMultiplicity: 1, source, sourceValues: extractSourceValues(fact(), source) });
  assert.equal(out.status, "matched");
  assert.equal(out.multiplicity, 1);
  assert.equal(out.representation, "json");
});

test("json: declared path carries a different value -> different-value", () => {
  const payload = { structuredContent: { value: "SYNTHETIC-VALUE-B" } };
  const source = payload;
  const candidates = candidatesFromJsonPayload(payload, fact(), source, JSON.stringify(payload));
  const out = matchFact(fact(), candidates, { allowedMultiplicity: 1, source, sourceValues: extractSourceValues(fact(), source) });
  assert.equal(out.status, "different-value");
  assert.deepEqual(out.observedValues, ["SYNTHETIC-VALUE-B"]);
});

test("json: number 42 in the payload does not match expected string '42' and vice versa", () => {
  const payload = { structuredContent: { count_int: 42, count_str: "42" } };
  const source = payload;
  const intFact = fact({ factId: "count-int", sourcePaths: ["$.structuredContent.count_int"], expectedValue: 42 });
  const strFact = fact({ factId: "count-str", sourcePaths: ["$.structuredContent.count_str"], expectedValue: "42" });
  const intOut = matchFact(intFact, candidatesFromJsonPayload(payload, intFact, source, "{}"), { allowedMultiplicity: 1, source, sourceValues: extractSourceValues(intFact, source) });
  const strOut = matchFact(strFact, candidatesFromJsonPayload(payload, strFact, source, "{}"), { allowedMultiplicity: 1, source, sourceValues: extractSourceValues(strFact, source) });
  assert.equal(intOut.status, "matched");
  assert.equal(strOut.status, "matched");
  // Crossed: payload has 42 (number) where "42" (string) is expected.
  const crossed = fact({ factId: "x", sourcePaths: ["$.structuredContent.count_int"], expectedValue: "42" });
  const crossedOut = matchFact(crossed, candidatesFromJsonPayload(payload, crossed, source, "{}"), { allowedMultiplicity: 1, source, sourceValues: extractSourceValues(crossed, source) });
  assert.equal(crossedOut.status, "different-value");
});

test("json-text: a content JSON string carries nested values; a bare scalar string does not", () => {
  // '{"total": 55.25}' carries the number 55.25 (DC-021 shape).
  assert.equal(carriedValue('{"order_id": "DCF-021-ORDER", "total": 55.25}', 55.25), 55.25);
  assert.equal(carriedValue('{"order_id": "DCF-021-ORDER"}', "DCF-021-ORDER"), "DCF-021-ORDER");
  // Bare scalar: the string "42" must NOT carry the number 42 (DC-010 rule).
  assert.equal(carriedValue('"42"', 42), '"42"');
  assert.equal(carriedValue("42", 42), "42");
  assert.equal(leafMatches('"42"', 42), false);
  // ...but a JSON-text string DOES carry a nested string value.
  assert.equal(leafMatches('{"total": 55.25}', 55.25), false); // leafMatches itself is not json-text aware
  const payload = { content: [{ type: "text", text: '{"total": 55.25}' }], structuredContent: { total: 55.25 } };
  const totalFact = fact({ factId: "total-021", sourcePaths: ["$.content[0].text", "$.structuredContent.total"], expectedValue: 55.25, expectedMultiplicity: 2, allowedRepresentations: ["json", "json-text"] });
  const out = matchFact(totalFact, candidatesFromJsonPayload(payload, totalFact, payload, JSON.stringify(payload)), { allowedMultiplicity: 2, source: payload, sourceValues: extractSourceValues(totalFact, payload) });
  assert.equal(out.status, "matched");
  assert.equal(out.multiplicity, 1); // leaf-count: only the structured leaf matches as a leaf
});

test("text: substring for strings, standalone tokens for numbers", () => {
  assert.equal(countTextOccurrences("value 2 and 2 again", 2), 2);
  assert.equal(countTextOccurrences("DCF-026-A has the digit inside a token", 2), 0);
  assert.equal(countTextOccurrences("DCF-026-A", "DCF-026-A"), 1);
  assert.equal(countTextOccurrences("prefix SYNTHETIC-VALUE-A suffix", "SYNTHETIC-VALUE-A"), 1);
  assert.equal(countTextOccurrences("nullified", null), 0); // token rule: "null" inside a word is not null
  assert.equal(countTextOccurrences("value is null", null), 1);
  // Note: "null." does NOT count — the Oracle token guard class
  // includes '.', so a trailing period joins the token (same rule here).
  assert.equal(countTextOccurrences("count 42 items", "42"), 1);
  const textFact = fact({ factId: "t", sourcePaths: ["$.content[0].text"], expectedValue: "SYNTHETIC-VALUE-A", allowedRepresentations: ["text"] });
  const out = matchFact(textFact, candidatesFromText("The value SYNTHETIC-VALUE-A is here.", textFact), { allowedMultiplicity: 1, source: { content: [{ type: "text", text: "The value SYNTHETIC-VALUE-A is here." }] }, sourceValues: extractSourceValues(textFact, { content: [{ type: "text", text: "The value SYNTHETIC-VALUE-A is here." }] }), providerText: "The value SYNTHETIC-VALUE-A is here." });
  assert.equal(out.status, "matched");
  assert.equal(out.representation, "text");
});

test("mirror multiplicity: allowed mirrors are matched, excess is exceeds-allowed", () => {
  // DC-026 shape: content JSON mirror + structuredContent, allowed 2.
  const payload = {
    content: [{ type: "text", text: '{"id": "DCF-026-A", "value": "SYNTHETIC-VALUE-026-A"}' }],
    structuredContent: { id: "DCF-026-A", value: "SYNTHETIC-VALUE-026-A", mirror_count: 2 },
  };
  const mirrorFact = fact({ factId: "value-026", sourcePaths: ["$.content[0].text", "$.structuredContent.value"], expectedValue: "SYNTHETIC-VALUE-026-A", expectedMultiplicity: 2, allowedRepresentations: ["json", "json-text"] });
  const ok = matchFact(mirrorFact, candidatesFromJsonPayload(payload, mirrorFact, payload, JSON.stringify(payload)), { allowedMultiplicity: 2, source: payload, sourceValues: extractSourceValues(mirrorFact, payload) });
  assert.equal(ok.status, "matched");
  assert.equal(ok.multiplicity, 2);
  const over = matchFact(mirrorFact, candidatesFromJsonPayload(payload, mirrorFact, payload, JSON.stringify(payload)), { allowedMultiplicity: 1, source: payload, sourceValues: extractSourceValues(mirrorFact, payload) });
  assert.equal(over.status, "exceeds-allowed");
  assert.equal(over.multiplicity, 2);
});

test("same-valued sibling field is not a second copy (width:1 vs height:1)", () => {
  const payload = { structuredContent: { width: 1, height: 1 } };
  const widthFact = fact({ factId: "width", sourcePaths: ["$.structuredContent.width"], expectedValue: 1 });
  const out = matchFact(widthFact, candidatesFromJsonPayload(payload, widthFact, payload, JSON.stringify(payload)), { allowedMultiplicity: 1, source: payload, sourceValues: extractSourceValues(widthFact, payload) });
  assert.equal(out.status, "matched");
  assert.equal(out.multiplicity, 1);
});

test("image-data: base64 bytes compared by SHA-256, MIME mismatch is different-value", () => {
  const payload = {
    content: [{ type: "image", data: PNG_1X1_B64, mimeType: "image/png" }],
    structuredContent: { image_id: "IMG-DC-013-A" },
    isError: false,
  };
  const imageFact = fact({ factId: "image-013", sourcePaths: ["$.content[0].data"], expectedValue: PNG_1X1_SHA, expectedMultiplicity: 1, allowedRepresentations: ["image-data", "image-placeholder"], valueKind: "image-sha256", mime: "image/png" });
  const out = matchFact(imageFact, candidatesFromJsonPayload(payload, imageFact, payload, JSON.stringify(payload)), { allowedMultiplicity: 1, source: payload, sourceValues: extractSourceValues(imageFact, payload) });
  assert.equal(out.status, "matched");
  assert.equal(out.representation, "image-data");
  // Same MIME, different bytes -> different-value (not absent).
  const otherB64 = Buffer.from("not-a-png").toString("base64");
  const payload2 = { content: [{ type: "image", data: otherB64, mimeType: "image/png" }], isError: false };
  const out2 = matchFact(imageFact, candidatesFromJsonPayload(payload2, imageFact, payload2, JSON.stringify(payload2)), { allowedMultiplicity: 1, source: payload2, sourceValues: extractSourceValues(imageFact, payload2) });
  assert.equal(out2.status, "different-value");
  // MIME changed but data identical -> different-value.
  const payload3 = { content: [{ type: "image", data: PNG_1X1_B64, mimeType: "image/jpeg" }], isError: false };
  const out3 = matchFact(imageFact, candidatesFromJsonPayload(payload3, imageFact, payload3, JSON.stringify(payload3)), { allowedMultiplicity: 1, source: payload3, sourceValues: extractSourceValues(imageFact, payload3) });
  assert.equal(out3.status, "different-value");
});

test("image-placeholder: MIME retained in text counts only when allowed; Goose placeholder has no MIME", () => {
  const imageFact = fact({ factId: "image-013", sourcePaths: ["$.content[0].data"], expectedValue: PNG_1X1_SHA, expectedMultiplicity: 1, allowedRepresentations: ["image-data", "image-placeholder"], valueKind: "image-sha256", mime: "image/png" });
  const gooseText = "This tool result included an image that was omitted as the model does not support vision.";
  const source = { content: [{ type: "image", data: PNG_1X1_B64, mimeType: "image/png" }] };
  const gooseOut = matchFact(imageFact, candidatesFromText(gooseText, imageFact), { allowedMultiplicity: 1, source, sourceValues: extractSourceValues(imageFact, source), providerText: gooseText });
  assert.equal(gooseOut.status, "absent"); // no MIME, no data: honestly absent
  // A placeholder that retains the MIME string is a placeholder match.
  const mimeText = "Image (image/png) omitted.";
  const mimeOut = matchFact(imageFact, candidatesFromText(mimeText, imageFact), { allowedMultiplicity: 1, source, sourceValues: extractSourceValues(imageFact, source), providerText: mimeText });
  assert.equal(mimeOut.status, "matched");
  assert.equal(mimeOut.representation, "image-placeholder");
  // ...unless the fixture does not allow the placeholder representation.
  const noPlaceholderFact = { ...imageFact, allowedRepresentations: ["image-data"] };
  const denied = matchFact(noPlaceholderFact, candidatesFromText(mimeText, noPlaceholderFact), { allowedMultiplicity: 1, source, sourceValues: extractSourceValues(noPlaceholderFact, source), providerText: mimeText });
  assert.equal(denied.status, "absent");
  assert.equal(denied.ignoredCandidates, 1);
});

test("null vs missing: explicit null matches, dropped null is absent", () => {
  const payload = { structuredContent: { explicit_null: null, present: "x" } };
  const nullFact = fact({ factId: "null-023", sourcePaths: ["$.structuredContent.explicit_null"], expectedValue: null });
  const out = matchFact(nullFact, candidatesFromJsonPayload(payload, nullFact, payload, JSON.stringify(payload)), { allowedMultiplicity: 1, source: payload, sourceValues: extractSourceValues(nullFact, payload) });
  assert.equal(out.status, "matched");
  const dropped = { structuredContent: { present: "x" } };
  const out2 = matchFact(nullFact, candidatesFromJsonPayload(dropped, nullFact, dropped, JSON.stringify(dropped)), { allowedMultiplicity: 1, source: payload, sourceValues: extractSourceValues(nullFact, payload) });
  assert.equal(out2.status, "absent");
});

test("optional fact absent in the source: consistent absence vs invented value", () => {
  const absentFact = fact({ factId: "absent-023", sourcePaths: ["$.structuredContent.absent_key"], expectedValue: null, required: false });
  const source = { structuredContent: { present: "x" } };
  const sourceValues = extractSourceValues(absentFact, source);
  assert.equal(sourceValues.sourceAbsent, true);
  const clean = { structuredContent: { present: "x" } };
  const out = matchFact(absentFact, candidatesFromJsonPayload(clean, absentFact, source, JSON.stringify(clean)), { allowedMultiplicity: 1, source, sourceValues, providerText: "" });
  assert.equal(out.status, "absent");
  assert.equal(out.sourceAbsent, true);
  const invented = { structuredContent: { present: "x", absent_key: "made-up" } };
  const out2 = matchFact(absentFact, candidatesFromJsonPayload(invented, absentFact, source, JSON.stringify(invented)), { allowedMultiplicity: 1, source, sourceValues, providerText: "" });
  assert.equal(out2.status, "different-value");
});

test("source conflict: two source paths, two different carried values", () => {
  const conflictFact = fact({ factId: "value-025", sourcePaths: ["$.content[0].text", "$.structuredContent.value"], expectedValue: "SYNTHETIC-VALUE-025-STRUCTURED", allowedRepresentations: ["text", "json", "json-text"] });
  const source = { content: [{ type: "text", text: "SYNTHETIC-VALUE-025-TEXT" }], structuredContent: { value: "SYNTHETIC-VALUE-025-STRUCTURED" } };
  const extracted = extractSourceValues(conflictFact, source);
  assert.equal(extracted.sourceConflict, true);
  assert.deepEqual(extracted.distinctCarried.sort(), ["SYNTHETIC-VALUE-025-STRUCTURED", "SYNTHETIC-VALUE-025-TEXT"].sort());
  const payload = JSON.parse(JSON.stringify(source));
  const out = matchFact(conflictFact, candidatesFromJsonPayload(payload, conflictFact, source, JSON.stringify(payload)), { allowedMultiplicity: 1, source, sourceValues: extracted });
  assert.equal(out.sourceConflict, true);
  assert.equal(out.status, "conflicting-values");
});

test("text slot test: filled slot is different-value, empty slot is absent", () => {
  const source = { content: [{ type: "text", text: "Record SYNTHETIC-VALUE-A is ready." }] };
  const slotFact = fact({ factId: "s", sourcePaths: ["$.content[0].text"], expectedValue: "SYNTHETIC-VALUE-A", allowedRepresentations: ["text"] });
  // Slot filled with another value.
  assert.equal(
    detectTextSlotRewrite(slotFact, source, "Record SYNTHETIC-VALUE-B is ready."),
    "SYNTHETIC-VALUE-B",
  );
  // Slot simply gone.
  assert.equal(detectTextSlotRewrite(slotFact, source, "Record is ready."), null);
  // Expected value present: no rewrite.
  assert.equal(detectTextSlotRewrite(slotFact, source, "Record SYNTHETIC-VALUE-A is ready."), null);
});
