// T002 — Local Mock LLM (DualChannel, S0 minimal loop).
// Node built-in http only, binds 127.0.0.1 only, no inference: fixed canned
// responses decided ONLY from the incoming request body.
//   GET  /v1/models               -> lists dualchannel-deterministic-v1
//   POST /v1/chat/completions     -> deterministic 3-state script:
//     state A (no tool result yet)       -> one tool_call for get_fixture
//                                           (fixture_id taken from the
//                                           user prompt, default DC-T001),
//                                           using the tool name the client
//                                           actually advertised (namespaced
//                                           "<server>__get_fixture" —
//                                           a bare name is rejected by the
//                                           clients with AI_NoSuchToolError)
//     state B (a tool result is present) -> fixed final text
//     state C (final text already in
//              history, submit_and_exit
//              advertised)               -> tool_calls submit_and_exit
//                                           (the client's terminal tool;
//                                           without it Cline loops forever)
//     loop guard: after 3 tool_call issuances with no tool result the
//     mock returns the fixed final text (T003, bounded runs).
//   stream=false -> JSON body; stream=true -> SSE chunks.
// Every request is logged FIRST (raw body saved before parsing) as one JSON
// line to --log, with Authorization redacted. Non-loopback remote addresses
// are rejected with 403 and counted as rejections, never served.
// Fake key (fixed, not a real credential): DUALCHANNEL_LOCAL_ONLY.
// Usage: node dist/mock-llm/server.js --port <n|0> --log <file>
//   With --port 0 an ephemeral loopback port is chosen and printed as
//   "MOCK_LLM_PORT=<port>" on stdout.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

export const MODEL = "dualchannel-deterministic-v1";
export const FAKE_KEY = "DUALCHANNEL_LOCAL_ONLY";
export const CANARY = "SYNTHETIC-VALUE-T001";
const DONE_MARK = "DUALCHANNEL-T001-DONE";
const DONE_MARK_GENERIC = "DUALCHANNEL-DONE";
// T003: the script is parameterised by the fixture_id named in the client's
// user prompt (default DC-T001, the T002 case). The three states are
// unchanged: (A) no tool result yet -> one tool_call for get_fixture with
// that fixture_id; (B) a tool result is present -> fixed final text;
// (C) final text already in history and submit_and_exit advertised ->
// submit_and_exit tool_call. Two minimal generalisations, both required
// to run 32 fixtures through the same script:
//   1. state B triggers on ANY tool-role message, not only on the T001
//      canary (other fixtures carry different values);
//   2. a loop guard: after 3 tool_call issuances with no tool result
//      (e.g. a client retrying a failing MCP call forever) the mock
//      returns the fixed final text instead, so a run stays bounded.
// For fixture_id DC-T001 the responses are byte-identical to T002.
const MAX_TOOL_CALL_ISSUANCES = 3;
let toolCallsIssued = 0;
const MAX_BODY_BYTES = 10 * 1024 * 1024;

const args = process.argv.slice(2);
function argValue(name: string): string | undefined {
  const i = args.indexOf(name);
  return i >= 0 && i + 1 < args.length ? args[i + 1] : undefined;
}
const portArg = Number(argValue("--port") ?? "0");
const logFileArg = argValue("--log");
if (!logFileArg) {
  console.error("mock-llm: --log <file> is required");
  process.exit(2);
}
const logFile: string = logFileArg;
fs.mkdirSync(path.dirname(logFile), { recursive: true });

function logEvent(ev: Record<string, unknown>): void {
  fs.appendFileSync(logFile, JSON.stringify(ev) + "\n");
}

function isLoopback(remoteAddress: string | undefined): boolean {
  return (
    remoteAddress === "127.0.0.1" ||
    remoteAddress === "::1" ||
    remoteAddress === "::ffff:127.0.0.1"
  );
}

function redactHeaders(
  headers: Record<string, string | string[] | undefined>,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(headers)) {
    out[k] = k.toLowerCase() === "authorization" ? "<REDACTED>" : v;
  }
  return out;
}

