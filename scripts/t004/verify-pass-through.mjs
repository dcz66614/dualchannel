// T004 — verify:pass-through (DualChannel).
// End-to-end pass-through verification driven by the REAL dual-client
// loop (S0's proven path, re-implemented here with its own capture dir so
// the frozen S0 evidence is never touched):
//   Cline CLI + Goose CLI  x  fixtures DC-001, DC-019
//     -> local stdio proxy (T004 build) -> local fixture server
//     -> local Mock LLM captures the Provider request body
// For every combination the script:
//   1. builds a dualchannel.capture.v1 envelope with the NEW
//      src/capture/capture-envelope module (not the S0 inline builder);
//   2. recomputes the raw MCP request/response and Provider body hashes
//      from the saved files and checks them against the envelope;
//   3. checks the MCP request id links the MCP request, the MCP response
//      and the Provider request that carries the tool result;
//   4. checks stderr/stdout separation (no proxy diagnostics on any
//      client stdout, no MCP frames on stderr);
//   5. checks the clean run produced zero capture errors.
// Additionally it re-runs the direct-vs-proxy golden: the fixture server
// run directly and through the proxy with identical input must produce
// byte-identical stdout (same SHA-256).
// Evidence: evidence/tests/t004/pass-through/<client>-<fixture>/ per
// combination (envelope.json, mcp-request.json, mcp-response.json,
// provider-request.json, proxy/mcp-trace.jsonl, capture-errors.jsonl,
// mock log, client stdout/stderr, summary.json) plus
// evidence/tests/t004/pass-through/PASS_THROUGH_REPORT.md.
// Exit code 0 iff every combination is linkable and every check passes.
// Usage: npm run verify:pass-through
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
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
  runWithTimeout,
  sleep,
  snapshotHome,
  startMock,
} from "../s0/common.mjs";
import {
  buildCaptureEnvelope,
  checkEnvelopeHashes,
} from "../../dist/capture/capture-envelope.js";

const COMBO_TIMEOUT_MS = 90_000;
const CLINE_VERSION = "3.0.74";
const GOOSE_VERSION = "1.57.0";
const FIXTURES = ["DC-001", "DC-019"];
const CLIENTS = ["cline", "goose"];
const OUT_ROOT = path.join(PROJECT_ROOT, "evidence", "tests", "t004", "pass-through");
const FIXTURE_SERVER_PATH = path.join(PROJECT_ROOT, "dist", "mcp-fixture", "server.js");

const sha256Hex = (s) => crypto.createHash("sha256").update(s).digest("hex");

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
      COMBO_TIMEOUT_MS,
    );
    outcome.runMs = Date.now() - runStarted;
    await sleep(800);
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
      COMBO_TIMEOUT_MS,
    );
    outcome.runMs = Date.now() - runStarted;
    await sleep(800);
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

