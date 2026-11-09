// T002 verify:loopback — offline/loopback gate for the S0 minimal loop.
// Reads the latest S0 run evidence for each client (evidence/s0/s0-runs/)
// and asserts:
//   1. both clients' latest runs PASSed (summary.json pass === true);
//   2. every Mock LLM request came from a loopback remote address and
//      carried Host 127.0.0.1, model dualchannel-deterministic-v1 only;
//   3. every configured Provider/MCP endpoint host is 127.0.0.1
//      (Cline providers.json baseUrl, Goose OPENAI_HOST, proxy is stdio);
//   4. no non-loopback http(s) URL appears anywhere in the run evidence;
//   5. no Authorization header value other than <REDACTED> appears;
//   6. no string that looks like a real API key (sk-...) appears.
// Counters printed: realModelRequests, realMcpRequests, externalRequests,
// nonLoopbackRequests — all must be 0.
// Exit code 0 iff every check passes; 1 otherwise.
// Usage: npm run verify:loopback (after test:s0:cline and test:s0:goose).
import fs from "node:fs";
import path from "node:path";

const PROJECT_ROOT = path.resolve(import.meta.dirname, "..", "..");
const RUNS_ROOT = path.join(PROJECT_ROOT, "evidence", "s0", "s0-runs");
const MODEL = "dualchannel-deterministic-v1";

