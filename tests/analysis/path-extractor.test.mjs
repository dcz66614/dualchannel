// T007 tests — JSONPath subset extractor (src/analysis/path-extractor.ts).
// Run: npm run test:path-extractor
// Coverage source: PROJECT_BOOK §5.4/§5.5 + every sourcePath shape in
// fixtures/DC-001.json..DC-032.json (nested JSON, arrays, null/missing,
// Unicode keys, content JSON text, image placeholder field paths).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  extract,
  extractAll,
  isValidJsonPath,
  listLeaves,
  parseJsonPath,
  renderPath,
} from "../../dist/analysis/path-extractor.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..", "..");
const FIXTURES_DIR = path.join(PROJECT_ROOT, "fixtures");

const DOC = {
  structuredContent: {
    count: 2,
    items: [
      { id: "DCF-019-A", value: "SYNTHETIC-VALUE-A" },
      { id: "DCF-019-B", value: "SYNTHETIC-VALUE-B" },
    ],
    user: { name: "SYNTHETIC-USER-007", contact: { email: "synthetic-007@example.local" } },
    count_int: 42,
    count_str: "42",
    price: 19.95,
    explicit_null: null,
    "合成键": "SYNTHETIC-VALUE-011-KEY",
    "emoji🎉": "SYNTHETIC-VALUE-011-EMOJI",
    nested: { "café": "SYNTHETIC-VALUE-011-CAFE" },
    "ke.y": "dotted",
    "sp ace": "spaced",
  },
  content: [
    { type: "text", text: '{"order_id": "DCF-021-ORDER", "total": 55.25}' },
    { type: "image", data: "aGVsbG8=", mimeType: "image/png" },
  ],
  error: { code: -32602, message: "Invalid params: something failed." },
};

test("plain paths: nested objects, arrays, indexes", () => {
  assert.deepEqual(extract(DOC, "$.structuredContent.count"), { status: "found", value: 2, path: "$.structuredContent.count" });
  assert.equal(extract(DOC, "$.structuredContent.items[0].id").value, "DCF-019-A");
  assert.equal(extract(DOC, "$.structuredContent.items[1].value").value, "SYNTHETIC-VALUE-B");
  assert.equal(extract(DOC, "$.structuredContent.user.contact.email").value, "synthetic-007@example.local");
  assert.equal(extract(DOC, "$.content[1].mimeType").value, "image/png");
  assert.equal(extract(DOC, "$.error.code").value, -32602);
  assert.deepEqual(extract(DOC, "$"), { status: "found", value: DOC, path: "$" });
});

test("null is found, never missing; missing keys and out-of-range indexes are missing", () => {
  const nullResult = extract(DOC, "$.structuredContent.explicit_null");
  assert.equal(nullResult.status, "found");
  assert.equal(nullResult.value, null);
  assert.equal(extract(DOC, "$.structuredContent.absent_key").status, "missing");
  assert.equal(extract(DOC, "$.structuredContent.items[2].id").status, "missing");
  assert.equal(extract(DOC, "$.structuredContent.items[0].nope").status, "missing");
  assert.equal(extract(DOC, "$.content[5].text").status, "missing");
  // null vs missing are different statuses even though both carry no value
  assert.notEqual(
    extract(DOC, "$.structuredContent.explicit_null").status,
    extract(DOC, "$.structuredContent.absent_key").status,
  );
});

test("number vs numeric string are different values at extraction time", () => {
  const intResult = extract(DOC, "$.structuredContent.count_int");
  const strResult = extract(DOC, "$.structuredContent.count_str");
  assert.equal(intResult.value, 42);
  assert.equal(typeof intResult.value, "number");
  assert.equal(strResult.value, "42");
  assert.equal(typeof strResult.value, "string");
  assert.notStrictEqual(intResult.value, strResult.value);
  assert.equal(extract(DOC, "$.structuredContent.price").value, 19.95);
});

test("Unicode keys: dot form and bracket-quoted form both work", () => {
  assert.equal(extract(DOC, "$.structuredContent.合成键").value, "SYNTHETIC-VALUE-011-KEY");
  assert.equal(extract(DOC, "$.structuredContent.emoji🎉").value, "SYNTHETIC-VALUE-011-EMOJI");
  assert.equal(extract(DOC, "$.structuredContent.nested.café").value, "SYNTHETIC-VALUE-011-CAFE");
  assert.equal(extract(DOC, "$.structuredContent['合成键']").value, "SYNTHETIC-VALUE-011-KEY");
  assert.equal(extract(DOC, '$.structuredContent["emoji🎉"]').value, "SYNTHETIC-VALUE-011-EMOJI");
  assert.equal(extract(DOC, "$.structuredContent['ke.y']").value, "dotted");
  assert.equal(extract(DOC, "$.structuredContent['sp ace']").value, "spaced");
  // A dotted key without brackets is a different (nested) path, not the same key.
  assert.equal(extract(DOC, "$.structuredContent.ke.y").status, "missing");
});

test("array order is significant: [0] and [1] are different facts", () => {
  assert.notEqual(
    extract(DOC, "$.structuredContent.items[0].id").value,
    extract(DOC, "$.structuredContent.items[1].id").value,
  );
});

