// T002 S0 runner shared helpers (adapted from the T001 probe, which proved
// the client behaviours these helpers encode).
// - runWithTimeout: spawn with stdout/stderr streamed to files, in-memory
//   tail capped at 256KB, optional run_result watcher (Cline sometimes
//   lingers after emitting run_result because of its hub daemon; the
//   run_result line is the completion signal, not process exit).
// - readJsonl / mockLogSummary / proxyTraceSummary: streaming summaries,
//   never load whole files into memory.
// - Home-directory isolation guard: snapshot the four client home paths
//   (~/.cline, ~/.config/goose, ~/.local/share/goose, ~/.local/state/goose)
//   before a run and delete ONLY files created during the run afterwards
//   (pre-existing files are never touched). Also kills stray Cline hub
//   daemon processes left behind by a run.
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import { execSync } from "node:child_process";

export const MODEL = "dualchannel-deterministic-v1";
export const FAKE_KEY = "DUALCHANNEL_LOCAL_ONLY";
export const PROMPT =
  "Call the MCP tool get_fixture with fixture_id DC-T001, then reply with the exact value field from the tool result.";
export const CANARY = "SYNTHETIC-VALUE-T001";
export const CLIENT_TIMEOUT_MS = 150_000;

// FIX-T013-P1-02: config snapshots written to evidence must never carry
// the fixed dummy key in the clear (redact.ts contract). Same split/join
// redaction as src/adapters/cline/index.ts redactConfigText: the value
// becomes "<REDACTED>", field structure is preserved.
export function redactConfigText(text) {
  return text.split(FAKE_KEY).join("<REDACTED>");
}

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
export const envBase = {
  ...process.env,
  PATH: `${extraPath}${path.delimiter}${process.env.PATH ?? ""}`,
};

export function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

const TAIL_MAX = 256 * 1024;

export function runWithTimeout(cmd, args, opts, timeoutMs) {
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

export async function readJsonl(file, onEvent) {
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

export async function mockLogSummary(file) {
  let chatPosts = 0;
  let toolResultPosts = 0;
  let modelPosts = 0;
  let modelsGets = 0;
  let nonLoopback = 0;
  let rejected = 0;
  const total = await readJsonl(file, (e) => {
    if (e.remote && e.remote !== "127.0.0.1" && e.remote !== "::1" && e.remote !== "::ffff:127.0.0.1") {
      nonLoopback++;
    }
    if (e.method === "GET" && e.path === "/v1/models") modelsGets++;
    if (e.method === "POST" && e.path === "/v1/chat/completions") {
      chatPosts++;
      try {
        const body = JSON.parse(e.body);
        if (body.model === MODEL) modelPosts++;
        const msgs = body.messages ?? [];
        if (msgs.some((m) => m.role === "tool" || JSON.stringify(m).includes(CANARY))) {
          toolResultPosts++;
        }
      } catch {
        // ignore
      }
    }
  });
  return { total, chatPosts, toolResultPosts, modelPosts, modelsGets, nonLoopback, rejected };
}

// Summary of the proxy's mcp-trace.jsonl (side-channel capture).
export async function proxyTraceSummary(file) {
  let toolCalls = 0;
  let initialize = 0;
  let toolsList = 0;
  let responses = 0;
  let requests = 0;
  let parseErrors = 0;
  const total = await readJsonl(file, (e) => {
    if (e.parse_error) parseErrors++;
    if (e.direction === "client-to-server") {
      requests++;
      if (e.method === "tools/call") toolCalls++;
      if (e.method === "initialize") initialize++;
      if (e.method === "tools/list") toolsList++;
    } else if (e.direction === "server-to-client") {
      responses++;
    }
  });
  return { total, requests, responses, toolCalls, initialize, toolsList, parseErrors };
}

export async function fileContains(file, needle) {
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

export async function startMock(client, runDir) {
  const logFile = path.join(runDir, `mock-requests-${client}.jsonl`);
  const mock = spawn("node", [MOCK_PATH, "--port", "0", "--log", logFile], {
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

// --- home-directory isolation guard -------------------------------------
function listFilesRecursive(root) {
  const out = new Set();
  if (!fs.existsSync(root)) return out;
  const stack = [root];
  while (stack.length) {
    const cur = stack.pop();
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

function listDirsRecursive(root) {
  const out = [];
  if (!fs.existsSync(root)) return out;
  const stack = [root];
  while (stack.length) {
    const cur = stack.pop();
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
  // deepest first
  return out.sort((a, b) => b.split(path.sep).length - a.split(path.sep).length);
}

export function snapshotHome() {
  const snap = new Map();
  for (const root of HOME_CLIENT_PATHS) {
    snap.set(root, { existed: fs.existsSync(root), files: listFilesRecursive(root) });
  }
  return snap;
}

// Delete only files created during the run; never touch pre-existing files.
// Removes newly created empty directories (deepest first).
export function cleanupHome(snapshot) {
  const removed = [];
  for (const root of HOME_CLIENT_PATHS) {
    const before = snapshot.get(root);
    const now = listFilesRecursive(root);
    for (const f of now) {
      if (!before.files.has(f)) {
        try {
          fs.unlinkSync(f);
          removed.push(f);
        } catch {
          // best effort; report below via returned list only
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

export function killHubDaemon() {
  try {
    execSync("pkill -f 'cline-hub-daemon' 2>/dev/null || true", { stdio: "ignore" });
  } catch {
    // ignore: no daemon running is fine
  }
}

// Assemble the single committed evidence log for a client run:
// header + raw client stdout + raw client stderr + raw mock log +
// raw proxy trace. Sections are delimited; file contents are verbatim.
export function assembleMinimalLoopLog(logPath, opts) {
  const { client, runId, runDir, summary, stdoutFile, stderrFile, mockLogFile, proxyTraceFile } = opts;
  const parts = [];
  parts.push(`# P018 T002 minimal loop — ${client}`);
  parts.push(`# run_id: ${runId}`);
  parts.push(`# run_dir: ${runDir}`);
  parts.push(`# model: ${MODEL}`);
  parts.push("# fake_key: <REDACTED> (fixed dummy value, not a real credential)");
  parts.push(`# prompt: ${PROMPT}`);
  parts.push(`# summary: ${JSON.stringify(summary)}`);
  parts.push("");
  const appendSection = (title, file) => {
    parts.push(`===== BEGIN ${title} (${file}) =====`);
    parts.push(fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "<MISSING FILE>");
    if (!parts[parts.length - 1].endsWith("\n")) parts.push("");
    parts.push(`===== END ${title} =====`);
    parts.push("");
  };
  appendSection(`${client} stdout (raw)`, stdoutFile);
  appendSection(`${client} stderr (raw)`, stderrFile);
  appendSection(`mock-llm requests (raw JSONL)`, mockLogFile);
  appendSection(`proxy mcp-trace (raw JSONL)`, proxyTraceFile);
  fs.writeFileSync(logPath, parts.join("\n"));
}
