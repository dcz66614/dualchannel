// T003 hash:replay — fixed-capture-set determinism replay.
// Runs the independent Oracle over the frozen capture set N times
// (default 100) and asserts the canonical analysis SHA-256 is identical
// every time. The canonical hash input excludes timestamps, random
// runIds, temporary ports, process IDs and absolute paths (the Oracle
// canonicalises those away — including the clients' wall-clock
// timestamps injected into the provider body, which the Oracle
// normalizes per rules N1-N6 in oracle.py before hashing, while the
// raw providerBodySha256 stays untouched in analysis.json); the replay
// itself does not restart any client — it re-analyses the fixed capture set.
// Usage: npm run hash:replay -- --runs 100
import { spawnSync } from "node:child_process";
import path from "node:path";

const PROJECT_ROOT = path.resolve(import.meta.dirname, "..", "..");

const args = process.argv.slice(2);
function argValue(name, fallback) {
  const i = args.indexOf(name);
  return i >= 0 && i + 1 < args.length ? args[i + 1] : fallback;
}
const runs = Number(argValue("--runs", "100"));
if (!Number.isInteger(runs) || runs < 1) {
  console.error("hash:replay: --runs must be a positive integer");
  process.exit(2);
}

const seen = new Map();
let failures = 0;
for (let i = 1; i <= runs; i++) {
  const res = spawnSync(
    "python3",
    ["oracle/python/oracle.py", "--verify", "fixtures/", "evidence/s0/captures/", "--quiet"],
    { cwd: PROJECT_ROOT, encoding: "utf8" },
  );
  if (res.status !== 0) {
    console.log(`run ${i}/${runs}: oracle exit ${res.status}`);
    console.log(res.stdout);
    console.log(res.stderr);
    failures++;
    break;
  }
  const m = res.stdout.match(/CANONICAL_SHA256=([0-9a-f]{64})/);
  if (!m) {
    console.log(`run ${i}/${runs}: no CANONICAL_SHA256 in oracle output`);
    failures++;
    break;
  }
  seen.set(m[1], (seen.get(m[1]) ?? 0) + 1);
  if (i === 1 || i % 25 === 0 || i === runs) {
    console.log(`run ${i}/${runs}: ${m[1].slice(0, 16)}…`);
  }
}

const distinct = [...seen.keys()];
console.log(`\nhash:replay: ${runs} runs, ${distinct.length} distinct canonical hash(es)`);
for (const h of distinct) console.log(`  ${h} x${seen.get(h)}`);
if (failures === 0 && distinct.length === 1) {
  console.log(`=== hash:replay PASS (${runs}/${runs} identical) ===`);
  process.exit(0);
}
console.log("=== hash:replay FAIL ===");
process.exit(1);
