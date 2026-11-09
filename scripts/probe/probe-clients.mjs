// T001 probe orchestrator: runs the local Provider + MCP smoke test for
// Cline CLI and Goose CLI against the local stubs in this directory.
// Isolation: all client config/state lives under <project>/tmp/probe-<runId>/
// (never ~/.cline, ~/.config/goose, or any other user config). The only
// network endpoints are 127.0.0.1 mock LLM ports. Fake key is the fixed
// constant DUALCHANNEL_LOCAL_ONLY (not a real credential).
// Usage: node scripts/probe/probe-clients.mjs [--only cline|goose]
// Exit code: 0 iff every selected client PASSes; 1 otherwise.
// Output: human summary on stdout + machine-readable evidence under
//   evidence/s0/probe-runs/<runId>/  (per-client stdout/stderr, mock + MCP
//   request logs, summary.json).
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..", "..");
const MODEL = "dualchannel-deterministic-v1";
const FAKE_KEY = "DUALCHANNEL_LOCAL_ONLY";
const PROMPT =
  "Call the MCP tool get_fixture with fixture_id DC-T001, then reply with the exact value field from the tool result.";
const CANARY = "SYNTHETIC-VALUE-T001";
const CLIENT_TIMEOUT_MS = 150_000;

const only = process.argv.includes("--only")
  ? process.argv[process.argv.indexOf("--only") + 1]
  : null;

const runId = new Date().toISOString().replace(/[:.]/g, "-").replace("T", "_").replace("Z", "");
const runDir = path.join(PROJECT_ROOT, "evidence", "s0", "probe-runs", runId);
const tmpRoot = path.join(PROJECT_ROOT, "tmp", `probe-${runId}`);
fs.mkdirSync(runDir, { recursive: true });
fs.mkdirSync(tmpRoot, { recursive: true });

const extraPath = [path.join(process.env.HOME ?? "", ".npm-global", "bin"), path.join(process.env.HOME ?? "", ".local", "bin")]
  .filter(Boolean)
  .join(path.delimiter);
const envBase = { ...process.env, PATH: `${extraPath}${path.delimiter}${process.env.PATH ?? ""}` };

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

const TAIL_MAX = 256 * 1024; // in-memory tail cap; full output goes to files

function runWithTimeout(cmd, args, opts, timeoutMs) {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, { ...opts, stdio: ["ignore", "pipe", "pipe"] });
    const outStream = opts.stdoutFile ? fs.createWriteStream(opts.stdoutFile) : null;
    const errStream = opts.stderrFile ? fs.createWriteStream(opts.stderrFile) : null;
    let stdoutTail = "";
    let stderrTail = "";
    const append = (current, chunk) => {
      const next = current + chunk.toString();
      return next.length > TAIL_MAX ? next.slice(-TAIL_MAX) : next;
    };
    child.stdout.on("data", (d) => {
      outStream?.write(d);
      stdoutTail = append(stdoutTail, d);
    });
    child.stderr.on("data", (d) => {
      errStream?.write(d);
      stderrTail = append(stderrTail, d);
    });
    let done = false;
    const finish = (exitCode, timedOut, killedAfterResult) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      clearInterval(watcher);
      outStream?.end();
      errStream?.end();
      resolve({ exitCode, timedOut, killedAfterResult, stdout: stdoutTail, stderr: stderrTail });
    };
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      finish(null, true, false);
    }, timeoutMs);
    // Some clients emit their final result but linger (e.g. hub daemon keeps
    // the event loop alive). Treat a run_result line in the stdout FILE as
    // completion and kill the process.
    const watcher = setInterval(() => {
      if (!opts.onRunResult || !opts.stdoutFile) return;
      try {
        const size = fs.statSync(opts.stdoutFile).size;
        const buf = Buffer.alloc(Math.min(size, 65536));
        const fd = fs.openSync(opts.stdoutFile, "r");
        fs.readSync(fd, buf, 0, buf.length, Math.max(0, size - buf.length));
        fs.closeSync(fd);
        if (buf.toString().includes("run_result")) {
          child.kill("SIGKILL");
          finish(null, false, true);
        }
      } catch {
        // file not yet created; keep waiting
      }
    }, 1000);
    child.on("close", (code) => finish(code, false, false));
    child.on("error", (err) => {
      stderrTail += `\nSPAWN_ERROR: ${err.message}\n`;
      finish(null, false, false);
    });
  });
}