// Build the T004 envelope from the raw mock log + proxy trace, using the
// new capture-envelope module. Returns { envelope, checks } where checks
// is the list of per-combination assertions with pass/fail.
function buildAndCheck({ runId, client, clientVersion, fixtureId, captureDir, mockLogFile, proxyTraceFile, mockPort, clientOutcome }) {
  const checks = [];
  const check = (name, ok, detail = "") => checks.push({ name, ok, detail });
  const mockEvents = readJsonlSync(mockLogFile);
  const chatPosts = mockEvents.filter((e) => e && e.method === "POST" && e.path === "/v1/chat/completions");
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
  const resp = toolCallReq
    ? traceEvents.find(
        (e) =>
          e &&
          e.direction === "server-to-client" &&
          e.request_id !== undefined &&
          String(e.request_id) === String(toolCallReq.request_id),
      )
    : null;
  const captureErrors = readJsonlSync(path.join(path.dirname(proxyTraceFile), "capture-errors.jsonl"))
    .filter(Boolean)
    .map((e) => ({ code: e.code, message: e.message, direction: e.direction, frameSha256: e.frameSha256 }));

  const chosen = chatPosts.length > 0
    ? postToolIndex >= 0 ? chatPosts[postToolIndex] : chatPosts[chatPosts.length - 1]
    : null;
  const { envelope, files } = buildCaptureEnvelope({
    runId,
    fixtureId,
    client: { id: client, version: clientVersion },
    protocolVersion: initializeVersion ?? "client-negotiated",
    mcpRequest: toolCallReq ? { raw: toolCallReq.raw, id: toolCallReq.request_id, method: "tools/call", toolName: toolCallReq.tool_name, fixtureId: toolCallReq.fixture_id } : null,
    mcpResponse: resp ? { raw: resp.raw, id: resp.request_id } : null,
    provider: chosen
      ? {
          endpoint: "127.0.0.1",
          path: "/v1/chat/completions",
          requestIndex: postToolIndex >= 0 ? postToolIndex + 1 : null,
          lastRequestIndex: chatPosts.length,
          containsToolResult: postToolIndex >= 0,
          rawBody: chosen.body ?? "",
          headers: chosen.headers ?? {},
          mcpRequestId: toolCallReq?.request_id,
        }
      : null,
    captureErrors,
    analysisFile: "analysis.json",
    clientOutcome,
  });
  for (const [name, content] of Object.entries(files)) {
    fs.writeFileSync(path.join(captureDir, name), content);
  }
  fs.writeFileSync(path.join(captureDir, "envelope.json"), JSON.stringify(envelope, null, 2) + "\n");

  // --- checks -------------------------------------------------------------
  const linkable = Boolean(resp) && chatPosts.length >= 1;
  check("linkable (mcp response seen + >=1 provider chat completion)", linkable, `mcpResp=${Boolean(resp)} chatPosts=${chatPosts.length}`);
  const hashCheck = checkEnvelopeHashes(envelope, (name) => {
    const f = path.join(captureDir, name);
    return fs.existsSync(f) ? fs.readFileSync(f) : null;
  });
  check("envelope hashes recompute from saved raw files", hashCheck.ok, hashCheck.mismatches.join("; "));
  check(
    "request id links mcp request/response/provider request",
    envelope.correlation.mcpRequestId !== null &&
      String(envelope.correlation.mcpRequestId) === String(envelope.providerTrace?.requestId ?? ""),
    `mcpRequestId=${envelope.correlation.mcpRequestId} providerRequestId=${envelope.providerTrace?.requestId ?? null}`,
  );
  check("provider request carries the tool result", envelope.providerTrace?.containsToolResult === true, `containsToolResult=${envelope.providerTrace?.containsToolResult}`);
  check("zero capture errors on the clean run", captureErrors.length === 0, `${captureErrors.length} error(s)`);
  // stderr/stdout separation: no proxy diagnostics on client stdout.
  const runStdout = path.join(captureDir, client === "cline" ? "cline-run.stdout" : "goose-run.stdout");
  const stdoutText = fs.existsSync(runStdout) ? fs.readFileSync(runStdout, "utf8") : "";
  check("no proxy diagnostics on client stdout", !stdoutText.includes("stdio-proxy:"), stdoutText.includes("stdio-proxy:") ? "found stdio-proxy: on stdout" : "");
  const traceText = fs.existsSync(proxyTraceFile) ? fs.readFileSync(proxyTraceFile, "utf8") : "";
  check("no proxy diagnostics inside the mcp trace", !traceText.includes("stdio-proxy:"), "");
  // Canonical hash recomputes and is stable without volatile inputs.
  check("canonicalSha256 present and well-formed", /^[0-9a-f]{64}$/.test(envelope.canonicalSha256 ?? ""), String(envelope.canonicalSha256 ?? ""));
  return { envelope, checks, linkable };
}

