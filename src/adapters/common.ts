// T009 — shared helpers for the production Cline / Goose automation
// adapters (DualChannel).
//
// This module is the production-grade successor of the S0 runner helpers
// in scripts/s0/common.mjs: same proven behaviours (isolated config,
// run_result watcher for Cline, home-directory isolation guard, loopback
// Mock LLM starter, mock/proxy log summaries), now typed, imported by
// the adapters in src/adapters/cline/ and src/adapters/goose/, and
// usable by the 64-combination runner without copying S0 scripts.
//
// Hard constraints (PROJECT_BOOK §0.3, §9.3):
//   - Clients are started ONLY via their absolute binary paths; the
//     user's daily configuration is never read or written. A snapshot
//     of the four client home paths is taken before each run and only
//     files created during the run are removed afterwards.
//   - The only API key ever used is the fixed dummy key (value redacted
//     in all evidence, logs and reports); it appears literally only in
//     source code as the detection constant (redact.ts contract).
//   - All traffic is loopback: the Mock LLM binds 127.0.0.1 and the
//     proxy spawns only the local synthetic fixture server.
//   - Client sources are never modified.
import { spawn, execSync, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";

export const MODEL = "dualchannel-deterministic-v1";
export const FAKE_KEY = "DUALCHANNEL_LOCAL_ONLY";
export const CLINE_VERSION = "3.0.74";
export const GOOSE_VERSION = "1.57.0";

/** Absolute client binary paths (neither is on the default PATH). */
export const CLINE_BIN = path.join(os.homedir(), ".npm-global", "bin", "cline");
export const GOOSE_BIN = path.join(os.homedir(), ".local", "bin", "goose");

export const CLIENT_TIMEOUT_MS = 150_000;
export const COMBO_TIMEOUT_MS = 90_000;
export const SETUP_TIMEOUT_MS = 60_000;

export const PROJECT_ROOT = path.resolve(import.meta.dirname, "..", "..");
export const DIST_ROOT = path.join(PROJECT_ROOT, "dist");
export const PROXY_PATH = path.join(DIST_ROOT, "proxy", "stdio-proxy.js");
export const MOCK_PATH = path.join(DIST_ROOT, "mock-llm", "server.js");

const HOME = os.homedir();
export const HOME_CLIENT_PATHS = [
  path.join(HOME, ".cline"),
  path.join(HOME, ".config", "goose"),
  path.join(HOME, ".local", "share", "goose"),
  path.join(HOME, ".local", "state", "goose"),
];

export const extraPath = [path.join(HOME, ".npm-global", "bin"), path.join(HOME, ".local", "bin")]
  .filter(Boolean)
  .join(path.delimiter);

/** Base environment for client subprocesses (client bin dirs on PATH). */
export const envBase: NodeJS.ProcessEnv = {
  ...process.env,
  PATH: `${extraPath}${path.delimiter}${process.env.PATH ?? ""}`,
};

export function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

export function promptFor(fixtureId: string): string {
  return `Call the MCP tool get_fixture with fixture_id ${fixtureId}, then reply with the exact value field from the tool result.`;
}

export interface RunResult {
  exitCode: number | null;
  timedOut: boolean;
  killedAfterResult: boolean;
  stdout: string;
  stderr: string;
}

export interface RunOptions {
  cwd?: string;
  env?: NodeJS.ProcessEnv;
  stdoutFile?: string;
  stderrFile?: string;
  /** When true, kill the process as soon as "run_result" appears in the stdout file (Cline lingers after run_result because of its hub daemon). */
  onRunResult?: boolean;
}

const TAIL_MAX = 256 * 1024;

/**
 * Spawn a process with stdout/stderr streamed to files, an in-memory
 * tail capped at 256KB, a hard timeout, and an optional run_result
 * watcher. Resolves (never rejects) with the outcome.
 */
export function runWithTimeout(
  cmd: string,
  args: string[],
  opts: RunOptions,
  timeoutMs: number,
): Promise<RunResult> {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, {
      cwd: opts.cwd,
      env: opts.env,
      stdio: ["ignore", "pipe", "pipe"],
    });
    const outStream = opts.stdoutFile ? fs.createWriteStream(opts.stdoutFile) : null;
    const errStream = opts.stderrFile ? fs.createWriteStream(opts.stderrFile) : null;
    let stdoutTail = "";
    let stderrTail = "";
    const append = (current: string, chunk: Buffer): string => {
      const next = current + chunk.toString();
      return next.length > TAIL_MAX ? next.slice(-TAIL_MAX) : next;
    };
    child.stdout.on("data", (d: Buffer) => {
      outStream?.write(d);
      stdoutTail = append(stdoutTail, d);
    });
    child.stderr.on("data", (d: Buffer) => {
      errStream?.write(d);
      stderrTail = append(stderrTail, d);
    });
    let done = false;
    const finish = (exitCode: number | null, timedOut: boolean, killedAfterResult: boolean) => {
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

export async function readJsonl(
  file: string,
  onEvent?: (e: unknown) => void,
): Promise<number> {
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

export interface MockSummary {
  total: number;
  chatPosts: number;
  toolResultPosts: number;
  modelPosts: number;
  modelsGets: number;
  nonLoopback: number;
}

export async function mockLogSummary(file: string): Promise<MockSummary> {
  let chatPosts = 0;
  let toolResultPosts = 0;
  let modelPosts = 0;
  let modelsGets = 0;
  let nonLoopback = 0;
  const total = await readJsonl(file, (e) => {
    const ev = e as Record<string, unknown>;
    if (ev.remote && ev.remote !== "127.0.0.1" && ev.remote !== "::1" && ev.remote !== "::ffff:127.0.0.1") {
      nonLoopback++;
    }
    if (ev.method === "GET" && ev.path === "/v1/models") modelsGets++;
    if (ev.method === "POST" && ev.path === "/v1/chat/completions") {
      chatPosts++;
      try {
        const body = JSON.parse(String(ev.body)) as Record<string, unknown>;
        if (body.model === MODEL) modelPosts++;
        const msgs = (body.messages ?? []) as Array<Record<string, unknown>>;
        if (msgs.some((m) => m.role === "tool")) toolResultPosts++;
      } catch {
        // ignore
      }
    }
  });
  return { total, chatPosts, toolResultPosts, modelPosts, modelsGets, nonLoopback };
}

export interface ProxySummary {
  total: number;
  requests: number;
  responses: number;
  toolCalls: number;
  initialize: number;
  toolsList: number;
  parseErrors: number;
}

export async function proxyTraceSummary(file: string): Promise<ProxySummary> {
  let toolCalls = 0;
  let initialize = 0;
  let toolsList = 0;
  let responses = 0;
  let requests = 0;
  let parseErrors = 0;
  const total = await readJsonl(file, (e) => {
    const ev = e as Record<string, unknown>;
    if (ev.parse_error) parseErrors++;
    if (ev.direction === "client-to-server") {
      requests++;
      if (ev.method === "tools/call") toolCalls++;
      if (ev.method === "initialize") initialize++;
      if (ev.method === "tools/list") toolsList++;
    } else if (ev.direction === "server-to-client") {
      responses++;
    }
  });
  return { total, requests, responses, toolCalls, initialize, toolsList, parseErrors };
}

export async function fileContains(file: string, needle: string): Promise<boolean> {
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

export interface MockHandle {
  proc: ChildProcess;
  port: number;
  logFile: string;
}

/** Start the local Mock LLM (dist) on an ephemeral loopback port. */
export async function startMock(client: string, runDir: string): Promise<MockHandle> {
  const logFile = path.join(runDir, `mock-requests-${client}.jsonl`);
  const mock = spawn("node", [MOCK_PATH, "--port", "0", "--log", logFile], {
    cwd: PROJECT_ROOT,
    stdio: ["ignore", "pipe", "pipe"],
  });
  let out = "";
  const port = await new Promise<number>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("mock LLM did not print a port in 10s")), 10_000);
    mock.stdout.on("data", (d: Buffer) => {
      out += d.toString();
      const m = out.match(/MOCK_LLM_PORT=(\d+)/);
      if (m) {
        clearTimeout(timer);
        resolve(Number(m[1]));
      }
    });
    mock.stderr.on("data", (d: Buffer) => (out += d.toString()));
    mock.on("close", () => {
      clearTimeout(timer);
      reject(new Error(`mock LLM exited early. output: ${out}`));
    });
  });
  return { proc: mock, port, logFile };
}

