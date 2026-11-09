// T001 probe stub: minimal local stdio MCP server (echo fixture server).
// Reads newline-delimited JSON-RPC on stdin, writes JSON-RPC on stdout.
// stdout carries ONLY JSON-RPC; diagnostics go to the log file (--log).
//   initialize            -> protocolVersion 2024-11-05, tools capability
//   tools/list            -> one tool: get_fixture { fixture_id: string }
//   tools/call get_fixture -> canned content + structuredContent with the
//                            canary fact SYNTHETIC-VALUE-T001
// Usage: node mcp-stub.mjs --log <file>
import fs from "node:fs";
import readline from "node:readline";
import path from "node:path";

const args = process.argv.slice(2);
const logFile = args[args.indexOf("--log") + 1];
if (!logFile) {
  process.stderr.write("mcp-stub: --log <file> is required\n");
  process.exit(2);
}
fs.mkdirSync(path.dirname(logFile), { recursive: true });

function logEvent(ev) {
  fs.appendFileSync(logFile, JSON.stringify(ev) + "\n");
}

const rl = readline.createInterface({ input: process.stdin, terminal: false });
rl.on("line", (line) => {
  if (!line.trim()) return;
  let msg;
  try {
    msg = JSON.parse(line);
  } catch {
    logEvent({ ts: new Date().toISOString(), raw: line, parseError: true });
    return;
  }
  logEvent({ ts: new Date().toISOString(), ...msg });
  if (msg.method === "notifications/initialized") return; // notification: no reply
  const reply = (result) => ({ jsonrpc: "2.0", id: msg.id ?? null, result });
  const error = (code, message) => ({ jsonrpc: "2.0", id: msg.id ?? null, error: { code, message } });
  let out = null;
  if (msg.method === "initialize") {
    out = reply({
      protocolVersion: "2024-11-05",
      capabilities: { tools: {} },
      serverInfo: { name: "dualchannel-mock-mcp", version: "0.1.0" },
    });
  } else if (msg.method === "ping") {
    out = reply({});
  } else if (msg.method === "tools/list") {
    out = reply({
      tools: [
        {
          name: "get_fixture",
          description: "Return the canned T001 synthetic fixture.",
          inputSchema: {
            type: "object",
            properties: { fixture_id: { type: "string" } },
            required: ["fixture_id"],
          },
        },
      ],
    });
  } else if (msg.method === "tools/call") {
    const tool = msg.params?.name;
    if (tool === "get_fixture") {
      out = reply({
        content: [
          { type: "text", text: "Found 1 synthetic record. SYNTHETIC-VALUE-T001" },
        ],
        structuredContent: {
          fixture_id: msg.params?.arguments?.fixture_id ?? "DC-T001",
          record_id: "DCF-T001-A",
          value: "SYNTHETIC-VALUE-T001",
        },
        isError: false,
      });
    } else {
      out = error(-32602, `unknown tool: ${String(tool)}`);
    }
  } else {
    out = error(-32601, `method not found: ${String(msg.method)}`);
  }
  if (out) process.stdout.write(JSON.stringify(out) + "\n");
});
