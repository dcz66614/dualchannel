// T012 gate harness — full offline scan over the FRESH matrix evidence.
// Same rules as scripts/s0/verify-offline.mjs (S0 captures only), extended
// to the fresh T012 matrix captures (evidence/clients/captures/) plus
// fixtures/mutations/, so the T012 gate checks the evidence it actually
// produced — not only the frozen S0 set.
//   1. every capture envelope's Provider endpoint is 127.0.0.1;
//   2. every Mock LLM request came from a loopback remote address;
//   3. no non-loopback http(s) URL anywhere in the scanned evidence
//      (json-schema.org dialect identifiers inside a client's tool
//      definitions are counted separately and excluded — namespace
//      strings in a request BODY sent to the local mock, never fetched);
//   4. no string that looks like a real API key (sk-...) appears;
//   5. no Authorization header value other than <REDACTED> appears.
// Exit 0 iff externalUrls == 0, nonLoopbackRemotes == 0, keyHits == 0,
// authLeaks == 0. Output: evidence/offline/offline-report.json (+ console).
// Usage: npm run verify:offline:full
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..", "..");
const OUT_DIR = path.join(PROJECT_ROOT, "evidence", "offline");

const ROOTS = [
  ["evidence/s0/captures", path.join(PROJECT_ROOT, "evidence", "s0", "captures")],
  ["evidence/clients/captures", path.join(PROJECT_ROOT, "evidence", "clients", "captures")],
  ["fixtures/mutations", path.join(PROJECT_ROOT, "fixtures", "mutations")],
];

const EXTERNAL_URL_RE = /https?:\/\/(?!127\.0\.0\.1(?::|\/|$)|localhost(?::|\/|$))[^\s"'\\]+/g;
const JSON_SCHEMA_ID_RE = /^https:\/\/json-schema\.org\/draft\/[^/]+\/schema$/;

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

function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  let externalUrls = 0;
  let schemaIdStrings = 0;
  let keyHits = 0;
  let nonLoopbackRemotes = 0;
  let authLeaks = 0;
  let capturesChecked = 0;
  let filesScanned = 0;
  const externalHits = [];
  const failures = [];

  function check(name, ok, detail = "") {
    console.log(`  [${ok ? "OK " : "FAIL"}] ${name}${detail ? ` — ${detail}` : ""}`);
    if (!ok) failures.push(name);
  }

  for (const [label, root] of ROOTS) {
    const files = listFilesRecursive(root);
    filesScanned += files.length;
    for (const file of files) {
      const text = fs.readFileSync(file, "utf8");
      const urls = text.match(EXTERNAL_URL_RE);
      if (urls) {
        for (const u of urls) {
          if (JSON_SCHEMA_ID_RE.test(u)) schemaIdStrings++;
          else {
            externalUrls++;
            externalHits.push(`${path.relative(PROJECT_ROOT, file)}: ${u}`);
          }
        }
      }
      if (/sk-[A-Za-z0-9]{8,}/.test(text)) keyHits++;
    }
    console.log(`  scanned ${label}: ${files.length} files`);
  }

  // Per-capture structural checks on both capture sets — mirroring
  // scripts/s0/verify-offline.mjs exactly: envelope provider endpoint,
  // mock-requests-<client>.jsonl `remote` + `headers.authorization`,
  // cline providers baseUrl host, goose OPENAI_HOST host.
  for (const [, root] of ROOTS.slice(0, 2)) {
    if (!fs.existsSync(root)) continue;
    for (const dir of fs.readdirSync(root).filter((d) => /^(cline|goose)-DC-\d{3}$/.test(d)).sort()) {
      capturesChecked++;
      const captureDir = path.join(root, dir);
      const envelope = JSON.parse(fs.readFileSync(path.join(captureDir, "envelope.json"), "utf8"));
      const endpoint = envelope.providerTrace?.endpoint ?? envelope.provider?.endpoint;
      if (endpoint && endpoint !== "127.0.0.1" && endpoint !== "localhost") {
        failures.push(`${dir}: provider endpoint ${endpoint}`);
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
            // unparseable line: ignore (same as S0 script)
          }
        }
      } else {
        failures.push(`${dir}: mock-requests-${client}.jsonl missing`);
      }
      const providersPath = path.join(captureDir, "cline-providers.json");
      if (fs.existsSync(providersPath)) {
        try {
          const providers = JSON.parse(fs.readFileSync(providersPath, "utf8"));
          const baseUrl = providers.providers?.["openai-compatible"]?.settings?.baseUrl ?? "";
          if (baseUrl && new URL(baseUrl).hostname !== "127.0.0.1") {
            failures.push(`${dir}: cline baseUrl host is not loopback`);
          }
        } catch {
          failures.push(`${dir}: cline-providers.json unreadable`);
        }
      }
      const gooseEnvPath = path.join(captureDir, "goose-env.json");
      if (fs.existsSync(gooseEnvPath)) {
        try {
          const env = JSON.parse(fs.readFileSync(gooseEnvPath, "utf8"));
          if (env.OPENAI_HOST && new URL(env.OPENAI_HOST).hostname !== "127.0.0.1") {
            failures.push(`${dir}: goose OPENAI_HOST host is not loopback`);
          }
        } catch {
          failures.push(`${dir}: goose-env.json unreadable`);
        }
      }
    }
  }

  check("external URLs (non-loopback, excl. json-schema.org dialect ids)", externalUrls === 0, `externalUrls=${externalUrls}`);
  check("non-loopback Mock remotes", nonLoopbackRemotes === 0, `nonLoopbackRemotes=${nonLoopbackRemotes}`);
  check("real API key patterns (sk-...)", keyHits === 0, `keyHits=${keyHits}`);
  check("Authorization leaks", authLeaks === 0, `authLeaks=${authLeaks}`);
  console.log(`  files scanned: ${filesScanned}; captures checked: ${capturesChecked}; json-schema.org dialect ids excluded: ${schemaIdStrings}`);

  const report = {
    command: "npm run verify:offline:full",
    dateUtc: new Date().toISOString(),
    rootsScanned: ROOTS.map(([label]) => label),
    filesScanned,
    capturesChecked,
    externalUrls,
    externalHits,
    schemaIdStringsExcluded: schemaIdStrings,
    nonLoopbackRemotes,
    keyHits,
    authLeaks,
    pass: failures.length === 0,
  };
  fs.writeFileSync(path.join(OUT_DIR, "offline-report.json"), JSON.stringify(report, null, 2) + "\n", "utf8");
  console.log(`\n=== verify:offline:full ${report.pass ? "PASS" : "FAIL"} (external successful requests: ${externalUrls}) ===`);
  process.exit(report.pass ? 0 : 1);
}

main();
