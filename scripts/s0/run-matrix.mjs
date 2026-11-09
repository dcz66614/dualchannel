// T003 S0 matrix runner — 32 fixtures x 2 clients = 64 combinations.
// Reuses the T002 run-cline / run-goose pattern verbatim (isolated config,
// local Mock LLM, stdio proxy -> fixture server, run_result watcher for
// Cline, XDG isolation for Goose) with one change: the prompt names the
// fixture under test, so the Mock issues a tool_call for that fixture_id
// and the fixture server returns that fixture's canned response.
// Per combination the runner writes a capture envelope to
//   evidence/s0/captures/<client>-<fixtureId>/
//     envelope.json            (dualchannel.capture.v1)
//     mcp-request.json         (raw JSON-RPC tools/call request)
//     mcp-response.json        (raw JSON-RPC result or error response)
//     provider-request.json    (raw body of the first Provider request
//                               that carries a tool message; if none, the
//                               last chat completion, flagged as such)
//     mock-requests-<client>.jsonl, proxy/mcp-trace.jsonl,
//     <client>-run.stdout/.stderr, summary.json
// A combination counts as LINKABLE when the proxy saw a tools/call
// request AND a response for it, and the Mock saw >= 1 chat completion.
// For EXPECTED_CLIENT_HANDLED fixtures the "response" may be a JSON-RPC
// error and there may be no tool-result Provider request; that is still
// linkable (the envelope records containsToolResult=false) and the Oracle
// classifies it from the fixture disposition, never by guessing.
// Exit code 0 iff every requested combination is linkable.
// Usage:
//   node scripts/s0/run-matrix.mjs [--only DC-001,DC-019] [--clients cline]
//   npm run test:s0:matrix
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import {
  CLIENT_TIMEOUT_MS,
  FAKE_KEY,
  MODEL,
  PROJECT_ROOT,
  PROXY_PATH,
  cleanupHome,
  envBase,
  fileContains,
  killHubDaemon,
  redactConfigText,
  runWithTimeout,
  sleep,
  snapshotHome,
  startMock,
} from "./common.mjs";

const MATRIX_TIMEOUT_MS = 90_000;
const CLINE_VERSION = "3.0.74";
const GOOSE_VERSION = "1.57.0";
const CAPTURES_ROOT = path.join(PROJECT_ROOT, "evidence", "s0", "captures");

const args = process.argv.slice(2);
function argValue(name) {
  const i = args.indexOf(name);
  return i >= 0 && i + 1 < args.length ? args[i + 1] : undefined;
}
const onlyList = argValue("--only")
  ? argValue("--only").split(",").map((s) => s.trim()).filter(Boolean)
  : null;
const clientsList = argValue("--clients")
  ? argValue("--clients").split(",").map((s) => s.trim()).filter(Boolean)
  : ["cline", "goose"];

const ALL_FIXTURES = Array.from({ length: 32 }, (_, i) => `DC-${String(i + 1).padStart(3, "0")}`);
const fixtures = onlyList ?? ALL_FIXTURES;
const clients = clientsList;

function sha256Hex(s) {
  return crypto.createHash("sha256").update(s, "utf8").digest("hex");
}

function promptFor(fixtureId) {
  return `Call the MCP tool get_fixture with fixture_id ${fixtureId}, then reply with the exact value field from the tool result.`;
}

function readJsonlSync(file) {
  if (!fs.existsSync(file)) return [];
  const out = [];
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    if (!line.trim()) continue;
    try {
      out.push(JSON.parse(line));
    } catch {
      out.push(null);
    }
  }
  return out;
}

