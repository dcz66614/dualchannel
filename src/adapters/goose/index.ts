// T009 — Goose CLI automation adapter (DualChannel).
//
// Drives one fixture through the real Goose CLI (absolute path
// ~/.local/bin/goose, version frozen 1.57.0) against the local Mock
// LLM via the T004 stdio proxy:
//
//   1. generate an isolated XDG config/data/state tree under a
//      caller-supplied temporary root (never the user's daily config);
//   2. provider fully by environment: GOOSE_PROVIDER=openai,
//      GOOSE_MODEL=dualchannel-deterministic-v1,
//      OPENAI_API_KEY=DUALCHANNEL_LOCAL_ONLY (fixed dummy),
//      OPENAI_HOST=http://127.0.0.1:<port> — WITHOUT a /v1 suffix
//      (T001 finding: Goose appends /v1/chat/completions itself;
//      with the suffix it requests /v1/v1/... and 404s);
//   3. `goose run --no-session --no-profile --with-extension
//      "dualchannel-mock:node <proxy> ..."` — the proxy spawns the
//      synthetic fixture server; --max-turns 5 bounds the loop;
//   4. completion is judged by process exit 0 plus the canary/value
//      in the output (Goose exits cleanly, unlike Cline's linger).
//
// Goose's tool-message flattening is NOT corrected here: the T007
// Goose projection contract (plain-text tool messages,
// structuredContent / image data dropped, fixed image placeholder)
// is applied downstream by the classifier, exactly as observed.
// The adapter never modifies Goose's source, never reads the user's
// daily configuration, never calls a real Provider, and never uses a
// real key. The temporary XDG tree is deleted with tmpRoot by the
// caller; a redacted env snapshot plus its SHA-256 is returned.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  COMBO_TIMEOUT_MS,
  FAKE_KEY,
  GOOSE_BIN,
  GOOSE_VERSION,
  MODEL,
  PROJECT_ROOT,
  PROXY_PATH,
  cleanupHome,
  clientVersion,
  envBase,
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

export const GOOSE_CLIENT_ID = "goose" as const;

export interface GooseComboOutcome {
  mockPort: number;
  runExitCode: number | null;
  runTimedOut: boolean;
  runKilledAfterResult: boolean;
  runMs: number;
  mockChatCompletions: number;
  mockToolResultPosts: number;
  mockModelsGets: number;
  mockNonLoopback: number;
  mcpToolCalls: number;
  mcpResponses: number;
  homeCleanupRemoved: number;
  /** SHA-256 of the redacted env snapshot (see configSnapshot). */
  configHash: string;
  /** Redacted env snapshot (no secrets): the exact provider env used. */
  configSnapshot: Record<string, string>;
  runnerError?: string;
}

export interface GooseComboResult {
  outcome: GooseComboOutcome;
  stdoutFile: string;
  stderrFile: string;
  mockLogFile: string;
  proxyCaptureDir: string;
}

function sha256Hex(s: string): string {
  return crypto.createHash("sha256").update(s, "utf8").digest("hex");
}

export async function verifyGooseVersion(): Promise<string> {
  const v = await clientVersion(GOOSE_BIN);
  if (v !== GOOSE_VERSION) {
    throw new Error(`Goose version mismatch: frozen ${GOOSE_VERSION}, found ${v}`);
  }
  return v;
}

/**
 * Run one fixture through Goose. `tmpRoot` is a fresh temporary
 * directory owned by this run (deleted by the caller afterwards);
 * `captureDir` receives the raw logs the runner needs.
 */
export async function runGooseFixture(opts: {
  fixtureId: string;
  runId: string;
  captureDir: string;
  tmpRoot: string;
}): Promise<GooseComboResult> {
  const { fixtureId, runId, captureDir } = opts;
  const mock: MockHandle = await startMock("goose", captureDir);
  const homeSnap: HomeSnapshot = snapshotHome();
  const iso = path.join(opts.tmpRoot, "goose");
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
    // No /v1 suffix: Goose appends /v1/chat/completions itself.
    OPENAI_HOST: `http://127.0.0.1:${mock.port}`,
  };
  const outcome: GooseComboOutcome = {
    mockPort: mock.port,
    runExitCode: null,
    runTimedOut: false,
    runKilledAfterResult: false,
    runMs: 0,
    mockChatCompletions: 0,
    mockToolResultPosts: 0,
    mockModelsGets: 0,
    mockNonLoopback: 0,
    mcpToolCalls: 0,
    mcpResponses: 0,
    homeCleanupRemoved: 0,
    configHash: "",
    configSnapshot: {},
  };
  try {
    const runStarted = Date.now();
    const run = await runWithTimeout(
      GOOSE_BIN,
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
    outcome.runExitCode = run.exitCode;
    outcome.runTimedOut = run.timedOut;
    outcome.runKilledAfterResult = run.killedAfterResult;
    await sleep(800);

    // Redacted env snapshot (auditable, secret-free) + its hash.
    const snapshot: Record<string, string> = {
      "goose-env.redacted.json": JSON.stringify(
        {
          GOOSE_PROVIDER: "openai",
          GOOSE_MODEL: MODEL,
          OPENAI_HOST: env.OPENAI_HOST,
          OPENAI_API_KEY: "<REDACTED>",
          XDG_CONFIG_HOME: "<ISOLATED>",
          XDG_DATA_HOME: "<ISOLATED>",
          XDG_STATE_HOME: "<ISOLATED>",
        },
        null,
        2,
      ) + "\n",
    };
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

    const mockSummary = await mockLogSummary(path.join(captureDir, "mock-requests-goose.jsonl"));
    const proxySummary = await proxyTraceSummary(path.join(proxyCaptureDir, "mcp-trace.jsonl"));
    outcome.mockChatCompletions = mockSummary.chatPosts;
    outcome.mockToolResultPosts = mockSummary.toolResultPosts;
    outcome.mockModelsGets = mockSummary.modelsGets;
    outcome.mockNonLoopback = mockSummary.nonLoopback;
    outcome.mcpToolCalls = proxySummary.toolCalls;
    outcome.mcpResponses = proxySummary.responses;
  } catch (err) {
    outcome.runnerError = err instanceof Error ? err.message : String(err);
  } finally {
    try {
      mock.proc.kill("SIGKILL");
    } catch {
      // ignore
    }
    await sleep(500);
    outcome.homeCleanupRemoved = cleanupHome(homeSnap).length;
  }
  return {
    outcome,
    stdoutFile: "goose-run.stdout",
    stderrFile: "goose-run.stderr",
    mockLogFile: "mock-requests-goose.jsonl",
    proxyCaptureDir: "proxy",
  };
}