// --- home-directory isolation guard -------------------------------------
function listFilesRecursive(root: string): Set<string> {
  const out = new Set<string>();
  if (!fs.existsSync(root)) return out;
  const stack = [root];
  while (stack.length) {
    const cur = stack.pop()!;
    let entries;
    try {
      entries = fs.readdirSync(cur, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const e of entries) {
      const p = path.join(cur, e.name);
      if (e.isDirectory()) stack.push(p);
      else out.add(p);
    }
  }
  return out;
}

function listDirsRecursive(root: string): string[] {
  const out: string[] = [];
  if (!fs.existsSync(root)) return out;
  const stack = [root];
  while (stack.length) {
    const cur = stack.pop()!;
    out.push(cur);
    let entries;
    try {
      entries = fs.readdirSync(cur, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const e of entries) {
      if (e.isDirectory()) stack.push(path.join(cur, e.name));
    }
  }
  return out.sort((a, b) => b.split(path.sep).length - a.split(path.sep).length);
}

export type HomeSnapshot = Map<string, { existed: boolean; files: Set<string> }>;

export function snapshotHome(): HomeSnapshot {
  const snap: HomeSnapshot = new Map();
  for (const root of HOME_CLIENT_PATHS) {
    snap.set(root, { existed: fs.existsSync(root), files: listFilesRecursive(root) });
  }
  return snap;
}

/** Delete only files created during the run; never touch pre-existing files. */
export function cleanupHome(snapshot: HomeSnapshot): string[] {
  const removed: string[] = [];
  for (const root of HOME_CLIENT_PATHS) {
    const before = snapshot.get(root)!;
    const now = listFilesRecursive(root);
    for (const f of now) {
      if (!before.files.has(f)) {
        try {
          fs.unlinkSync(f);
          removed.push(f);
        } catch {
          // best effort
        }
      }
    }
    for (const d of listDirsRecursive(root)) {
      if (d === root) continue;
      try {
        if (fs.readdirSync(d).length === 0) fs.rmdirSync(d);
      } catch {
        // not empty or already gone
      }
    }
    if (!before.existed && fs.existsSync(root)) {
      try {
        if (fs.readdirSync(root).length === 0) fs.rmdirSync(root);
      } catch {
        // ignore
      }
    }
  }
  return removed;
}

export function killHubDaemon(): void {
  try {
    execSync("pkill -f 'cline-hub-daemon' 2>/dev/null || true", { stdio: "ignore" });
  } catch {
    // ignore: no daemon running is fine
  }
}

/** Run a client binary with --version and return its trimmed version string. */
export async function clientVersion(bin: string): Promise<string> {
  const res = await runWithTimeout(bin, ["--version"], {}, 30_000);
  const text = (res.stdout + res.stderr).trim();
  const m = text.match(/(\d+\.\d+\.\d+)/);
  if (!m) throw new Error(`${bin} --version gave no version: ${JSON.stringify(text)}`);
  return m[1];
}