// Stream-read a JSONL file without loading it whole into memory.
// onEvent(parsedLine) is called for EVERY line; returns the line count.
import readline from "node:readline";

async function readJsonl(file, onEvent) {
  let count = 0;
  if (!fs.existsSync(file)) return count;
  const rl = readline.createInterface({ input: fs.createReadStream(file), crlfDelay: Infinity });
  for await (const line of rl) {
    if (!line.trim()) continue;
    count++;
    if (onEvent) {
      try {
        onEvent(JSON.parse(line));
      } catch {
        // unparseable line: still counted
      }
    }
  }
  return count;
}

async function mockLogSummary(file) {
  let chatPosts = 0;
  let toolResultPosts = 0;
  let modelPosts = 0;
  const total = await readJsonl(file, (e) => {
    if (e.method === "POST" && e.path === "/v1/chat/completions") {
      chatPosts++;
      try {
        const body = JSON.parse(e.body);
        if (body.model === "dualchannel-deterministic-v1") modelPosts++;
        const msgs = body.messages ?? [];
        if (msgs.some((m) => m.role === "tool" || JSON.stringify(m).includes("SYNTHETIC-VALUE-T001"))) {
          toolResultPosts++;
        }
      } catch {
        // ignore
      }
    }
  });
  return { total, chatPosts, toolResultPosts, modelPosts };
}

async function mcpLogSummary(file) {
  let toolCalls = 0;
  let initialize = 0;
  let toolsList = 0;
  const total = await readJsonl(file, (e) => {
    if (e.method === "tools/call") toolCalls++;
    if (e.method === "initialize") initialize++;
    if (e.method === "tools/list") toolsList++;
  });
  return { total, toolCalls, initialize, toolsList };
}

// Chunked substring search over a file (no whole-file load).
async function fileContains(file, needle) {
  if (!fs.existsSync(file)) return false;
  const stream = fs.createReadStream(file, { highWaterMark: 64 * 1024 });
  let carry = "";
  for await (const chunk of stream) {
    const text = carry + chunk.toString("utf8");
    if (text.includes(needle)) return true;
    carry = text.slice(-Math.max(0, needle.length - 1));
  }
  return false;
}

async function startMock(client) {
  const logFile = path.join(runDir, `mock-requests-${client}.jsonl`);
  const mock = spawn("node", [path.join(__dirname, "mock-llm.mjs"), "--port", "0", "--log", logFile], {
    cwd: PROJECT_ROOT,
    stdio: ["ignore", "pipe", "pipe"],
  });
  let out = "";
  const port = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("mock LLM did not print a port in 10s")), 10_000);
    mock.stdout.on("data", (d) => {
      out += d.toString();
      const m = out.match(/MOCK_LLM_PORT=(\d+)/);
      if (m) {
        clearTimeout(timer);
        resolve(Number(m[1]));
      }
    });
    mock.stderr.on("data", (d) => (out += d.toString()));
    mock.on("close", () => {
      clearTimeout(timer);
      reject(new Error(`mock LLM exited early. output: ${out}`));
    });
  });
  return { proc: mock, port, logFile };
}

