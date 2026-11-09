// T009 — Cline CLI automation adapter (DualChannel).
//
// Drives one fixture through the real Cline CLI (absolute path
// ~/.npm-global/bin/cline, version frozen 3.0.74) against the local
// Mock LLM via the T004 stdio proxy:
//
//   1. generate an isolated config directory under a caller-supplied
//      temporary root (never the user's daily config);
//   2. `cline auth --provider openai-compatible` (fixed dummy key
//      DUALCHANNEL_LOCAL_ONLY, baseUrl http://127.0.0.1:<port>/v1);
//   3. `cline mcp add dualchannel-mock` registering the local proxy
//      (which spawns the synthetic fixture server);
//   4. `cline --yolo --json <prompt>` — the fixed prompt names the
//      fixture_id, so the Mock LLM issues a tool_call for it;
//   5. completion is judged by the `run_result` line (T001 finding:
//      the Cline process intermittently lingers after run_result
//      because of its hub daemon; the watcher kills it then).
//
// The adapter never modifies Cline's source, never reads the user's
// daily configuration (home guard in ../common.ts), never calls a real
// Provider, and never uses a real key. After the run the caller may
// delete the temporary config root; a redacted snapshot of the
// generated config (apiKey replaced by <REDACTED>) plus its SHA-256
// is returned so the run stays auditable without the secret.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  CLINE_BIN,
  CLINE_VERSION,
  COMBO_TIMEOUT_MS,
  FAKE_KEY,
  MODEL,
  PROJECT_ROOT,
  PROXY_PATH,
  SETUP_TIMEOUT_MS,
  cleanupHome,
  clientVersion,
  envBase,
  fileContains,
  killHubDaemon,
  mockLogSummary,
  promptFor,
  proxyTraceSummary,
  runWithTimeout,
  sleep,
  snapshotHome,
  startMock,
  type HomeSnapshot,
  type MockHandle,
} from "../common.js";

export const CLINE_CLIENT_ID = "cline" as const;

export interface ClineComboOutcome {
  mockPort: number;
  authExit0: boolean;
  mcpAddExit0: boolean;
  runExitCode: number | null;
  runTimedOut: boolean;
  runKilledAfterResult: boolean;
  runResultSeen: boolean;
  runResultNotError: boolean;
  runMs: number;
  mockChatCompletions: number;
  mockToolResultPosts: number;
  mockNonLoopback: number;
  mcpToolCalls: number;
  mcpResponses: number;
  homeCleanupRemoved: number;
  /** SHA-256 of the redacted generated config snapshot (see configHashInput). */
  configHash: string;
  /** Redacted config snapshot (no secrets): providers.json + mcp settings, as written to the capture dir. */
  configSnapshot: Record<string, string>;
  runnerError?: string;
}

export interface ClineComboResult {
  outcome: ClineComboOutcome;
  /** Raw client stdout/stderr file names inside captureDir. */
  stdoutFile: string;
  stderrFile: string;
  mockLogFile: string;
  proxyCaptureDir: string;
}

function sha256Hex(s: string): string {
  return crypto.createHash("sha256").update(s, "utf8").digest("hex");
}

/** Redact the fixed dummy key wherever it appears in a config dump. */
export function redactConfigText(text: string): string {
  return text.split(FAKE_KEY).join("<REDACTED>");
}

export async function verifyClineVersion(): Promise<string> {
  const v = await clientVersion(CLINE_BIN);
  if (v !== CLINE_VERSION) {
    throw new Error(`Cline version mismatch: frozen ${CLINE_VERSION}, found ${v}`);
  }
  return v;
}

/**
 * Run one fixture through Cline. `tmpRoot` is a fresh temporary
 * directory owned by this run (deleted by the caller afterwards);
 * `captureDir` receives the raw logs the runner needs. The Mock LLM
 * is started and stopped here; the proxy is spawned by Cline itself
 * via `mcp add`.
 */
