// T001 probe stub: minimal local OpenAI-compatible Mock LLM.
// Binds 127.0.0.1 only. Returns FIXED canned responses, no inference.
//   GET  /v1/models               -> lists dualchannel-deterministic-v1
//   POST /v1/chat/completions     -> deterministic 3-state script, decided
//                                    ONLY from the request body:
//     state A (no tool result yet)       -> tool_calls <client-visible
//                                           get_fixture name>(DC-T001)
//     state B (tool result with the
//              canary present, final text
//              not yet emitted)          -> fixed final text
//     state C (final text already in
//              history, submit_and_exit
//              advertised)               -> tool_calls submit_and_exit
//                                           (the client's terminal tool)
// Every request (method, path, headers with Authorization redacted, raw body)
// is appended as one JSON line to --log.
// Usage: node mock-llm.mjs --port <n|0> --log <file>
//   With --port 0 an ephemeral loopback port is chosen and printed as
//   "MOCK_LLM_PORT=<port>" on stdout.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const MODEL = "dualchannel-deterministic-v1";
const CANARY = "SYNTHETIC-VALUE-T001";
const DONE_MARK = "DUALCHANNEL-T001-DONE";

const args = process.argv.slice(2);
const portArg = Number(args[args.indexOf("--port") + 1] ?? "0");
const logFile = args[args.indexOf("--log") + 1];
if (!logFile) {
  console.error("mock-llm: --log <file> is required");
  process.exit(2);
}
fs.mkdirSync(path.dirname(logFile), { recursive: true });

function logEvent(ev) {
  fs.appendFileSync(logFile, JSON.stringify(ev) + "\n");
}

function redactHeaders(headers) {
  const out = {};
  for (const [k, v] of Object.entries(headers)) {
    out[k] = k.toLowerCase() === "authorization" ? "<REDACTED>" : v;
  }
  return out;
}

function parseBody(rawBody) {
  try {
    return JSON.parse(rawBody);
  } catch {
    return {};
  }
}

function messageText(m) {
  if (typeof m.content === "string") return m.content;
  if (Array.isArray(m.content)) {
    return m.content.map((p) => (typeof p.text === "string" ? p.text : "")).join("");
  }
  return "";
}

// Clients namespace MCP tools in the Provider tools list (Cline exposes
// "<server>__<tool>", e.g. "dualchannel-mock__get_fixture"). A real model
// calls the tool by its client-visible name, so the scripted mock does the
// same: pick the advertised tool whose name is get_fixture or ends with
// __get_fixture. The MCP wire name stays bare "get_fixture" (see mcp-stub).
function pickToolName(parsed) {
  for (const t of parsed.tools ?? []) {
    const n = t?.function?.name ?? t?.name;
    if (n === "get_fixture" || (typeof n === "string" && n.endsWith("__get_fixture"))) return n;
  }
  return "get_fixture";
}

function advertised(parsed, name) {
  return (parsed.tools ?? []).some((t) => (t?.function?.name ?? t?.name) === name);
}

// Decide the canned response purely from the incoming request body.
function decide(parsed) {
  const msgs = parsed.messages ?? [];
  const hasToolResult = msgs.some(
    (m) => m.role === "tool" && messageText(m).includes(CANARY),
  );
  const finalAlreadyEmitted = msgs.some(
    (m) => m.role === "assistant" && messageText(m).includes(DONE_MARK),
  );
  if (finalAlreadyEmitted && advertised(parsed, "submit_and_exit")) {
    return {
      kind: "tool",
      id: "chatcmpl-dc-t001-submit",
      toolId: "call_dc_t001_submit",
      toolName: "submit_and_exit",
      toolArgs: {
        summary: `Tool get_fixture returned value ${CANARY}. Task complete.`,
        verified: true,
      },
      finishReason: "tool_calls",
    };
  }
  if (hasToolResult) {
    return { kind: "text", id: "chatcmpl-dc-t001-final", text: `The tool returned value ${CANARY}. ${DONE_MARK}.`, finishReason: "stop" };
  }
  return {
    kind: "tool",
    id: "chatcmpl-dc-t001-first",
    toolId: "call_dc_t001",
    toolName: pickToolName(parsed),
    toolArgs: { fixture_id: "DC-T001" },
    finishReason: "tool_calls",
  };
}

function toResponse(decision) {
  if (decision.kind === "text") {
    return {
      id: decision.id,
      object: "chat.completion",
      created: 0,
      model: MODEL,
      choices: [
        { index: 0, message: { role: "assistant", content: decision.text }, finish_reason: decision.finishReason },
      ],
      usage: { prompt_tokens: 10, completion_tokens: 10, total_tokens: 20 },
    };
  }
  return {
    id: decision.id,
    object: "chat.completion",
    created: 0,
    model: MODEL,
    choices: [
      {
        index: 0,
        message: {
          role: "assistant",
          content: null,
          tool_calls: [
            { id: decision.toolId, type: "function", function: { name: decision.toolName, arguments: JSON.stringify(decision.toolArgs) } },
          ],
        },
        finish_reason: decision.finishReason,
      },
    ],
    usage: { prompt_tokens: 10, completion_tokens: 10, total_tokens: 20 },
  };
}

function toSse(decision) {
  const base = {
    id: decision.id,
    object: "chat.completion.chunk",
    created: 0,
    model: MODEL,
    choices: [{ index: 0, delta: { role: "assistant", content: null }, finish_reason: null }],
  };
  const chunks = [structuredClone(base)];
  const second = structuredClone(base);
  if (decision.kind === "tool") {
    second.choices[0].delta.tool_calls = [
      { index: 0, id: decision.toolId, type: "function", function: { name: decision.toolName, arguments: JSON.stringify(decision.toolArgs) } },
    ];
  } else {
    second.choices[0].delta.content = decision.text;
  }
  chunks.push(second);
  const third = structuredClone(base);
  third.choices[0].delta = {};
  third.choices[0].finish_reason = decision.finishReason;
  chunks.push(third);
  return chunks.map((c) => `data: ${JSON.stringify(c)}\n\n`).join("") + "data: [DONE]\n\n";
}

const server = http.createServer((req, res) => {
  const chunks = [];
  req.on("data", (c) => chunks.push(c));
  req.on("end", () => {
    const rawBody = Buffer.concat(chunks).toString("utf8");
    logEvent({
      ts: new Date().toISOString(),
      method: req.method,
      path: req.url,
      headers: redactHeaders(req.headers),
      body: rawBody,
    });
    if (req.method === "GET" && req.url === "/v1/models") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(
        JSON.stringify({
          object: "list",
          data: [{ id: MODEL, object: "model", created: 0, owned_by: "dualchannel" }],
        }),
      );
      return;
    }
    if (req.method === "POST" && req.url === "/v1/chat/completions") {
      const parsed = parseBody(rawBody);
      const decision = decide(parsed);
      if (parsed.stream) {
        res.writeHead(200, {
          "content-type": "text/event-stream",
          "cache-control": "no-cache",
          connection: "keep-alive",
        });
        res.end(toSse(decision));
      } else {
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify(toResponse(decision)));
      }
      return;
    }
    res.writeHead(404, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: { message: "not found", type: "not_found" } }));
  });
});

server.listen(portArg, "127.0.0.1", () => {
  console.log(`MOCK_LLM_PORT=${server.address().port}`);
});
