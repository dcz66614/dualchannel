// T009 verify:offline — offline gate for the T009 matrix evidence.
// Same rules as the S0 gate (scripts/s0/verify-offline.mjs), applied
// to the T009 capture root evidence/clients/captures/ (+ the T009
// report/log directory), so the production-adapter run is checked
// independently of the S0 evidence:
//   1. every capture envelope's Provider endpoint is 127.0.0.1;
//   2. every Mock LLM request came from a loopback remote address;
//   3. no non-loopback http(s) URL appears anywhere in the evidence;
//   4. no string that looks like a real API key (sk-...) appears;
//   5. no Authorization header value other than <REDACTED> appears.
// JSON Schema dialect identifiers (https://json-schema.org/draft/…)
// are namespace strings embedded in a client's tool definitions
// inside a request BODY sent to the local mock — not endpoints, and
// no request is ever made to them. They are counted separately and
// excluded from the external-endpoint count (same treatment as S0).
// The fixed dummy key is a public fixed test value, not a real
// credential; it must NOT appear literally anywhere in evidence
// (redact.ts contract — enforced by verify:release's
// evidence-no-dummy-key-literal check), so it is NOT counted as a
// key hit here (only sk-… patterns are).
// Counters printed: externalUrls, nonLoopbackRemotes, keyHits — all 0.
// Exit 0 iff every check passes.
// Usage: npm run verify:t009:offline [--root <captures dir>]
import fs from "node:fs";
import path from "node:path";

const PROJECT_ROOT = path.resolve(import.meta.dirname, "..", "..");
const args = process.argv.slice(2);
function argValue(name) {
  const i = args.indexOf(name);
  return i >= 0 && i + 1 < args.length ? args[i + 1] : undefined;
}
const CAPTURES_ROOT = path.resolve(argValue("--root") ?? path.join(PROJECT_ROOT, "evidence", "clients", "captures"));
const T009_DIR = path.join(PROJECT_ROOT, "evidence", "tests", "t009");

