// T002 S0 minimal loop — Goose CLI.
// Starts the local Mock LLM (dist), runs Goose with XDG-isolated config
// (never the user's daily config) and the T002 stdio proxy as MCP
// extension "dualchannel-mock" (the proxy spawns the fixture server).
// OPENAI_HOST carries NO /v1 suffix (T001 finding 3: Goose appends
// /v1/chat/completions itself; with the suffix it requests /v1/v1/... 404).
// Goose first sends a title-generation request (tools: []) and GET
// /v1/models; the Mock tolerates both. Exit code 0 iff the round trip
// completes: Mock tool_call -> MCP tools/call -> fixture result -> Mock
// captures the tool result in a later Provider request, Goose exits 0
// and its output contains the canary.
// Evidence: evidence/s0/s0-runs/<runId>-goose/ (raw logs + summary.json)
// and the committed evidence/s0/minimal-loop-goose.log.
import fs from "node:fs";
import path from "node:path";
import {
  CANARY,
  CLIENT_TIMEOUT_MS,
  FAKE_KEY,
  MODEL,
  PROMPT,
  PROJECT_ROOT,
  PROXY_PATH,
  assembleMinimalLoopLog,
  cleanupHome,
  envBase,
  fileContains,
  mockLogSummary,
  proxyTraceSummary,
  runWithTimeout,
  sleep,
  snapshotHome,
  startMock,
} from "./common.mjs";

const runId = new Date().toISOString().replace(/[:.]/g, "-").replace("T", "_").replace("Z", "");
const runDir = path.join(PROJECT_ROOT, "evidence", "s0", "s0-runs", `${runId}-goose`);
const tmpRoot = path.join(PROJECT_ROOT, "tmp", `s0-${runId}-goose`);
fs.mkdirSync(runDir, { recursive: true });
fs.mkdirSync(tmpRoot, { recursive: true });

const homeSnap = snapshotHome();

async function main() {
  const mock = await startMock("goose", runDir);
  console.log(`[s0:goose] mock LLM on 127.0.0.1:${mock.port}`);
  const iso = path.join(tmpRoot, "goose");
  const xdgConfig = path.join(iso, "config");
  const xdgData = path.join(iso, "data");
  const xdgState = path.join(iso, "state");
  fs.mkdirSync(xdgConfig, { recursive: true });
  const proxyCaptureDir = path.join(runDir, "proxy");
  fs.mkdirSync(proxyCaptureDir, { recursive: true });
  const env = {
    ...envBase,
    XDG_CONFIG_HOME: xdgConfig,
    XDG_DATA_HOME: xdgData,
    XDG_STATE_HOME: xdgState,
    GOOSE_PROVIDER: "openai",
    GOOSE_MODEL: MODEL,
    OPENAI_API_KEY: FAKE_KEY,
    // No /v1 suffix: Goose appends /v1/chat/completions itself.
    OPENAI_HOST: `http://127.0.0.1:${mock.port}`,
  };
  let result;
  try {
    const runStarted = Date.now();
    const run = await runWithTimeout(
      "goose",
      [
        "run", "--no-session", "--no-profile",
        "--with-extension", `dualchannel-mock:node ${PROXY_PATH} --capture-dir ${proxyCaptureDir} --run-id ${runId}`,
        "--provider", "openai", "--model", MODEL,
        "--max-turns", "5", "--text", PROMPT,
      ],
      { cwd: PROJECT_ROOT, env, stdoutFile: path.join(runDir, "goose-run.stdout"), stderrFile: path.join(runDir, "goose-run.stderr") },
      CLIENT_TIMEOUT_MS,
    );
    const runMs = Date.now() - runStarted;
    await sleep(800);

    // Record the exact provider endpoint used (loopback, no /v1 suffix).
    fs.writeFileSync(
      path.join(runDir, "goose-env.json"),
      JSON.stringify(
        { GOOSE_PROVIDER: "openai", GOOSE_MODEL: MODEL, OPENAI_HOST: env.OPENAI_HOST, OPENAI_API_KEY: "<REDACTED>" },
        null,
        2,
      ),
    );

    const mockSummary = await mockLogSummary(path.join(runDir, "mock-requests-goose.jsonl"));
    const proxySummary = await proxyTraceSummary(path.join(proxyCaptureDir, "mcp-trace.jsonl"));
    const stdoutHasCanary =
      (await fileContains(path.join(runDir, "goose-run.stdout"), CANARY)) ||
      (await fileContains(path.join(runDir, "goose-run.stderr"), CANARY));

    const checks = {
      mockReceivedChatCompletions: mockSummary.chatPosts,
      mockReceivedToolResultPost: mockSummary.toolResultPosts,
      mockRequestsTotal: mockSummary.total,
      mockModelsGets: mockSummary.modelsGets,
      mockNonLoopbackRequests: mockSummary.nonLoopback,
      mcpReceivedToolsCall: proxySummary.toolCalls,
      mcpInitialize: proxySummary.initialize,
      mcpToolsList: proxySummary.toolsList,
      mcpResponses: proxySummary.responses,
      mcpTraceTotal: proxySummary.total,
      outputContainsCanary: stdoutHasCanary,
      runTimedOut: run.timedOut,
      runExitCode: run.exitCode,
      runMs,
    };
    const pass =
      mockSummary.chatPosts >= 2 &&
      mockSummary.toolResultPosts >= 1 &&
      mockSummary.nonLoopback === 0 &&
      proxySummary.toolCalls >= 1 &&
      proxySummary.responses >= 1 &&
      stdoutHasCanary &&
      run.exitCode === 0 &&
      !run.timedOut;
    result = { client: "goose", runId, runDir, pass, checks };
    console.log(`[s0:goose] ${pass ? "PASS" : "FAIL"} ${JSON.stringify(checks)}`);
  } catch (err) {
    result = { client: "goose", runId, runDir, pass: false, checks: {}, note: `runner error: ${err.message}` };
    console.log(`[s0:goose] FAIL (runner error: ${err.message})`);
  } finally {
    mock.proc.kill("SIGKILL");
    await sleep(500);
    const removed = cleanupHome(homeSnap);
    console.log(`[s0:goose] home cleanup: removed ${removed.length} file(s) created during run`);
    for (const f of removed) console.log(`[s0:goose]   removed: ${f}`);
  }
  fs.writeFileSync(path.join(runDir, "summary.json"), JSON.stringify(result, null, 2));
  assembleMinimalLoopLog(path.join(PROJECT_ROOT, "evidence", "s0", "minimal-loop-goose.log"), {
    client: "goose",
    runId,
    runDir,
    summary: result,
    stdoutFile: path.join(runDir, "goose-run.stdout"),
    stderrFile: path.join(runDir, "goose-run.stderr"),
    mockLogFile: path.join(runDir, "mock-requests-goose.jsonl"),
    proxyTraceFile: path.join(runDir, "proxy", "mcp-trace.jsonl"),
  });
  console.log(`[s0:goose] evidence: evidence/s0/s0-runs/${runId}-goose/ and evidence/s0/minimal-loop-goose.log`);
  process.exit(result.pass ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