test("unresolved: malformed paths, unsupported constructs, traversal through scalars", () => {
  for (const bad of [
    "",
    "structuredContent.count", // no leading $
    "$.a[1:3]", // slice: unsupported
    "$.a[?(@.x==1)]", // filter: unsupported
    "$.a[-1]", // negative index: unsupported
    "$.a[", // unterminated bracket
    "$.a['unterminated",
    "$.a.",
    "$..",
    "$.a..",
    "$[1,2]",
  ]) {
    assert.equal(parseJsonPath(bad).ok, false, bad);
    assert.equal(extract(DOC, bad).status, "unresolved", bad);
  }
  // Traversal through a scalar cannot resolve: unresolved, not missing.
  assert.equal(extract(DOC, "$.structuredContent.count.foo").status, "unresolved");
  assert.equal(extract(DOC, "$.structuredContent.count[0]").status, "unresolved");
  assert.equal(extract(DOC, "$.content[0].text.x").status, "unresolved");
  // Wildcard / recursive segments are unresolved for single-value extract.
  assert.equal(extract(DOC, "$.structuredContent.items[*].id").status, "unresolved");
  assert.equal(extract(DOC, "$..id").status, "unresolved");
  assert.equal(isValidJsonPath("$.a.b[0]"), true);
  assert.equal(isValidJsonPath("$.a[?(@.x)]"), false);
});

test("extractAll: wildcard and recursive descent, minimal implementation", () => {
  const ids = extractAll(DOC, "$.structuredContent.items[*].id");
  assert.equal(ids.unresolved, false);
  assert.deepEqual(ids.matches.map((m) => m.value), ["DCF-019-A", "DCF-019-B"]);
  assert.deepEqual(ids.matches.map((m) => m.path), ["$.structuredContent.items[0].id", "$.structuredContent.items[1].id"]);

  const allIds = extractAll(DOC, "$..id");
  assert.deepEqual(allIds.matches.map((m) => m.value), ["DCF-019-A", "DCF-019-B"]);
  const values = extractAll(DOC, "$.structuredContent.items.*");
  assert.equal(values.matches.length, 2); // two item objects
  const descendants = extractAll(DOC, "$..*");
  assert.ok(descendants.matches.length > 10);
  assert.ok(!descendants.matches.some((m) => m.path === "$")); // root itself is not a descendant
  // Wildcard over a scalar matches nothing (not an error, not unresolved).
  assert.deepEqual(extractAll(DOC, "$.structuredContent.count[*]").matches, []);
  // Plain paths behave like extract through extractAll.
  assert.deepEqual(extractAll(DOC, "$.structuredContent.count").matches, [{ path: "$.structuredContent.count", value: 2 }]);
  assert.deepEqual(extractAll(DOC, "$.structuredContent.absent_key").matches, []);
  assert.equal(extractAll(DOC, "$.a[1:2]").unresolved, true);
});

test("renderPath round-trips parse for plain and quoted paths", () => {
  for (const p of ["$.a.b[0].c", "$.structuredContent.合成键", "$.a['ke.y']", "$.a[0][1]", "$"]) {
    const parsed = parseJsonPath(p);
    assert.equal(parsed.ok, true, p);
    if (parsed.ok) assert.equal(renderPath(parsed.segments), p, p);
  }
});

test("listLeaves: sorted keys, deterministic, null is a leaf", () => {
  const leaves = listLeaves({ b: 1, a: { c: null, d: [true, "x"] } });
  assert.deepEqual(leaves, [
    { path: "$.a.c", value: null },
    { path: "$.a.d[0]", value: true },
    { path: "$.a.d[1]", value: "x" },
    { path: "$.b", value: 1 },
  ]);
  assert.deepEqual(listLeaves({}), []);
});

test("every fixture sourcePath parses and extracts from its own mcpResponse", () => {
  const files = fs.readdirSync(FIXTURES_DIR).filter((f) => /^DC-\d{3}\.json$/.test(f)).sort();
  assert.equal(files.length, 32);
  let checked = 0;
  for (const file of files) {
    const fixture = JSON.parse(fs.readFileSync(path.join(FIXTURES_DIR, file), "utf8"));
    // The fixture's sourcePaths resolve against its mcpResponse object
    // as written: the CallToolResult for normal fixtures, and the
    // {"error": {...}} object for protocol-error fixtures (DC-029/030/
    // 032 — their $.error.* paths resolve against the full error
    // object, not against an unwrapped error payload; see T007_REPORT).
    const source = fixture.mcpResponse;
    for (const fact of fixture.facts) {
      for (const sourcePath of fact.sourcePaths) {
        assert.equal(isValidJsonPath(sourcePath), true, `${fixture.fixtureId} ${fact.factId} ${sourcePath}`);
        const result = extract(source, sourcePath);
        // Every declared path either resolves or is a declared-absent
        // optional fact (DC-023 absent_key); it must never be unresolved.
        assert.notEqual(result.status, "unresolved", `${fixture.fixtureId} ${fact.factId} ${sourcePath}`);
        if (fact.required) assert.equal(result.status, "found", `${fixture.fixtureId} ${fact.factId} ${sourcePath}`);
        checked += 1;
      }
    }
  }
  assert.equal(checked, 94, `checked ${checked} declared source paths (83 facts, 11 with two paths)`);
});
