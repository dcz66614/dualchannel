// T012 gate harness — `npm test`.
// Runs every unit/integration suite (each via its existing npm script,
// which already builds first) plus the independent Oracle golden tests.
// Only runs tests and aggregates results; no product logic, no fixes.
// Usage: npm test
// Exit 0 iff every suite exits 0. Full log: evidence/tests/t012/npm-test.log
// Summary JSON: evidence/tests/t012/npm-test-summary.json
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runCmd, writeLogFile } from "./runner.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..", "..");
const OUT_DIR = path.join(PROJECT_ROOT, "evidence", "tests", "t012");
const LOG_PATH = path.join(OUT_DIR, "npm-test.log");
const SUMMARY_PATH = path.join(OUT_DIR, "npm-test-summary.json");

const SUITES = [
  { label: "test:proxy", command: "npm", args: ["run", "test:proxy"] },
  { label: "test:capture", command: "npm", args: ["run", "test:capture"] },
  { label: "test:correlation", command: "npm", args: ["run", "test:correlation"] },
  { label: "test:redaction", command: "npm", args: ["run", "test:redaction"] },
  { label: "test:retention", command: "npm", args: ["run", "test:retention"] },
  { label: "test:path-extractor", command: "npm", args: ["run", "test:path-extractor"] },
  { label: "test:projection", command: "npm", args: ["run", "test:projection"] },
  { label: "test:representations", command: "npm", args: ["run", "test:representations"] },
  { label: "test:classify", command: "npm", args: ["run", "test:classify"] },
  { label: "test:report", command: "npm", args: ["run", "test:report"] },
  { label: "test:ui", command: "npm", args: ["run", "test:ui"] },
  { label: "oracle_tests.py", command: "python3", args: ["oracle/python/oracle_tests.py"] },
];

function countPassed(stdout, stderr) {
  // node --test prints "ℹ pass N"; vitest prints "Tests  N passed" (ANSI);
  // oracle_tests.py prints "golden tests: N passed, 0 failed".
  const text = `${stdout}\n${stderr}`.replace(/\x1b\[[0-9;]*m/g, "");
  const node = text.match(/ℹ pass (\d+)/);
  if (node) return Number(node[1]);
  const vitest = text.match(/Tests\s+(\d+) passed/);
  if (vitest) return Number(vitest[1]);
  const oracle = text.match(/golden tests: (\d+) passed/);
  if (oracle) return Number(oracle[1]);
  return null;
}

function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const results = [];
  let logText = "";
  for (const s of SUITES) {
    console.log(`[npm test] running ${s.label} ...`);
    const r = runCmd(s.label, s.command, s.args, { cwd: PROJECT_ROOT });
    const passed = countPassed(r.stdout, r.stderr);
    results.push({ suite: s.label, exitCode: r.exitCode, wallMs: r.ms, passed });
    logText += `\n===== ${s.label} (exit=${r.exitCode}, wallMs=${r.ms}) =====\n--- stdout ---\n${r.stdout}--- stderr ---\n${r.stderr}`;
    console.log(`[npm test] ${s.label}: exit=${r.exitCode}${passed !== null ? ` passed=${passed}` : ""}`);
  }
  fs.writeFileSync(LOG_PATH, logText.trimStart(), "utf8");
  const failed = results.filter((r) => r.exitCode !== 0);
  const summary = {
    command: "npm test",
    suites: results,
    totalSuites: results.length,
    failedSuites: failed.map((r) => r.suite),
    pass: failed.length === 0,
  };
  fs.writeFileSync(SUMMARY_PATH, JSON.stringify(summary, null, 2) + "\n", "utf8");
  console.log(`\n=== npm test ${summary.pass ? "PASS" : "FAIL"} (${results.length - failed.length}/${results.length} suites exit 0) ===`);
  process.exit(summary.pass ? 0 : 1);
}

main();