export async function runClineFixture(opts: {
  fixtureId: string;
  runId: string;
  captureDir: string;
  tmpRoot: string;
}): Promise<ClineComboResult> {
  const { fixtureId, runId, captureDir } = opts;
  const mock: MockHandle = await startMock("cline", captureDir);
  const homeSnap: HomeSnapshot = snapshotHome();
  const iso = path.join(opts.tmpRoot, "cline");
  const cfgDir = path.join(iso, "config");
  const dataDir = path.join(iso, "data");
  fs.mkdirSync(dataDir, { recursive: true });
  const proxyCaptureDir = path.join(captureDir, "proxy");
  fs.mkdirSync(proxyCaptureDir, { recursive: true });
  const mcpSettings = path.join(dataDir, "settings", "cline_mcp_settings.json");
  const env = { ...envBase, CLINE_MCP_SETTINGS_PATH: mcpSettings };
  const baseUrl = `http://127.0.0.1:${mock.port}/v1`;
  const outcome: ClineComboOutcome = {
    mockPort: mock.port,
    authExit0: false,
    mcpAddExit0: false,
    runExitCode: null,
    runTimedOut: false,
    runKilledAfterResult: false,
    runResultSeen: false,
    runResultNotError: false,
    runMs: 0,
    mockChatCompletions: 0,
    mockToolResultPosts: 0,
    mockNonLoopback: 0,
    mcpToolCalls: 0,
    mcpResponses: 0,
    homeCleanupRemoved: 0,
    configHash: "",
    configSnapshot: {},
  };
  try {
    const auth = await runWithTimeout(
      CLINE_BIN,
      ["auth", "--provider", "openai-compatible", "--apikey", FAKE_KEY, "--modelid", MODEL, "--baseurl", baseUrl, "--config", cfgDir, "--data-dir", dataDir],
      { cwd: PROJECT_ROOT, env, stdoutFile: path.join(captureDir, "cline-auth.stdout"), stderrFile: path.join(captureDir, "cline-auth.stderr") },
      SETUP_TIMEOUT_MS,
    );
    outcome.authExit0 = auth.exitCode === 0;
    const mcpAdd = await runWithTimeout(
      CLINE_BIN,
      ["mcp", "add", "dualchannel-mock", "--yes", "--", "node", PROXY_PATH, "--capture-dir", proxyCaptureDir, "--run-id", runId],
      { cwd: PROJECT_ROOT, env, stdoutFile: path.join(captureDir, "cline-mcp-add.stdout"), stderrFile: path.join(captureDir, "cline-mcp-add.stderr") },
      SETUP_TIMEOUT_MS,
    );
    outcome.mcpAddExit0 = mcpAdd.exitCode === 0;
    const runStarted = Date.now();
    const run = await runWithTimeout(
      CLINE_BIN,
      ["--config", cfgDir, "--data-dir", dataDir, "--yolo", "--json", promptFor(fixtureId)],
      { cwd: PROJECT_ROOT, env, onRunResult: true, stdoutFile: path.join(captureDir, "cline-run.stdout"), stderrFile: path.join(captureDir, "cline-run.stderr") },
      COMBO_TIMEOUT_MS,
    );
    outcome.runMs = Date.now() - runStarted;
    outcome.runExitCode = run.exitCode;
    outcome.runTimedOut = run.timedOut;
    outcome.runKilledAfterResult = run.killedAfterResult;
    await sleep(800);

    // Redacted snapshot of the generated isolated config (auditable,
    // secret-free) + its hash. The raw files live only in tmpRoot and
    // are deleted with it by the caller.
    const snapshot: Record<string, string> = {};
    const providersPath = path.join(dataDir, "settings", "providers.json");
    if (fs.existsSync(providersPath)) {
      snapshot["cline-providers.redacted.json"] = redactConfigText(
        fs.readFileSync(providersPath, "utf8"),
      );
    }
    if (fs.existsSync(mcpSettings)) {
      snapshot["cline-mcp-settings.json"] = redactConfigText(
        fs.readFileSync(mcpSettings, "utf8"),
      );
    }
    for (const [name, text] of Object.entries(snapshot)) {
      fs.writeFileSync(path.join(captureDir, name), text);
    }
    outcome.configSnapshot = snapshot;
    outcome.configHash = sha256Hex(
      Object.entries(snapshot)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([name, text]) => `${name}\n${text}`)
        .join("\n"),
    );

    const mockSummary = await mockLogSummary(path.join(captureDir, "mock-requests-cline.jsonl"));
    const proxySummary = await proxyTraceSummary(path.join(proxyCaptureDir, "mcp-trace.jsonl"));
    outcome.mockChatCompletions = mockSummary.chatPosts;
    outcome.mockToolResultPosts = mockSummary.toolResultPosts;
    outcome.mockNonLoopback = mockSummary.nonLoopback;
    outcome.mcpToolCalls = proxySummary.toolCalls;
    outcome.mcpResponses = proxySummary.responses;
    outcome.runResultSeen = await fileContains(path.join(captureDir, "cline-run.stdout"), '"type":"run_result"');
    const hasErrorResult = await fileContains(path.join(captureDir, "cline-run.stdout"), '"finishReason":"error"');
    outcome.runResultNotError = outcome.runResultSeen && !hasErrorResult;
  } catch (err) {
    outcome.runnerError = err instanceof Error ? err.message : String(err);
  } finally {
    try {
      mock.proc.kill("SIGKILL");
    } catch {
      // ignore
    }
    await sleep(500);
    killHubDaemon();
    await sleep(500);
    outcome.homeCleanupRemoved = cleanupHome(homeSnap).length;
  }
  return {
    outcome,
    stdoutFile: "cline-run.stdout",
    stderrFile: "cline-run.stderr",
    mockLogFile: "mock-requests-cline.jsonl",
    proxyCaptureDir: "proxy",
  };
}