// Build the capture envelope from the raw mock log + proxy trace.
function buildEnvelope({ runId, client, clientVersion, fixtureId, captureDir, mockLogFile, proxyTraceFile, mockPort, clientOutcome }) {
  const mockEvents = readJsonlSync(mockLogFile);
  const chatPosts = [];
  for (const e of mockEvents) {
    if (e && e.method === "POST" && e.path === "/v1/chat/completions") chatPosts.push(e);
  }
  let postToolIndex = -1;
  for (let i = 0; i < chatPosts.length; i++) {
    try {
      const body = JSON.parse(chatPosts[i].body);
      if ((body.messages ?? []).some((m) => m.role === "tool")) {
        postToolIndex = i;
        break;
      }
    } catch {
      // unparseable body: ignore for tool-message detection
    }
  }
  let providerTrace = null;
  if (chatPosts.length > 0) {
    const chosen = postToolIndex >= 0 ? chatPosts[postToolIndex] : chatPosts[chatPosts.length - 1];
    const rawBody = chosen.body ?? "";
    fs.writeFileSync(path.join(captureDir, "provider-request.json"), rawBody + "\n");
    providerTrace = {
      endpoint: "127.0.0.1",
      port: mockPort,
      path: "/v1/chat/completions",
      requestIndex: postToolIndex >= 0 ? postToolIndex + 1 : null,
      lastRequestIndex: chatPosts.length,
      containsToolResult: postToolIndex >= 0,
      rawBodySha256: sha256Hex(rawBody),
      bodyFile: "provider-request.json",
    };
  }

  const traceEvents = readJsonlSync(proxyTraceFile);
  let toolCallReq = null;
  let initializeVersion = null;
  for (const e of traceEvents) {
    if (!e) continue;
    if (e.direction === "client-to-server" && e.method === "initialize") {
      try {
        const raw = JSON.parse(e.raw);
        if (raw?.params?.protocolVersion) initializeVersion = raw.params.protocolVersion;
      } catch {
        // ignore
      }
    }
    if (e.direction === "client-to-server" && e.method === "tools/call" && !toolCallReq) {
      toolCallReq = e;
    }
  }
  let mcpTrace = null;
  if (toolCallReq) {
    fs.writeFileSync(
      path.join(captureDir, "mcp-request.json"),
      toolCallReq.raw + "\n",
    );
    const resp = traceEvents.find(
      (e) =>
        e &&
        e.direction === "server-to-client" &&
        e.request_id !== undefined &&
        String(e.request_id) === String(toolCallReq.request_id),
    );
    if (resp) {
      fs.writeFileSync(path.join(captureDir, "mcp-response.json"), resp.raw + "\n");
    }
    mcpTrace = {
      requestId: toolCallReq.request_id !== undefined ? String(toolCallReq.request_id) : null,
      method: "tools/call",
      toolName: toolCallReq.tool_name ?? "get_fixture",
      fixtureId: toolCallReq.fixture_id ?? fixtureId,
      rawResponseSha256: resp ? sha256Hex(resp.raw) : null,
      rawResponseFile: resp ? "mcp-response.json" : null,
      rawRequestFile: "mcp-request.json",
      responseSeen: Boolean(resp),
    };
  }

  const envelope = {
    schemaVersion: "dualchannel.capture.v1",
    runId,
    fixtureId,
    client: { id: client, version: clientVersion },
    protocolVersion: initializeVersion ?? "client-negotiated",
    mcpTrace,
    providerTrace,
    redaction: {
      authorization: "<REDACTED>",
      note: "Authorization headers are redacted in the mock log; the only key used is the fixed dummy key (value redacted); no real keys, accounts or user paths are recorded.",
    },
    analysisFile: "analysis.json",
    clientOutcome,
  };
  fs.writeFileSync(path.join(captureDir, "envelope.json"), JSON.stringify(envelope, null, 2) + "\n");
  return { envelope, linkable: Boolean(mcpTrace?.responseSeen) && chatPosts.length >= 1 };
}

