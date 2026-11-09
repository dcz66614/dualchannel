// T006 generator: build fixtures/manifest.json, fixtures/SHA256SUMS.txt and
// fixtures/mutations/index.json from the frozen fixture files on disk.
// Deterministic output (fixed key order, sorted lists, trailing newline).
// This generator never edits fixture content; it only records hashes and
// counts. Re-running it on unchanged fixtures must produce byte-identical
// files. Usage: npm run fixtures:manifest
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import {
  FIXTURES_DIR,
  MANIFEST_PATH,
  SHA256SUMS_PATH,
  MUTATIONS_DIR,
  MUTATION_INDEX_PATH,
  fixtureSelfHash,
  sha256Bytes,
  loadAllFixtures,
  expectedCategory,
} from "./common.mjs";

const BASE_COMMIT = "e012328";

function writeJson(file, obj) {
  fs.writeFileSync(file, JSON.stringify(obj, null, 2) + "\n", "utf8");
}

// ---- manifest -------------------------------------------------------------
const all = loadAllFixtures();
if (all.length !== 32) {
  console.error(`fixtures:manifest: expected 32 fixtures, found ${all.length}`);
  process.exit(1);
}
const categoryCounts = {};
let totalFacts = 0;
let requiredFacts = 0;
const entries = all.map(({ file, fixtureId, fixture, rawBytes }) => {
  const facts = fixture.facts ?? [];
  const req = facts.filter((f) => f.required).length;
  totalFacts += facts.length;
  requiredFacts += req;
  categoryCounts[fixture.category] = (categoryCounts[fixture.category] ?? 0) + 1;
  if (fixture.category !== expectedCategory(fixtureId)) {
    console.error(`fixtures:manifest: ${fixtureId} category ${fixture.category} != ${expectedCategory(fixtureId)}`);
    process.exit(1);
  }
  return {
    fixtureId,
    file,
    category: fixture.category,
    sha256: fixtureSelfHash(fixture),
    fileSha256: sha256Bytes(rawBytes),
    facts: facts.length,
    factIds: facts.map((f) => f.factId),
    requiredFacts: req,
    expectedDisposition: fixture.expectedDisposition,
    expectedClassification: fixture.expectedClassification,
  };
});

const manifest = {
  schemaVersion: "dualchannel.fixture-manifest.v1",
  baseCommit: BASE_COMMIT,
  fixtureCount: entries.length,
  categoryCounts,
  totalFacts,
  requiredFacts,
  optionalFacts: totalFacts - requiredFacts,
  fixtures: entries,
};
writeJson(MANIFEST_PATH, manifest);

// SHA256SUMS.txt: canonical self-hash per fixture, sha256sum-style lines.
// NOTE: these are canonical self-hashes (fixture JSON with the sha256 field
// removed, keys sorted), NOT hashes of the file bytes; file-byte hashes
// live in manifest.json as fileSha256.
const sumsLines = entries.map((e) => `${e.sha256}  ${e.file}`).join("\n") + "\n";
fs.writeFileSync(SHA256SUMS_PATH, sumsLines, "utf8");

// ---- mutation index -------------------------------------------------------
const mutDirs = fs
  .readdirSync(MUTATIONS_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory() && /^MUT-[A-Z]+-\d{3}$/.test(d.name))
  .map((d) => d.name)
  .sort();
const byOperation = {};
const mutations = mutDirs.map((dir) => {
  const m = JSON.parse(fs.readFileSync(path.join(MUTATIONS_DIR, dir, "mutation.json"), "utf8"));
  const providerBytes = fs.readFileSync(path.join(MUTATIONS_DIR, dir, "provider-request.json"));
  // mutationHash (S0 definition, scripts/s0/build-mutations.py): SHA-256 of
  // the mutated Provider request body string BEFORE the trailing newline
  // that is appended when the file is written.
  const bodyText = providerBytes.toString("utf8");
  const bodyNoNl = bodyText.endsWith("\n") ? bodyText.slice(0, -1) : bodyText;
  const recomputed = crypto.createHash("sha256").update(bodyNoNl, "utf8").digest("hex");
  if (recomputed !== m.mutationHash) {
    console.error(`fixtures:manifest: ${m.mutationId} mutationHash mismatch (recomputed ${recomputed})`);
    process.exit(1);
  }
  byOperation[m.operation] = (byOperation[m.operation] ?? 0) + 1;
  return {
    mutationId: m.mutationId,
    parentFixtureId: m.parentFixtureId,
    parentClient: m.parentClient,
    operation: m.operation,
    affectedFactId: m.affectedFactId,
    expectedClassification: m.expectedClassification,
    replacementValue: m.replacementValue ?? null,
    mutationHash: m.mutationHash,
    providerRequestFileSha256: sha256Bytes(providerBytes),
    mutationFile: `mutations/${dir}/mutation.json`,
  };
});

writeJson(MUTATION_INDEX_PATH, {
  schemaVersion: "dualchannel.mutation-index.v1",
  count: mutations.length,
  byOperation,
  note: "Mutation suite does NOT count towards the 32 golden fixtures. mutationHash is the SHA-256 of the mutated Provider request body string before the trailing newline written to provider-request.json (S0 definition).",
  mutations,
});

console.log(
  `fixtures:manifest: manifest ${entries.length} fixtures (${totalFacts} facts, ${requiredFacts} required), ` +
    `SHA256SUMS ${entries.length} lines, mutation index ${mutations.length} mutations`,
);
console.log("=== fixtures:manifest OK ===");
