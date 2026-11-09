// T006 fixtures:validate — triple check, exit 0 iff ALL pass:
//   1. S0 contract validator (scripts/s0/validate-fixtures.mjs, run
//      unmodified as a subprocess): 32/32 fixtures, groups, paths,
//      image hashes, projection coverage, self SHA-256.
//   2. Ajv 2020-12 JSON Schema validation of every fixture against
//      fixtures/schema/fixture.schema.json. Ajv 8.20.0 is already locked
//      in package-lock.json (transitive dep of @modelcontextprotocol/sdk)
//      and installed in node_modules; no new package was installed.
//   3. Manifest + SHA256SUMS + mutation-index consistency: manifest lists
//      exactly the 32 fixtures with matching canonical sha256 / file
//      byte sha256 / category / facts; SHA256SUMS.txt lines match the
//      recomputed canonical hashes; the mutation index lists 8 mutations
//      (4 operations x 2), each mutationHash recomputing from its
//      provider-request.json body and agreeing with its envelope, each
//      parent fixture + affected fact existing.
// Usage: npm run fixtures:validate
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import Ajv2020 from "ajv/dist/2020.js";
import {
  PROJECT_ROOT,
  FIXTURES_DIR,
  SCHEMA_PATH,
  MANIFEST_PATH,
  SHA256SUMS_PATH,
  MUTATIONS_DIR,
  MUTATION_INDEX_PATH,
  fixtureSelfHash,
  sha256Hex,
  sha256Bytes,
  loadAllFixtures,
} from "./common.mjs";

const failures = [];
const fail = (msg) => failures.push(msg);
let s0Pass = 0;
let schemaPass = 0;
let manifestPass = 0;
let hashPass = 0;
let mutationPass = 0;

// ---- 1. S0 validator (unmodified) -----------------------------------------
{
  const r = spawnSync(process.execPath, ["scripts/s0/validate-fixtures.mjs"], {
    cwd: PROJECT_ROOT,
    encoding: "utf8",
  });
  process.stdout.write(r.stdout ?? "");
  process.stderr.write(r.stderr ?? "");
  if (r.status !== 0) fail("S0 validator (scripts/s0/validate-fixtures.mjs) exited non-zero");
  else s0Pass = 32;
}

// ---- load fixtures ---------------------------------------------------------
const all = loadAllFixtures();
if (all.length !== 32) fail(`expected 32 fixture files, found ${all.length}`);
const byId = new Map(all.map((a) => [a.fixtureId, a]));

// ---- 2. Ajv 2020-12 schema -------------------------------------------------
{
  const schema = JSON.parse(fs.readFileSync(SCHEMA_PATH, "utf8"));
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  const validate = ajv.compile(schema);
  for (const { fixtureId, fixture } of all) {
    const ok = validate(fixture);
    if (ok) schemaPass++;
    else {
      fail(
        `${fixtureId}: Ajv schema errors: ${validate.errors
          .map((e) => `${e.instancePath || "/"} ${e.message}`)
          .join("; ")}`,
      );
    }
  }
}

// ---- 3a. manifest ----------------------------------------------------------
{
  let manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
  } catch (e) {
    fail(`manifest unreadable: ${e.message}`);
  }
  if (manifest) {
    if (manifest.schemaVersion !== "dualchannel.fixture-manifest.v1") {
      fail(`manifest schemaVersion ${manifest.schemaVersion}`);
    }
    if (manifest.fixtureCount !== 32 || !Array.isArray(manifest.fixtures) || manifest.fixtures.length !== 32) {
      fail(`manifest fixtureCount ${manifest.fixtureCount} / entries ${manifest.fixtures?.length}`);
    }
    const seen = new Set();
    for (const e of manifest.fixtures ?? []) {
      const a = byId.get(e.fixtureId);
      if (!a) { fail(`manifest entry ${e.fixtureId} has no fixture file`); continue; }
      seen.add(e.fixtureId);
      const selfHash = fixtureSelfHash(a.fixture);
      if (e.sha256 !== selfHash) fail(`manifest ${e.fixtureId} sha256 mismatch`);
      if (e.fileSha256 !== sha256Bytes(a.rawBytes)) fail(`manifest ${e.fixtureId} fileSha256 mismatch`);
      if (e.file !== `${e.fixtureId}.json`) fail(`manifest ${e.fixtureId} file name ${e.file}`);
      if (e.category !== a.fixture.category) fail(`manifest ${e.fixtureId} category mismatch`);
      if (e.facts !== a.fixture.facts.length) fail(`manifest ${e.fixtureId} facts count mismatch`);
      if (JSON.stringify(e.factIds) !== JSON.stringify(a.fixture.facts.map((f) => f.factId))) {
        fail(`manifest ${e.fixtureId} factIds mismatch`);
      }
      if (e.expectedDisposition !== a.fixture.expectedDisposition) {
        fail(`manifest ${e.fixtureId} expectedDisposition mismatch`);
      }
      manifestPass++;
    }
    if (seen.size !== 32) fail(`manifest covers ${seen.size}/32 fixtures`);
    if (manifest.totalFacts !== all.reduce((n, a) => n + a.fixture.facts.length, 0)) {
      fail(`manifest totalFacts ${manifest.totalFacts}`);
    }
  }
}