interface ChatMessage {
  role?: string;
  content?: string | Array<{ text?: string }>;
  [key: string]: unknown;
}

function messageText(m: ChatMessage): string {
  if (typeof m.content === "string") return m.content;
  if (Array.isArray(m.content)) {
    return m.content.map((p) => (typeof p.text === "string" ? p.text : "")).join("");
  }
  return "";
}

interface ParsedBody {
  messages?: ChatMessage[];
  tools?: Array<{ function?: { name?: string }; name?: string }>;
  stream?: boolean;
  model?: string;
  [key: string]: unknown;
}

function parseBody(rawBody: string): ParsedBody {
  try {
    return JSON.parse(rawBody) as ParsedBody;
  } catch {
    return {};
  }
}

function pickToolName(parsed: ParsedBody): string {
  for (const t of parsed.tools ?? []) {
    const n = t?.function?.name ?? t?.name;
    if (n === "get_fixture" || (typeof n === "string" && n.endsWith("__get_fixture"))) {
      return n;
    }
  }
  return "get_fixture";
}

function advertised(parsed: ParsedBody, name: string): boolean {
  return (parsed.tools ?? []).some((t) => (t?.function?.name ?? t?.name) === name);
}

type Decision =
  | { kind: "text"; id: string; text: string; finishReason: string }
  | {
      kind: "tool";
      id: string;
      toolId: string;
      toolName: string;
      toolArgs: Record<string, unknown>;
      finishReason: string;
    };

// Decide the canned response purely from the incoming request body.
// fixtureId is taken from the user prompt ("... fixture_id DC-019 ...");
// the T002 prompt names DC-T001, so T002 behaviour is unchanged.
function extractFixtureId(parsed: ParsedBody): string {
  for (const m of parsed.messages ?? []) {
    if (m.role !== "user") continue;
    const text = messageText(m);
    const found = text.match(/DC-T001|DC-\d{3}/);
    if (found) return found[0];
  }
  return "DC-T001";
}

function decide(parsed: ParsedBody): Decision {
  const msgs = parsed.messages ?? [];
  const fixtureId = extractFixtureId(parsed);
  const isT001 = fixtureId === "DC-T001";
  const idSuffix = isT001 ? "t001" : fixtureId.toLowerCase().replace(/-/g, "_");
  const toolId = isT001 ? "call_dc_t001" : `call_dc_${idSuffix}`;
  // Any tool-role message counts as a tool result (T003: fixtures carry
  // different values; the T001 canary check is kept as an OR for safety).
  const hasToolResult = msgs.some((m) => m.role === "tool");
  const finalAlreadyEmitted = msgs.some(
    (m) =>
      m.role === "assistant" &&
      (messageText(m).includes(DONE_MARK) || messageText(m).includes(DONE_MARK_GENERIC)),
  );
  if (finalAlreadyEmitted && advertised(parsed, "submit_and_exit")) {
    return {
      kind: "tool",
      id: `chatcmpl-dc-${idSuffix}-submit`,
      toolId: `${toolId}_submit`,
      toolName: "submit_and_exit",
      toolArgs: {
        summary: isT001
          ? `Tool get_fixture returned value ${CANARY}. Task complete.`
          : `Tool get_fixture returned a result for ${fixtureId}. Task complete.`,
        verified: true,
      },
      finishReason: "tool_calls",
    };
  }
  if (hasToolResult) {
    return {
      kind: "text",
      id: `chatcmpl-dc-${idSuffix}-final`,
      text: isT001
        ? `The tool returned value ${CANARY}. ${DONE_MARK}.`
        : `Tool result received for ${fixtureId}. ${DONE_MARK_GENERIC}.`,
      finishReason: "stop",
    };
  }
  // Loop guard (T003): a client that keeps re-issuing the tool call
  // without ever producing a tool result (e.g. retrying a failing MCP
  // call) gets the fixed final text after 3 issuances instead of an
  // unbounded stream of tool_calls. All evidence is still captured.
  if (toolCallsIssued >= MAX_TOOL_CALL_ISSUANCES) {
    return {
      kind: "text",
      id: `chatcmpl-dc-${idSuffix}-final`,
      text: isT001
        ? `The tool returned value ${CANARY}. ${DONE_MARK}.`
        : `Tool get_fixture did not return a result after repeated attempts for ${fixtureId}. ${DONE_MARK_GENERIC}.`,
      finishReason: "stop",
    };
  }
  toolCallsIssued++;
  return {
    kind: "tool",
    id: `chatcmpl-dc-${idSuffix}-first`,
    toolId,
    toolName: pickToolName(parsed),
    toolArgs: { fixture_id: fixtureId },
    finishReason: "tool_calls",
  };
}