async function runClineCombo(fixtureId, runId, captureDir, tmpRoot) {
  const mock = await startMock("cline", captureDir);
  const homeSnap = snapshotHome();
  const iso = path.join(tmpRoot, "cline");
  const cfgDir = path.join(iso, "config");
  const dataDir = path.join(iso, "data");
  fs.mkdirSync(dataDir, { recursive: true });
  const proxyCaptureDir = path.join(captureDir, "proxy");
  fs.mkdirSync(proxyCaptureDir, { recursive: true });
  const mcpSettings = path.join(dataDir, "settings", "cline_mcp_settings.json");
  const env = { ...envBase, CLINE_MCP_SETTINGS_PATH: mcpSettings };
  const baseUrl = `http://127.0.0.1:${mock.port}/v1`;
  const outcome = { mockPort: mock.port };
  try {
    const auth = await runWithTimeout(
      "cline",
      ["auth", "--provider", "openai-compatible", "--apikey", FAKE_KEY, "--modelid", MODEL, "--baseurl", baseUrl, "--config", cfgDir, "--data-dir", dataDir],
      { cwd: PROJECT_ROOT, env, stdoutFile: path.join(captureDir, "cline-auth.stdout"), stderrFile: path.join(captureDir, "cline-auth.stderr") },
      60_000,
    );
    const mcpAdd = await runWithTimeout(
      "cline",
      ["mcp", "add", "dualchannel-mock", "--yes", "--", "node", PROXY_PATH, "--capture-dir", proxyCaptureDir, "--run-id", runId],
      { cwd: PROJECT_ROOT, env, stdoutFile: path.join(captureDir, "cline-mcp-add.stdout"), stderrFile: path.join(captureDir, "cline-mcp-add.stderr") },
      60_000,
    );
    const runStarted = Date.now();
    const run = await runWithTimeout(
      "cline",
      ["--config", cfgDir, "--data-dir", dataDir, "--yolo", "--json", promptFor(fixtureId)],
      { cwd: PROJECT_ROOT, env, onRunResult: true, stdoutFile: path.join(captureDir, "cline-run.stdout"), stderrFile: path.join(captureDir, "cline-run.stderr") },
      MATRIX_TIMEOUT_MS,
    );
    outcome.runMs = Date.now() - runStarted;
    await sleep(800);
    const providersPath = path.join(dataDir, "settings", "providers.json");
    if (fs.existsSync(providersPath)) fs.writeFileSync(path.join(captureDir, "cline-providers.json"), redactConfigText(fs.readFileSync(providersPath, "utf8")));
    if (fs.existsSync(mcpSettings)) fs.copyFileSync(mcpSettings, path.join(captureDir, "cline-mcp-settings.json"));
    const hasRunResult = await fileContains(path.join(captureDir, "cline-run.stdout"), '"type":"run_result"');
    const hasErrorResult = await fileContains(path.join(captureDir, "cline-run.stdout"), '"finishReason":"error"');
    Object.assign(outcome, {
      authExit0: auth.exitCode === 0,
      mcpAddExit0: mcpAdd.exitCode === 0,
      runExitCode: run.exitCode,
      runTimedOut: run.timedOut,
      runKilledAfterResult: run.killedAfterResult,
      runResultSeen: hasRunResult,
      runResultNotError: hasRunResult && !hasErrorResult,
    });
    return { mock, homeSnap, outcome };
  } catch (err) {
    outcome.runnerError = err.message;
    return { mock, homeSnap, outcome };
  }
}

async function runGooseCombo(fixtureId, runId, captureDir, tmpRoot) {
  const mock = await startMock("goose", captureDir);
  const homeSnap = snapshotHome();
  const iso = path.join(tmpRoot, "goose");
  const xdgConfig = path.join(iso, "config");
  const xdgData = path.join(iso, "data");
  const xdgState = path.join(iso, "state");
  fs.mkdirSync(xdgConfig, { recursive: true });
  const proxyCaptureDir = path.join(captureDir, "proxy");
  fs.mkdirSync(proxyCaptureDir, { recursive: true });
  const env = {
    ...envBase,
    XDG_CONFIG_HOME: xdgConfig,
    XDG_DATA_HOME: xdgData,
    XDG_STATE_HOME: xdgState,
    GOOSE_PROVIDER: "openai",
    GOOSE_MODEL: MODEL,
    OPENAI_API_KEY: FAKE_KEY,
    OPENAI_HOST: `http://127.0.0.1:${mock.port}`,
  };
  const outcome = { mockPort: mock.port };
  try {
    const runStarted = Date.now();
    const run = await runWithTimeout(
      "goose",
      [
        "run", "--no-session", "--no-profile",
        "--with-extension", `dualchannel-mock:node ${PROXY_PATH} --capture-dir ${proxyCaptureDir} --run-id ${runId}`,
        "--provider", "openai", "--model", MODEL,
        "--max-turns", "5", "--text", promptFor(fixtureId),
      ],
      { cwd: PROJECT_ROOT, env, stdoutFile: path.join(captureDir, "goose-run.stdout"), stderrFile: path.join(captureDir, "goose-run.stderr") },
      MATRIX_TIMEOUT_MS,
    );
    outcome.runMs = Date.now() - runStarted;
    await sleep(800);
    fs.writeFileSync(
      path.join(captureDir, "goose-env.json"),
      JSON.stringify(
        { GOOSE_PROVIDER: "openai", GOOSE_MODEL: MODEL, OPENAI_HOST: env.OPENAI_HOST, OPENAI_API_KEY: "<REDACTED>" },
        null,
        2,
      ),
    );
    Object.assign(outcome, {
      runExitCode: run.exitCode,
      runTimedOut: run.timedOut,
      runKilledAfterResult: run.killedAfterResult,
    });
    return { mock, homeSnap, outcome };
  } catch (err) {
    outcome.runnerError = err.message;
    return { mock, homeSnap, outcome };
  }
}

