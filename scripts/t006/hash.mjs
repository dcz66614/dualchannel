// T006 fixtures:hash — recompute every fixture's canonical self SHA-256
// twice (two independent passes) and compare against the sha256 field in
// the fixture file, fixtures/SHA256SUMS.txt and fixtures/manifest.json.
// Exit 0 iff all 32 agree in both passes (hash stability check).
// Usage: npm run fixtures:hash
import fs from "node:fs";
import {
  MANIFEST_PATH,
  SHA256SUMS_PATH,
  fixtureSelfHash,
  loadAllFixtures,
} from "./common.mjs";

const failures = [];
const all = loadAllFixtures();
const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
const manifestById = new Map((manifest.fixtures ?? []).map((e) => [e.fixtureId, e]));
const sums = new Map(
  fs.readFileSync(SHA256SUMS_PATH, "utf8")
    .split("\n")
    .filter((l) => l.length > 0)
    .map((l) => {
      const m = /^([0-9a-f]{64})  (DC-\d{3}\.json)$/.exec(l);
      return m ? [m[2].replace(".json", ""), m[1]] : [l, null];
    }),
);

let stable = 0;
for (const { fixtureId, fixture } of all) {
  const pass1 = fixtureSelfHash(fixture);
  const pass2 = fixtureSelfHash(JSON.parse(JSON.stringify(fixture)));
  const field = fixture.sha256;
  const sumsHash = sums.get(fixtureId);
  const manifestHash = manifestById.get(fixtureId)?.sha256;
  const ok =
    pass1 === pass2 && pass1 === field && pass1 === sumsHash && pass1 === manifestHash;
  if (ok) stable++;
  else {
    failures.push(
      `${fixtureId}: pass1 ${pass1.slice(0, 12)} pass2 ${pass2.slice(0, 12)} ` +
        `field ${String(field).slice(0, 12)} sums ${String(sumsHash).slice(0, 12)} ` +
        `manifest ${String(manifestHash).slice(0, 12)}`,
    );
  }
  console.log(`  ${fixtureId}  ${pass1}`);
}

console.log(`fixtures:hash: ${stable}/32 fixtures stable across 2 recompute passes and matching field + SHA256SUMS.txt + manifest`);
if (failures.length) {
  console.log(`FAILURES (${failures.length}):`);
  for (const f of failures) console.log(`  - ${f}`);
  process.exit(1);
}
console.log("=== fixtures:hash PASS (stable) ===");