function toResponse(decision: Decision): Record<string, unknown> {
  if (decision.kind === "text") {
    return {
      id: decision.id,
      object: "chat.completion",
      created: 0,
      model: MODEL,
      choices: [
        {
          index: 0,
          message: { role: "assistant", content: decision.text },
          finish_reason: decision.finishReason,
        },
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
            {
              id: decision.toolId,
              type: "function",
              function: {
                name: decision.toolName,
                arguments: JSON.stringify(decision.toolArgs),
              },
            },
          ],
        },
        finish_reason: decision.finishReason,
      },
    ],
    usage: { prompt_tokens: 10, completion_tokens: 10, total_tokens: 20 },
  };
}

function toSse(decision: Decision): string {
  const base: Record<string, unknown> = {
    id: decision.id,
    object: "chat.completion.chunk",
    created: 0,
    model: MODEL,
    choices: [{ index: 0, delta: { role: "assistant", content: null }, finish_reason: null }],
  };
  const chunks: Record<string, unknown>[] = [structuredClone(base)];
  const second = structuredClone(base) as {
    choices: Array<{ delta: Record<string, unknown> }>;
  };
  if (decision.kind === "tool") {
    second.choices[0].delta.tool_calls = [
      {
        index: 0,
        id: decision.toolId,
        type: "function",
        function: {
          name: decision.toolName,
          arguments: JSON.stringify(decision.toolArgs),
        },
      },
    ];
  } else {
    second.choices[0].delta.content = decision.text;
  }
  chunks.push(second);
  const third = structuredClone(base) as {
    choices: Array<{ delta: Record<string, unknown>; finish_reason: unknown }>;
  };
  third.choices[0].delta = {};
  third.choices[0].finish_reason = decision.finishReason;
  chunks.push(third);
  return chunks.map((c) => `data: ${JSON.stringify(c)}\n\n`).join("") + "data: [DONE]\n\n";
}

const server = http.createServer((req, res) => {
  const remote = req.socket.remoteAddress;
  const chunks: Buffer[] = [];
  let tooLarge = false;
  req.on("data", (c: Buffer) => {
    if (Buffer.concat(chunks).length + c.length > MAX_BODY_BYTES) {
      tooLarge = true;
      return;
    }
    chunks.push(c);
  });
  req.on("end", () => {
    const rawBody = Buffer.concat(chunks).toString("utf8");
    // Raw body is saved BEFORE any parsing, with Authorization redacted.
    logEvent({
      ts: new Date().toISOString(),
      remote,
      method: req.method,
      path: req.url,
      headers: redactHeaders(req.headers as Record<string, string | string[] | undefined>),
      body: rawBody,
    });
    if (tooLarge) {
      res.writeHead(413, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: { message: "body too large", type: "too_large" } }));
      return;
    }
    if (!isLoopback(remote)) {
      res.writeHead(403, { "content-type": "application/json" });
      res.end(
        JSON.stringify({
          error: { message: "loopback only", type: "forbidden" },
        }),
      );
      return;
    }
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
  const addr = server.address();
  console.log(`MOCK_LLM_PORT=${typeof addr === "object" && addr ? addr.port : portArg}`);
});
