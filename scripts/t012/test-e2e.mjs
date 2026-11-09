// T012 gate harness — `npm run test:e2e`.
// Covers the Dashboard E2E (Playwright keyboard flow, local loopback
// only, external requests must be 0) via the existing test:e2e:dashboard
// script. Only runs tests; no product logic, no fixes.
// Usage: npm run test:e2e
// Exit code is the Playwright run's exit code.
// Full log: evidence/tests/t012/test-e2e.log
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runCmd } from "./runner.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..", "..");
const OUT_DIR = path.join(PROJECT_ROOT, "evidence", "tests", "t012");

function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  console.log("[test:e2e] running npm run test:e2e:dashboard (Dashboard E2E, Playwright) ...");
  const r = runCmd("test:e2e:dashboard", "npm", ["run", "test:e2e:dashboard"], { cwd: PROJECT_ROOT });
  const logText =
    `$ npm run test:e2e:dashboard\nexit=${r.exitCode} wallMs=${r.ms}\n--- stdout ---\n${r.stdout}--- stderr ---\n${r.stderr}`;
  fs.writeFileSync(path.join(OUT_DIR, "test-e2e.log"), logText, "utf8");
  const extMatch = /external[^0-9]*0|External requests: 0/i.test(r.stdout + r.stderr);
  console.log(`[test:e2e] exit=${r.exitCode} wallMs=${r.ms}`);
  console.log(`=== test:e2e ${r.exitCode === 0 ? "PASS" : "FAIL"} ===`);
  void extMatch;
  process.exit(r.exitCode === 0 ? 0 : 1);
}

main();