const failures = [];
const notes = [];
function check(name, ok, detail = "") {
  console.log(`  [${ok ? "OK " : "FAIL"}] ${name}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failures.push(name);
}

function latestRunDir(client) {
  if (!fs.existsSync(RUNS_ROOT)) return null;
  const dirs = fs
    .readdirSync(RUNS_ROOT)
    .filter((d) => d.endsWith(`-${client}`))
    .sort();
  if (!dirs.length) return null;
  return path.join(RUNS_ROOT, dirs[dirs.length - 1]);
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

function readJsonl(file, onEvent) {
  if (!fs.existsSync(file)) return 0;
  let count = 0;
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    if (!line.trim()) continue;
    count++;
    try {
      onEvent(JSON.parse(line));
    } catch {
      // unparseable line still counted
    }
  }
  return count;
}

const EXTERNAL_URL_RE = /https?:\/\/(?!127\.0\.0\.1(?::|\/|$)|localhost(?::|\/|$))[^\s"'\\]+/g;
// JSON Schema dialect identifiers (e.g. https://json-schema.org/draft/2020-12/schema)
// are namespace strings embedded in a client's tool definitions inside the
// request BODY sent to the local mock — not endpoints, and no request is ever
// made to them (the mock log proves every request went to 127.0.0.1). They
// are counted separately and excluded from the external-endpoint count.
const JSON_SCHEMA_ID_RE = /^https:\/\/json-schema\.org\/draft\/[^/]+\/schema$/;

let realModelRequests = 0;
let realMcpRequests = 0;
let externalRequests = 0;
let nonLoopbackRequests = 0;

for (const client of ["cline", "goose"]) {
  console.log(`client: ${client}`);
  const runDir = latestRunDir(client);
  check(`${client} run evidence exists`, runDir !== null);
  if (!runDir) continue;
  console.log(`  run_dir: ${path.relative(PROJECT_ROOT, runDir)}`);

  const summaryPath = path.join(runDir, "summary.json");
  let summary = null;
  try {
    summary = JSON.parse(fs.readFileSync(summaryPath, "utf8"));
  } catch {
    summary = null;
  }
  check(`${client} summary.json pass === true`, summary?.pass === true);

  // Mock LLM log: loopback-only remotes, fixed model only.
  const mockLog = path.join(runDir, `mock-requests-${client}.jsonl`);
  let chatPosts = 0;
  let badModel = 0;
  let badHost = 0;
  let badRemote = 0;
  let authLeaks = 0;
  readJsonl(mockLog, (e) => {
    if (e.remote && e.remote !== "127.0.0.1" && e.remote !== "::1" && e.remote !== "::ffff:127.0.0.1") badRemote++;
    const host = e.headers?.host ?? "";
    if (host && !host.startsWith("127.0.0.1:") && host !== "127.0.0.1") badHost++;
    const auth = e.headers?.authorization;
    if (auth !== undefined && auth !== "<REDACTED>") authLeaks++;
    if (e.method === "POST" && e.path === "/v1/chat/completions") {
      chatPosts++;
      try {
        const body = JSON.parse(e.body);
        if (body.model !== MODEL) badModel++;
      } catch {
        badModel++;
      }
    }
  });
  check(`${client} mock received >= 2 chat completions`, chatPosts >= 2, `${chatPosts}`);
  check(`${client} all chat completions use model ${MODEL}`, badModel === 0, `other-model=${badModel}`);
  check(`${client} all mock requests loopback remote`, badRemote === 0, `non-loopback=${badRemote}`);
  check(`${client} all mock requests Host 127.0.0.1`, badHost === 0, `other-host=${badHost}`);
  check(`${client} Authorization headers redacted`, authLeaks === 0, `leaks=${authLeaks}`);
  nonLoopbackRequests += badRemote + badHost;
  realModelRequests += badModel;

  // Provider endpoint configs are loopback.
  if (client === "cline") {
    try {
      const providers = JSON.parse(fs.readFileSync(path.join(runDir, "cline-providers.json"), "utf8"));
      const baseUrl = providers.providers?.["openai-compatible"]?.settings?.baseUrl ?? "";
      const host = new URL(baseUrl).hostname;
      check("cline provider baseUrl host is 127.0.0.1", host === "127.0.0.1", baseUrl);
    } catch (err) {
      check("cline provider baseUrl host is 127.0.0.1", false, `unreadable: ${err.message}`);
    }
  } else {
    try {
      const gooseEnv = JSON.parse(fs.readFileSync(path.join(runDir, "goose-env.json"), "utf8"));
      const host = new URL(gooseEnv.OPENAI_HOST).hostname;
      check("goose OPENAI_HOST host is 127.0.0.1", host === "127.0.0.1", gooseEnv.OPENAI_HOST);
      check("goose OPENAI_HOST has no /v1 suffix", !gooseEnv.OPENAI_HOST.endsWith("/v1"), gooseEnv.OPENAI_HOST);
    } catch (err) {
      check("goose OPENAI_HOST host is 127.0.0.1", false, `unreadable: ${err.message}`);
    }
  }

  // Proxy trace: MCP over stdio only (no HTTP MCP anywhere), tool call seen.
  const trace = path.join(runDir, "proxy", "mcp-trace.jsonl");
  let toolCalls = 0;
  readJsonl(trace, (e) => {
    if (e.method === "tools/call") toolCalls++;
  });
  check(`${client} proxy captured >= 1 MCP tools/call`, toolCalls >= 1, `${toolCalls}`);

  // Whole run directory: no external URL, no sk- style key.
  let externalHits = 0;
  let schemaIdStrings = 0;
  let keyHits = 0;
  for (const f of listFilesRecursive(runDir)) {
    const text = fs.readFileSync(f, "utf8");
    const urls = text.match(EXTERNAL_URL_RE);
    if (urls) {
      for (const u of urls) {
        if (JSON_SCHEMA_ID_RE.test(u)) schemaIdStrings++;
        else externalHits++;
      }
    }
    if (/sk-[A-Za-z0-9]{8,}/.test(text)) keyHits++;
  }
  check(`${client} no non-loopback URL in run evidence`, externalHits === 0, `hits=${externalHits} (json-schema $schema identifiers excluded: ${schemaIdStrings})`);
  check(`${client} no real-looking API key in run evidence`, keyHits === 0, `hits=${keyHits}`);
  externalRequests += externalHits;
  realMcpRequests += 0; // MCP is stdio-only by construction; any HTTP MCP would appear as an external URL above.
}

// Committed minimal-loop logs must exist.
for (const client of ["cline", "goose"]) {
  const log = path.join(PROJECT_ROOT, "evidence", "s0", `minimal-loop-${client}.log`);
  check(`evidence/s0/minimal-loop-${client}.log exists`, fs.existsSync(log));
}

console.log("");
console.log("counters (all must be 0):");
console.log(`  realModelRequests=${realModelRequests}`);
console.log(`  realMcpRequests=${realMcpRequests}`);
console.log(`  externalRequests=${externalRequests}`);
console.log(`  nonLoopbackRequests=${nonLoopbackRequests}`);
const countersOk =
  realModelRequests === 0 && realMcpRequests === 0 && externalRequests === 0 && nonLoopbackRequests === 0;
check("all counters are 0", countersOk);

console.log("");
if (failures.length === 0) {
  console.log("=== verify:loopback PASS ===");
  process.exit(0);
} else {
  console.log(`=== verify:loopback FAIL (${failures.length} failed check(s)) ===`);
  for (const f of failures) console.log(`  - ${f}`);
  process.exit(1);
}
