// T002 S0 minimal loop — Cline CLI.
// Starts the local Mock LLM (dist), configures Cline in an ISOLATED config
// dir (never the user's daily config), registers the T002 stdio proxy as
// MCP server "dualchannel-mock" (the proxy spawns the fixture server),
// runs one prompt, and verifies the full round trip:
//   Mock tool_call -> MCP tools/call -> fixture result -> Mock captures
//   the tool result in the next Provider request -> Mock returns fixed
//   final text -> Cline calls submit_and_exit -> run_result.
// Completion is judged by the run_result line (T001 finding 5: the Cline
// process intermittently lingers after run_result because of its hub
// daemon; the watcher kills it then). Exit code 0 iff all checks pass.
// Evidence: evidence/s0/s0-runs/<runId>-cline/ (raw logs + summary.json)
// and the committed evidence/s0/minimal-loop-cline.log.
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
  killHubDaemon,
  mockLogSummary,
  proxyTraceSummary,
  redactConfigText,
  runWithTimeout,
  sleep,
  snapshotHome,
  startMock,
} from "./common.mjs";

const runId = new Date().toISOString().replace(/[:.]/g, "-").replace("T", "_").replace("Z", "");
const runDir = path.join(PROJECT_ROOT, "evidence", "s0", "s0-runs", `${runId}-cline`);
const tmpRoot = path.join(PROJECT_ROOT, "tmp", `s0-${runId}-cline`);
fs.mkdirSync(runDir, { recursive: true });
fs.mkdirSync(tmpRoot, { recursive: true });

const homeSnap = snapshotHome();

async function main() {
  const mock = await startMock("cline", runDir);
  console.log(`[s0:cline] mock LLM on 127.0.0.1:${mock.port}`);
  const iso = path.join(tmpRoot, "cline");
  const cfgDir = path.join(iso, "config");
  const dataDir = path.join(iso, "data");
  fs.mkdirSync(dataDir, { recursive: true });
  const proxyCaptureDir = path.join(runDir, "proxy");
  fs.mkdirSync(proxyCaptureDir, { recursive: true });
  const mcpSettings = path.join(dataDir, "settings", "cline_mcp_settings.json");
  const env = { ...envBase, CLINE_MCP_SETTINGS_PATH: mcpSettings };
  const baseUrl = `http://127.0.0.1:${mock.port}/v1`;
  const steps = {};
  let result;
  try {
    steps.auth = await runWithTimeout(
      "cline",
      ["auth", "--provider", "openai-compatible", "--apikey", FAKE_KEY, "--modelid", MODEL, "--baseurl", baseUrl, "--config", cfgDir, "--data-dir", dataDir],
      { cwd: PROJECT_ROOT, env, stdoutFile: path.join(runDir, "cline-auth.stdout"), stderrFile: path.join(runDir, "cline-auth.stderr") },
      60_000,
    );
    steps.mcpAdd = await runWithTimeout(
      "cline",
      ["mcp", "add", "dualchannel-mock", "--yes", "--", "node", PROXY_PATH, "--capture-dir", proxyCaptureDir, "--run-id", runId],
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
    await sleep(800);

    const providersPath = path.join(dataDir, "settings", "providers.json");
    if (fs.existsSync(providersPath)) fs.writeFileSync(path.join(runDir, "cline-providers.json"), redactConfigText(fs.readFileSync(providersPath, "utf8")));
    if (fs.existsSync(mcpSettings)) fs.copyFileSync(mcpSettings, path.join(runDir, "cline-mcp-settings.json"));

    const mockSummary = await mockLogSummary(path.join(runDir, "mock-requests-cline.jsonl"));
    const proxySummary = await proxyTraceSummary(path.join(proxyCaptureDir, "mcp-trace.jsonl"));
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
      mockModelsGets: mockSummary.modelsGets,
      mockNonLoopbackRequests: mockSummary.nonLoopback,
      mcpReceivedToolsCall: proxySummary.toolCalls,
      mcpInitialize: proxySummary.initialize,
      mcpToolsList: proxySummary.toolsList,
      mcpResponses: proxySummary.responses,
      mcpTraceTotal: proxySummary.total,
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
      mockSummary.nonLoopback === 0 &&
      proxySummary.toolCalls >= 1 &&
      proxySummary.responses >= 1 &&
      stdoutHasCanary &&
      runResultOk &&
      !steps.run.timedOut;
    result = { client: "cline", runId, runDir, pass, checks };
    console.log(`[s0:cline] ${pass ? "PASS" : "FAIL"} ${JSON.stringify(checks)}`);
  } catch (err) {
    result = { client: "cline", runId, runDir, pass: false, checks: {}, note: `runner error: ${err.message}` };
    console.log(`[s0:cline] FAIL (runner error: ${err.message})`);
  } finally {
    mock.proc.kill("SIGKILL");
    await sleep(500);
    killHubDaemon();
    await sleep(500);
    const removed = cleanupHome(homeSnap);
    console.log(`[s0:cline] home cleanup: removed ${removed.length} file(s) created during run`);
    for (const f of removed) console.log(`[s0:cline]   removed: ${f}`);
  }
  fs.writeFileSync(path.join(runDir, "summary.json"), JSON.stringify(result, null, 2));
  assembleMinimalLoopLog(path.join(PROJECT_ROOT, "evidence", "s0", "minimal-loop-cline.log"), {
    client: "cline",
    runId,
    runDir,
    summary: result,
    stdoutFile: path.join(runDir, "cline-run.stdout"),
    stderrFile: path.join(runDir, "cline-run.stderr"),
    mockLogFile: path.join(runDir, "mock-requests-cline.jsonl"),
    proxyTraceFile: path.join(runDir, "proxy", "mcp-trace.jsonl"),
  });
  console.log(`[s0:cline] evidence: evidence/s0/s0-runs/${runId}-cline/ and evidence/s0/minimal-loop-cline.log`);
  process.exit(result.pass ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