// ---- 3b. SHA256SUMS.txt ----------------------------------------------------
{
  let sumsText;
  try {
    sumsText = fs.readFileSync(SHA256SUMS_PATH, "utf8");
  } catch (e) {
    fail(`SHA256SUMS.txt unreadable: ${e.message}`);
  }
  if (sumsText !== undefined) {
    const lines = sumsText.split("\n").filter((l) => l.length > 0);
    if (lines.length !== 32) fail(`SHA256SUMS.txt has ${lines.length} lines, expected 32`);
    const seen = new Set();
    for (const line of lines) {
      const m = /^([0-9a-f]{64})  (DC-\d{3}\.json)$/.exec(line);
      if (!m) { fail(`SHA256SUMS.txt malformed line: ${line}`); continue; }
      const [, hash, file] = m;
      const a = byId.get(file.replace(".json", ""));
      if (!a) { fail(`SHA256SUMS.txt unknown file ${file}`); continue; }
      seen.add(file);
      if (hash !== fixtureSelfHash(a.fixture)) fail(`SHA256SUMS.txt ${file} hash mismatch`);
      else hashPass++;
    }
    if (seen.size !== 32) fail(`SHA256SUMS.txt covers ${seen.size}/32 fixtures`);
  }
}

// ---- 3c. mutation index -----------------------------------------------------
{
  let index;
  try {
    index = JSON.parse(fs.readFileSync(MUTATION_INDEX_PATH, "utf8"));
  } catch (e) {
    fail(`mutation index unreadable: ${e.message}`);
  }
  if (index) {
    if (index.schemaVersion !== "dualchannel.mutation-index.v1") {
      fail(`mutation index schemaVersion ${index.schemaVersion}`);
    }
    if (index.count !== 8 || !Array.isArray(index.mutations) || index.mutations.length !== 8) {
      fail(`mutation index count ${index.count} / entries ${index.mutations?.length}`);
    }
    const ops = {};
    for (const m of index.mutations ?? []) {
      ops[m.operation] = (ops[m.operation] ?? 0) + 1;
      const dir = path.join(MUTATIONS_DIR, m.mutationId);
      let record;
      try {
        record = JSON.parse(fs.readFileSync(path.join(dir, "mutation.json"), "utf8"));
      } catch (e) {
        fail(`${m.mutationId}: mutation.json unreadable: ${e.message}`);
        continue;
      }
      let ok = true;
      const bad = (why) => { fail(`${m.mutationId}: ${why}`); ok = false; };
      if (record.mutationId !== m.mutationId) bad("index mutationId != mutation.json");
      if (record.parentFixtureId !== m.parentFixtureId) bad("parentFixtureId mismatch");
      if (record.operation !== m.operation) bad("operation mismatch");
      if (record.affectedFactId !== m.affectedFactId) bad("affectedFactId mismatch");
      if (record.expectedClassification !== m.expectedClassification) bad("expectedClassification mismatch");
      if (record.mutationHash !== m.mutationHash) bad("mutationHash mismatch vs mutation.json");
      const parent = byId.get(m.parentFixtureId);
      if (!parent) bad(`parent fixture ${m.parentFixtureId} not in 32`);
      else if (!parent.fixture.facts.some((f) => f.factId === m.affectedFactId)) {
        bad(`affected fact ${m.affectedFactId} not in parent ${m.parentFixtureId}`);
      }
      const providerBytes = fs.readFileSync(path.join(dir, "provider-request.json"));
      const bodyText = providerBytes.toString("utf8");
      const bodyNoNl = bodyText.endsWith("\n") ? bodyText.slice(0, -1) : bodyText;
      if (sha256Hex(bodyNoNl) !== m.mutationHash) bad("mutationHash does not recompute from provider-request.json");
      if (sha256Bytes(providerBytes) !== m.providerRequestFileSha256) {
        bad("providerRequestFileSha256 mismatch");
      }
      let envelope;
      try {
        envelope = JSON.parse(fs.readFileSync(path.join(dir, "envelope.json"), "utf8"));
      } catch (e) {
        bad(`envelope.json unreadable: ${e.message}`);
      }
      if (envelope && envelope.providerTrace?.rawBodySha256 !== m.mutationHash) {
        bad("envelope rawBodySha256 != mutationHash");
      }
      if (!["DROP_FIELD", "DUPLICATE_FACT", "REWRITE_VALUE", "CONFLICT_VALUE"].includes(m.operation)) {
        bad(`unknown operation ${m.operation}`);
      }
      if (ok) mutationPass++;
    }
    for (const op of ["DROP_FIELD", "DUPLICATE_FACT", "REWRITE_VALUE", "CONFLICT_VALUE"]) {
      if (ops[op] !== 2) fail(`mutation operation ${op} count ${ops[op] ?? 0}, expected 2`);
    }
  }
}

console.log(
  `fixtures:validate: s0 ${s0Pass}/32, ajv-schema ${schemaPass}/32, manifest ${manifestPass}/32, ` +
    `hashes ${hashPass}/32, mutations ${mutationPass}/8`,
);
if (failures.length) {
  console.log(`FAILURES (${failures.length}):`);
  for (const f of failures) console.log(`  - ${f}`);
  process.exit(1);
}
console.log("=== fixtures:validate PASS ===");