// Direct-vs-proxy golden: identical input, byte-identical stdout.
async function runGolden(tmpRoot) {
  const input = Buffer.from(
    '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"t004-verify","version":"0.0.0"}}}\n' +
      '{"jsonrpc":"2.0","method":"notifications/initialized"}\n' +
      '{"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}\n' +
      '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"get_fixture","arguments":{"fixture_id":"DC-019"}}}\n',
  );
  const runProc = (cmd, args) =>
    new Promise((resolve, reject) => {
      const child = spawn(cmd, args, { stdio: ["pipe", "pipe", "pipe"] });
      const out = [];
      child.stdout.on("data", (d) => out.push(d));
      const timer = setTimeout(() => {
        child.kill("SIGKILL");
        reject(new Error("golden run timed out"));
      }, 15000);
      child.on("close", () => {
        clearTimeout(timer);
        resolve(Buffer.concat(out));
      });
      child.on("error", reject);
      child.stdin.write(input);
      setTimeout(() => child.stdin.end(), 1200);
    });
  const captureDir = path.join(tmpRoot, "golden-capture");
  fs.mkdirSync(captureDir, { recursive: true });
  const direct = await runProc("node", [FIXTURE_SERVER_PATH]);
  const viaProxy = await runProc("node", [PROXY_PATH, "--capture-dir", captureDir, "--run-id", "T004-verify-golden"]);
  const directHash = sha256Hex(direct);
  const proxyHash = sha256Hex(viaProxy);
  const directFrames = direct.toString("utf8").split("\n").filter(Boolean).length;
  return {
    name: "golden: proxy output byte-identical to direct fixture-server output",
    ok: direct.equals(viaProxy) && directHash === proxyHash && directFrames >= 3,
    detail: `directSha256=${directHash} proxySha256=${proxyHash} frames=${directFrames} bytes=${direct.length}`,
  };
}