async function probeCline(mockPort) {
  const name = "cline";
  const iso = path.join(tmpRoot, "cline");
  const cfgDir = path.join(iso, "config");
  const dataDir = path.join(iso, "data");
  fs.mkdirSync(dataDir, { recursive: true });
  const mcpLog = path.join(runDir, "mcp-requests-cline.jsonl");
  const mcpSettings = path.join(dataDir, "settings", "cline_mcp_settings.json");
  const env = { ...envBase, CLINE_MCP_SETTINGS_PATH: mcpSettings };
  const baseUrl = `http://127.0.0.1:${mockPort}/v1`;
  const steps = {};

  steps.auth = await runWithTimeout(
    "cline",
    ["auth", "--provider", "openai-compatible", "--apikey", FAKE_KEY, "--modelid", MODEL, "--baseurl", baseUrl, "--config", cfgDir, "--data-dir", dataDir],
    { cwd: PROJECT_ROOT, env, stdoutFile: path.join(runDir, "cline-auth.stdout"), stderrFile: path.join(runDir, "cline-auth.stderr") },
    60_000,
  );
  steps.mcpAdd = await runWithTimeout(
    "cline",
    ["mcp", "add", "dualchannel-mock", "--yes", "--", "node", path.join(__dirname, "mcp-stub.mjs"), "--log", mcpLog],
    { cwd: PROJECT_ROOT, env, stdoutFile: path.join(runDir, "cline-mcp-add.stdout"), stderrFile: path.join(runDir, "cline-mcp-add.stderr") },
    60_000,
  );
  const runStarted = Date.now();
  steps.run = await runWithTimeout(
    "cline",
    ["--config", cfgDir, "--data-dir", dataDir, "--yolo", "--json", PROMPT],
    { cwd: PROJECT_ROOT, env, onRunResult: true, stdoutFile: path.join(runDir, "cline-run.stdout"), stderrFile: path.join(runDir, "cline-run.stderr") },
    CLIENT_TIMEOUT_MS,
  );
  steps.runMs = Date.now() - runStarted;
  await sleep(800); // let output streams flush to disk

  // Provider config snapshot, redacted (FIX-T013-P1-02: the fixed dummy
  // key must never reach evidence in the clear — redact.ts contract).
  const providersPath = path.join(dataDir, "settings", "providers.json");
  if (fs.existsSync(providersPath)) {
    fs.writeFileSync(
      path.join(runDir, "cline-providers.json"),
      fs.readFileSync(providersPath, "utf8").split(FAKE_KEY).join("<REDACTED>"),
    );
  }
  if (fs.existsSync(mcpSettings)) {
    fs.copyFileSync(mcpSettings, path.join(runDir, "cline-mcp-settings.json"));
  }

  const mockSummary = await mockLogSummary(path.join(runDir, `mock-requests-${name}.jsonl`));
  const mcpSummary = await mcpLogSummary(mcpLog);
  const stdoutHasCanary = await fileContains(path.join(runDir, "cline-run.stdout"), CANARY);
  const hasRunResult = await fileContains(path.join(runDir, "cline-run.stdout"), '"type":"run_result"');
  const hasErrorResult = await fileContains(path.join(runDir, "cline-run.stdout"), '"finishReason":"error"');
  const runResultOk = hasRunResult && !hasErrorResult;

  const checks = {
    authExit0: steps.auth.exitCode === 0,
    mcpAddExit0: steps.mcpAdd.exitCode === 0,
    mockReceivedChatCompletions: mockSummary.chatPosts,
    mockReceivedToolResultPost: mockSummary.toolResultPosts,
    mockRequestsTotal: mockSummary.total,
    mcpReceivedToolsCall: mcpSummary.toolCalls,
    mcpInitialize: mcpSummary.initialize,
    mcpToolsList: mcpSummary.toolsList,
    stdoutContainsCanary: stdoutHasCanary,
    runResultNotError: runResultOk,
    runTimedOut: steps.run.timedOut,
    runKilledAfterResult: steps.run.killedAfterResult,
    runExitCode: steps.run.exitCode,
    runMs: steps.runMs,
  };
  const pass =
    checks.authExit0 &&
    checks.mcpAddExit0 &&
    mockSummary.chatPosts >= 2 &&
    mockSummary.toolResultPosts >= 1 &&
    mcpSummary.toolCalls >= 1 &&
    stdoutHasCanary &&
    runResultOk;
  return { client: name, pass, checks, note: "cline --json run_result observed; process may linger after result (killedAfterResult) — see evidence." };
}