const EXTERNAL_URL_RE = /https?:\/\/(?!127\.0\.0\.1(?::|\/|$)|localhost(?::|\/|$))[^\s"'\\]+/g;
const JSON_SCHEMA_ID_RE = /^https:\/\/json-schema\.org\/draft\/[^/]+\/schema$/;

const failures = [];
const notes = [];
function check(name, ok, detail = "") {
  console.log(`  [${ok ? "OK " : "FAIL"}] ${name}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failures.push(name);
}

function listFilesRecursive(root) {
  const out = [];
  if (!fs.existsSync(root)) return out;
  const stack = [root];
  while (stack.length) {
    const cur = stack.pop();
    for (const e of fs.readdirSync(cur, { withFileTypes: true })) {
      const p = path.join(cur, e.name);
      if (e.isDirectory()) stack.push(p);
      else out.push(p);
    }
  }
  return out;
}

let externalUrls = 0;
let schemaIdStrings = 0;
let keyHits = 0;
let nonLoopbackRemotes = 0;
let authLeaks = 0;
let capturesChecked = 0;

const roots = [CAPTURES_ROOT, T009_DIR].filter((r) => fs.existsSync(r));
if (!fs.existsSync(CAPTURES_ROOT)) {
  failures.push("captures directory missing");
  console.log("  [FAIL] evidence/clients/captures/ missing — run npm run test:client-matrix first");
}

for (const root of roots) {
  for (const file of listFilesRecursive(root)) {
    const text = fs.readFileSync(file, "utf8");
    const urls = text.match(EXTERNAL_URL_RE);
    if (urls) {
      for (const u of urls) {
        if (JSON_SCHEMA_ID_RE.test(u)) schemaIdStrings++;
        else {
          externalUrls++;
          notes.push(`${path.relative(PROJECT_ROOT, file)}: ${u}`);
        }
      }
    }
    if (/sk-[A-Za-z0-9]{8,}/.test(text)) keyHits++;
  }
}

if (fs.existsSync(CAPTURES_ROOT)) {
  for (const dir of fs.readdirSync(CAPTURES_ROOT, { withFileTypes: true })) {
    if (!dir.isDirectory()) continue;
    const captureDir = path.join(CAPTURES_ROOT, dir.name);
    const envelopePath = path.join(captureDir, "envelope.json");
    if (!fs.existsSync(envelopePath)) continue;
    capturesChecked++;
    let envelope;
    try {
      envelope = JSON.parse(fs.readFileSync(envelopePath, "utf8"));
    } catch {
      failures.push(`${dir.name}: envelope unreadable`);
      continue;
    }
    const endpoint = envelope.providerTrace?.endpoint;
    if (endpoint !== undefined && endpoint !== "127.0.0.1") {
      failures.push(`${dir.name}: provider endpoint ${endpoint}`);
    }
    const client = envelope.client?.id ?? "cline";
    const mockLog = path.join(captureDir, `mock-requests-${client}.jsonl`);
    if (fs.existsSync(mockLog)) {
      for (const line of fs.readFileSync(mockLog, "utf8").split("\n")) {
        if (!line.trim()) continue;
        try {
          const e = JSON.parse(line);
          if (e.remote && e.remote !== "127.0.0.1" && e.remote !== "::1" && e.remote !== "::ffff:127.0.0.1") {
            nonLoopbackRemotes++;
          }
          if (e.headers?.authorization !== undefined && e.headers.authorization !== "<REDACTED>") {
            authLeaks++;
          }
        } catch {
          // unparseable line: ignore
        }
      }
    }
    const providersPath = path.join(captureDir, "cline-providers.redacted.json");
    if (fs.existsSync(providersPath)) {
      try {
        const providers = JSON.parse(fs.readFileSync(providersPath, "utf8"));
        const baseUrl = providers.providers?.["openai-compatible"]?.settings?.baseUrl ?? "";
        if (baseUrl && new URL(baseUrl).hostname !== "127.0.0.1") {
          failures.push(`${dir.name}: cline baseUrl host is not loopback`);
        }
      } catch {
        failures.push(`${dir.name}: cline-providers.redacted.json unreadable`);
      }
    }
    const gooseEnvPath = path.join(captureDir, "goose-env.redacted.json");
    if (fs.existsSync(gooseEnvPath)) {
      try {
        const env = JSON.parse(fs.readFileSync(gooseEnvPath, "utf8"));
        if (env.OPENAI_HOST && new URL(env.OPENAI_HOST).hostname !== "127.0.0.1") {
          failures.push(`${dir.name}: goose OPENAI_HOST host is not loopback`);
        }
      } catch {
        failures.push(`${dir.name}: goose-env.redacted.json unreadable`);
      }
    }
  }
}

console.log(`captures checked: ${capturesChecked}`);
check("no non-loopback URL in T009 evidence", externalUrls === 0,
  `hits=${externalUrls} (json-schema $schema identifiers excluded: ${schemaIdStrings})`);
check("no non-loopback Mock LLM remote", nonLoopbackRemotes === 0,
  `hits=${nonLoopbackRemotes}`);
check("no real-looking API key in T009 evidence", keyHits === 0, `hits=${keyHits}`);
check("Authorization headers redacted", authLeaks === 0, `leaks=${authLeaks}`);
for (const n of notes.slice(0, 10)) console.log(`  note: ${n}`);

console.log("");
console.log("counters (all must be 0):");
console.log(`  externalUrls=${externalUrls}`);
console.log(`  nonLoopbackRemotes=${nonLoopbackRemotes}`);
console.log(`  keyHits=${keyHits}`);
console.log(`  authLeaks=${authLeaks}`);
console.log(`  jsonSchemaDialectIdentifiers (excluded with reason, see header): ${schemaIdStrings}`);

if (failures.length === 0) {
  console.log("\n=== verify:t009:offline PASS ===");
  process.exit(0);
}
console.log(`\n=== verify:t009:offline FAIL (${failures.length} failed check(s)) ===`);
for (const f of failures) console.log(`  - ${f}`);
process.exit(1);