async function main() {
  fs.mkdirSync(CAPTURES_ROOT, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-").replace("T", "_").replace("Z", "");
  const results = [];
  let comboNo = 0;
  const total = fixtures.length * clients.length;
  for (const fixtureId of fixtures) {
    for (const client of clients) {
      comboNo++;
      const runId = `T003-${client}-${fixtureId}-${stamp}`;
      const captureDir = path.join(CAPTURES_ROOT, `${client}-${fixtureId}`);
      const tmpRoot = path.join(PROJECT_ROOT, "tmp", `matrix-${stamp}-${client}-${fixtureId}`);
      // Capture dirs are stable per combination (not stamp-suffixed), so
      // a re-run MUST start from an empty dir: the Mock LLM log and the
      // proxy trace are append-only, and stale lines from an earlier run
      // would otherwise be counted as part of this run's evidence.
      fs.rmSync(captureDir, { recursive: true, force: true });
      fs.mkdirSync(captureDir, { recursive: true });
      fs.mkdirSync(tmpRoot, { recursive: true });
      console.log(`[matrix ${comboNo}/${total}] ${client} ${fixtureId} ...`);
      const t0 = Date.now();
      let mock = null;
      let homeSnap = null;
      let outcome = {};
      try {
        const res =
          client === "cline"
            ? await runClineCombo(fixtureId, runId, captureDir, tmpRoot)
            : await runGooseCombo(fixtureId, runId, captureDir, tmpRoot);
        mock = res.mock;
        homeSnap = res.homeSnap;
        outcome = res.outcome;
      } catch (err) {
        outcome = { runnerError: err.message };
      } finally {
        try {
          mock?.proc.kill("SIGKILL");
        } catch {
          // ignore
        }
        await sleep(500);
        if (client === "cline") killHubDaemon();
        await sleep(500);
        if (homeSnap) {
          const removed = cleanupHome(homeSnap);
          if (removed.length) console.log(`  [matrix] home cleanup removed ${removed.length} file(s)`);
        }
      }
      const clientVersion = client === "cline" ? CLINE_VERSION : GOOSE_VERSION;
      const { envelope, linkable } = buildEnvelope({
        runId,
        client,
        clientVersion,
        fixtureId,
        captureDir,
        mockLogFile: path.join(captureDir, `mock-requests-${client}.jsonl`),
        proxyTraceFile: path.join(captureDir, "proxy", "mcp-trace.jsonl"),
        mockPort: outcome.mockPort ?? null,
        clientOutcome: outcome,
      });
      const combo = {
        client,
        fixtureId,
        runId,
        captureDir: path.relative(PROJECT_ROOT, captureDir),
        linkable,
        wallMs: Date.now() - t0,
        mcpResponseSeen: Boolean(envelope.mcpTrace?.responseSeen),
        providerContainsToolResult: Boolean(envelope.providerTrace?.containsToolResult),
        providerChatCompletions: envelope.providerTrace?.lastRequestIndex ?? 0,
        clientOutcome: outcome,
      };
      results.push(combo);
      fs.writeFileSync(path.join(captureDir, "summary.json"), JSON.stringify(combo, null, 2) + "\n");
      console.log(
        `  [matrix] ${client} ${fixtureId}: ${linkable ? "LINKABLE" : "NOT-LINKABLE"} ` +
          `mcpResp=${combo.mcpResponseSeen} toolResultPost=${combo.providerContainsToolResult} ` +
          `chatPosts=${combo.providerChatCompletions} exit=${outcome.runExitCode ?? "?"} ` +
          `timeout=${outcome.runTimedOut ?? "?"} ${combo.wallMs}ms`,
      );
    }
  }
  const linked = results.filter((r) => r.linkable).length;
  const summary = {
    stamp,
    total: results.length,
    linkable: linked,
    pass: linked === results.length,
    results,
  };
  fs.writeFileSync(
    path.join(PROJECT_ROOT, "evidence", "s0", "matrix-summary.json"),
    JSON.stringify(summary, null, 2) + "\n",
  );
  console.log(`\n[matrix] ${linked}/${results.length} combinations linkable`);
  console.log(`[matrix] summary: evidence/s0/matrix-summary.json`);
  process.exit(summary.pass ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