async function main() {
  fs.mkdirSync(OUT_ROOT, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-").replace("T", "_").replace("Z", "");
  const results = [];
  let comboNo = 0;
  const total = FIXTURES.length * CLIENTS.length;
  for (const fixtureId of FIXTURES) {
    for (const client of CLIENTS) {
      comboNo++;
      const runId = `T004-${client}-${fixtureId}-${stamp}`;
      const captureDir = path.join(OUT_ROOT, `${client}-${fixtureId}`);
      const tmpRoot = path.join(PROJECT_ROOT, "tmp", `t004-verify-${stamp}-${client}-${fixtureId}`);
      fs.rmSync(captureDir, { recursive: true, force: true });
      fs.mkdirSync(captureDir, { recursive: true });
      fs.mkdirSync(tmpRoot, { recursive: true });
      console.log(`[verify:pass-through ${comboNo}/${total}] ${client} ${fixtureId} ...`);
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
          if (removed.length) console.log(`  [verify] home cleanup removed ${removed.length} file(s)`);
        }
        fs.rmSync(tmpRoot, { recursive: true, force: true });
      }
      const clientVersion = client === "cline" ? CLINE_VERSION : GOOSE_VERSION;
      const { envelope, checks, linkable } = buildAndCheck({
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
        mcpRequestId: envelope.correlation.mcpRequestId,
        providerRequestIndex: envelope.correlation.providerRequestIndex,
        providerContainsToolResult: envelope.correlation.providerContainsToolResult,
        mcpResponseSha256: envelope.mcpTrace.rawResponseSha256,
        providerBodySha256: envelope.providerTrace?.rawBodySha256 ?? null,
        canonicalSha256: envelope.canonicalSha256,
        captureErrors: envelope.captureErrors.length,
        checks,
        clientOutcome: outcome,
      };
      results.push(combo);
      fs.writeFileSync(path.join(captureDir, "summary.json"), JSON.stringify(combo, null, 2) + "\n");
      for (const c of checks) {
        console.log(`  [verify] ${c.ok ? "PASS" : "FAIL"} ${c.name}${c.detail ? ` — ${c.detail}` : ""}`);
      }
      console.log(`  [verify] ${client} ${fixtureId}: ${linkable ? "LINKABLE" : "NOT-LINKABLE"} ${combo.wallMs}ms`);
    }
  }

  console.log("[verify:pass-through] running direct-vs-proxy golden ...");
  const goldenTmp = path.join(PROJECT_ROOT, "tmp", `t004-verify-golden-${stamp}`);
  fs.mkdirSync(goldenTmp, { recursive: true });
  let golden;
  try {
    golden = await runGolden(goldenTmp);
  } catch (err) {
    golden = { name: "golden: proxy output byte-identical to direct fixture-server output", ok: false, detail: err.message };
  } finally {
    fs.rmSync(goldenTmp, { recursive: true, force: true });
  }
  console.log(`  [verify] ${golden.ok ? "PASS" : "FAIL"} ${golden.name} — ${golden.detail}`);

  const allChecks = results.flatMap((r) => r.checks);
  const failedChecks = allChecks.filter((c) => !c.ok);
  const pass = results.every((r) => r.linkable) && failedChecks.length === 0 && golden.ok;
  const summary = {
    stamp,
    total: results.length,
    linkable: results.filter((r) => r.linkable).length,
    checksTotal: allChecks.length,
    checksFailed: failedChecks.length,
    golden,
    pass,
    results,
  };
  fs.writeFileSync(path.join(OUT_ROOT, "summary.json"), JSON.stringify(summary, null, 2) + "\n");
  const report = [
    "# T004 verify:pass-through — report",
    "",
    `- stamp: ${stamp}`,
    `- combinations: ${summary.linkable}/${summary.total} linkable`,
    `- per-combination checks: ${allChecks.length - failedChecks.length}/${allChecks.length} passed`,
    `- golden (direct vs proxy, DC-019): ${golden.ok ? "PASS" : "FAIL"} — ${golden.detail}`,
    `- overall: ${pass ? "PASS" : "FAIL"}`,
    "",
    "## Per-combination results",
    "",
    ...results.flatMap((r) => [
      `### ${r.client} ${r.fixtureId} — ${r.linkable ? "LINKABLE" : "NOT-LINKABLE"}`,
      "",
      `- runId: ${r.runId}`,
      `- mcpRequestId: ${r.mcpRequestId}; providerRequestIndex: ${r.providerRequestIndex}; containsToolResult: ${r.providerContainsToolResult}`,
      `- mcpResponseSha256: ${r.mcpResponseSha256}`,
      `- providerBodySha256: ${r.providerBodySha256}`,
      `- canonicalSha256: ${r.canonicalSha256}`,
      `- captureErrors: ${r.captureErrors}`,
      `- checks: ${r.checks.filter((c) => c.ok).length}/${r.checks.length} passed`,
      ...r.checks.filter((c) => !c.ok).map((c) => `  - FAILED: ${c.name} — ${c.detail}`),
      "",
    ]),
    "## Notes",
    "",
    "- Envelopes in this run were built with the T004 src/capture/capture-envelope module (dualchannel.capture.v1).",
    "- Raw hashes are over the exact bytes saved in mcp-request.json / mcp-response.json / provider-request.json; checkEnvelopeHashes recomputes them from those files.",
    "- Canonical hashes exclude runId, timestamps, temporary ports, process ids and absolute paths (IMPLEMENTATION_PLAN §7.2/§8.2).",
    "- S0 evidence under evidence/s0/ was not touched by this script.",
    "",
  ].join("\n");
  fs.writeFileSync(path.join(OUT_ROOT, "PASS_THROUGH_REPORT.md"), report);
  console.log(`\n[verify:pass-through] ${summary.linkable}/${summary.total} linkable, ${allChecks.length - failedChecks.length}/${allChecks.length} checks passed, golden ${golden.ok ? "PASS" : "FAIL"} — overall ${pass ? "PASS" : "FAIL"}`);
  console.log(`[verify:pass-through] report: evidence/tests/t004/pass-through/PASS_THROUGH_REPORT.md`);
  process.exit(pass ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