async function probeGoose(mockPort) {
  const name = "goose";
  const iso = path.join(tmpRoot, "goose");
  const xdgConfig = path.join(iso, "config");
  const xdgData = path.join(iso, "data");
  const xdgState = path.join(iso, "state");
  fs.mkdirSync(xdgConfig, { recursive: true });
  const mcpLog = path.join(runDir, "mcp-requests-goose.jsonl");
  const env = {
    ...envBase,
    XDG_CONFIG_HOME: xdgConfig,
    XDG_DATA_HOME: xdgData,
    XDG_STATE_HOME: xdgState,
    GOOSE_PROVIDER: "openai",
    GOOSE_MODEL: MODEL,
    OPENAI_API_KEY: FAKE_KEY,
    // Goose's OpenAI provider appends /v1/chat/completions itself, so
    // OPENAI_HOST must NOT carry a /v1 suffix (with /v1 it requests
    // /v1/v1/chat/completions and gets 404 — observed 2026-11-07).
    OPENAI_HOST: `http://127.0.0.1:${mockPort}`,
  };
  const runStarted = Date.now();
  const run = await runWithTimeout(
    "goose",
    [
      "run", "--no-session", "--no-profile",
      "--with-extension", `dualchannel-mock:node ${path.join(__dirname, "mcp-stub.mjs")} --log ${mcpLog}`,
      "--provider", "openai", "--model", MODEL,
      "--max-turns", "5", "--text", PROMPT,
    ],
    { cwd: PROJECT_ROOT, env, stdoutFile: path.join(runDir, "goose-run.stdout"), stderrFile: path.join(runDir, "goose-run.stderr") },
    CLIENT_TIMEOUT_MS,
  );
  const runMs = Date.now() - runStarted;
  await sleep(800); // let output streams flush to disk

  const mockSummary = await mockLogSummary(path.join(runDir, `mock-requests-${name}.jsonl`));
  const mcpSummary = await mcpLogSummary(mcpLog);
  const stdoutHasCanary =
    (await fileContains(path.join(runDir, "goose-run.stdout"), CANARY)) ||
    (await fileContains(path.join(runDir, "goose-run.stderr"), CANARY));

  const checks = {
    mockReceivedChatCompletions: mockSummary.chatPosts,
    mockReceivedToolResultPost: mockSummary.toolResultPosts,
    mockRequestsTotal: mockSummary.total,
    mcpReceivedToolsCall: mcpSummary.toolCalls,
    mcpInitialize: mcpSummary.initialize,
    mcpToolsList: mcpSummary.toolsList,
    outputContainsCanary: stdoutHasCanary,
    runTimedOut: run.timedOut,
    runExitCode: run.exitCode,
    runMs,
  };
  const pass =
    mockSummary.chatPosts >= 2 &&
    mockSummary.toolResultPosts >= 1 &&
    mcpSummary.toolCalls >= 1 &&
    stdoutHasCanary &&
    run.exitCode === 0;
  return { client: name, pass, checks, note: "" };
}

async function main() {
  const selected = only ? [only] : ["cline", "goose"];
  const results = [];
  for (const client of selected) {
    const mock = await startMock(client);
    console.log(`[probe] mock LLM on 127.0.0.1:${mock.port} for ${client}`);
    try {
      const r = client === "cline" ? await probeCline(mock.port) : await probeGoose(mock.port);
      results.push(r);
      console.log(`[probe] ${client}: ${r.pass ? "PASS" : "FAIL"} ${JSON.stringify(r.checks)}`);
    } catch (err) {
      results.push({ client, pass: false, checks: {}, note: `probe error: ${err.message}` });
      console.log(`[probe] ${client}: FAIL (probe error: ${err.message})`);
    } finally {
      mock.proc.kill("SIGKILL");
      await sleep(500);
    }
  }
  const summary = {
    runId,
    runDir,
    tmpRoot,
    model: MODEL,
    fakeKey: "<REDACTED>",
    prompt: PROMPT,
    results,
    overall: results.every((r) => r.pass) ? "PASS" : "FAIL",
  };
  fs.writeFileSync(path.join(runDir, "summary.json"), JSON.stringify(summary, null, 2));
  console.log(`\n=== probe:clients ${summary.overall} ===`);
  for (const r of results) console.log(`  ${r.client}: ${r.pass ? "PASS" : "FAIL"}${r.note ? " — " + r.note : ""}`);
  console.log(`  evidence: evidence/s0/probe-runs/${runId}/`);
  process.exit(summary.overall === "PASS" ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
