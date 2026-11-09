// T006 fixtures:coverage — print the frozen 32-fixture coverage matrix and
// fail (exit 1) if any fixed count differs from the PROJECT_BOOK §7 /
// IMPLEMENTATION_PLAN §6.1 contract.
// Usage: npm run fixtures:coverage
import { loadAllFixtures, expectedCategory } from "./common.mjs";

const EXPECTED = {
  total: 32,
  categories: { text: 6, "nested-json": 6, image: 6, structured: 8, error: 6 },
  totalFacts: 83,
  requiredFacts: 81,
};
const CLASSES = [
  "PRESERVED", "MISSING", "DUPLICATED", "REWRITTEN", "CONFLICTED",
  "EXPECTED_CLIENT_HANDLED", "CAPTURE_INCOMPLETE",
];

const failures = [];
const all = loadAllFixtures();
const catCounts = {};
const dispCounts = {};
let totalFacts = 0;
let requiredFacts = 0;
const perClientFactClass = { cline: {}, goose: {} };
const perClientSummary = { cline: {}, goose: {} };

for (const { fixtureId, fixture } of all) {
  if (fixture.category !== expectedCategory(fixtureId)) {
    failures.push(`${fixtureId}: category ${fixture.category} != ${expectedCategory(fixtureId)}`);
  }
  catCounts[fixture.category] = (catCounts[fixture.category] ?? 0) + 1;
  dispCounts[fixture.expectedDisposition] = (dispCounts[fixture.expectedDisposition] ?? 0) + 1;
  totalFacts += fixture.facts.length;
  requiredFacts += fixture.facts.filter((f) => f.required).length;
  for (const client of ["cline", "goose"]) {
    const p = fixture.clientProjection[client];
    for (const [factId, cls] of Object.entries(p.expectedClassificationByFact)) {
      if (!CLASSES.includes(cls)) failures.push(`${fixtureId} ${client} ${factId}: unknown class ${cls}`);
      perClientFactClass[client][cls] = (perClientFactClass[client][cls] ?? 0) + 1;
    }
    const s = fixture.expectedClassification[client];
    perClientSummary[client][s] = (perClientSummary[client][s] ?? 0) + 1;
  }
}

if (all.length !== EXPECTED.total) failures.push(`fixtures ${all.length} != ${EXPECTED.total}`);
for (const [cat, n] of Object.entries(EXPECTED.categories)) {
  if (catCounts[cat] !== n) failures.push(`category ${cat}: ${catCounts[cat] ?? 0} != ${n}`);
}
if (totalFacts !== EXPECTED.totalFacts) failures.push(`total facts ${totalFacts} != ${EXPECTED.totalFacts}`);
if (requiredFacts !== EXPECTED.requiredFacts) failures.push(`required facts ${requiredFacts} != ${EXPECTED.requiredFacts}`);

console.log("fixtures:coverage");
console.log(`  fixtures: ${all.length}/32`);
console.log(
  `  categories: text ${catCounts.text ?? 0}/6, nested-json ${catCounts["nested-json"] ?? 0}/6, ` +
    `image ${catCounts.image ?? 0}/6, structured ${catCounts.structured ?? 0}/8, error ${catCounts.error ?? 0}/6`,
);
console.log(`  facts: ${totalFacts} total, ${requiredFacts} required, ${totalFacts - requiredFacts} optional`);
console.log(
  `  expectedDisposition: MODEL_VISIBLE ${dispCounts.MODEL_VISIBLE ?? 0}, ` +
    `EXPECTED_CLIENT_HANDLED ${dispCounts.EXPECTED_CLIENT_HANDLED ?? 0} ` +
    `(no frozen fixture expects internal handling — S0 honest caveat, see evidence/tests/t006/T006_REPORT.md)`,
);
for (const client of ["cline", "goose"]) {
  const dist = CLASSES.map((c) => `${c} ${perClientFactClass[client][c] ?? 0}`).join(", ");
  console.log(`  per-fact expected classification (${client}, ${totalFacts} facts): ${dist}`);
  console.log(
    `  fixture-level summary (${client}): ` +
      Object.entries(perClientSummary[client]).map(([k, v]) => `${k} ${v}`).join(", "),
  );
}
console.log("  mutation suite (not counted in the 32): 4 operations x 2 = 8 (see fixtures/mutations/index.json)");

if (failures.length) {
  console.log(`FAILURES (${failures.length}):`);
  for (const f of failures) console.log(`  - ${f}`);
  process.exit(1);
}
console.log("=== fixtures:coverage PASS ===");
