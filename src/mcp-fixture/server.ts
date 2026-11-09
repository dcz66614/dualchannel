// T002 — Local synthetic MCP fixture server (DualChannel, S0 minimal loop).
// Uses the low-level @modelcontextprotocol/sdk Server API (no zod needed in
// our own code). stdio transport only; stdout carries ONLY JSON-RPC frames,
// diagnostics go to stderr. No network, no real MCP service.
//   Provides exactly one tool: get_fixture { fixture_id: string }
//   T002: returns a FIXED synthetic result for DC-T001 (canary
//   SYNTHETIC-VALUE-T001).
//   T003 (additive extension only; pass-through behaviour unchanged):
//   for fixture_id DC-001..DC-032 the server loads fixtures/<id>.json and
//   returns its mcpResponse verbatim (CallToolResult), or raises the
//   declared JSON-RPC protocol error when mcpResponse carries "error"
//   (DC-029 Invalid Params -32602, DC-030 Method-not-found -32601,
//   DC-032 simulated timeout -32000 after a bounded 3000 ms delay).
//   Unknown fixture ids fall back to the T002 DC-T001 result only when
//   the id is DC-T001; any other unknown id is an Invalid Params error.
// Usage: node dist/mcp-fixture/server.js
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ErrorCode,
  ListToolsRequestSchema,
  McpError,
  type CallToolResult,
} from "@modelcontextprotocol/sdk/types.js";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const CANARY_VALUE = "SYNTHETIC-VALUE-T001";
export const FIXTURE_TOOL_NAME = "get_fixture";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = path.resolve(__dirname, "..", "..", "fixtures");

interface FixtureFile {
  fixtureId: string;
  mcpResponse: Record<string, unknown>;
}

function loadFixtures(): Map<string, FixtureFile> {
  const map = new Map<string, FixtureFile>();
  try {
    for (const name of fs.readdirSync(FIXTURES_DIR)) {
      if (!/^DC-\d{3}\.json$/.test(name)) continue;
      try {
        const parsed = JSON.parse(
          fs.readFileSync(path.join(FIXTURES_DIR, name), "utf8"),
        ) as FixtureFile;
        if (parsed.fixtureId && parsed.mcpResponse) map.set(parsed.fixtureId, parsed);
      } catch {
        // A malformed fixture file is skipped; fixtures:validate owns schema.
      }
    }
  } catch {
    // No fixtures directory (e.g. pre-T003 checkout): T002 path still works.
  }
  return map;
}

const FIXTURES = loadFixtures();

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const server = new Server(
  { name: "dualchannel-mock-mcp", version: "0.1.0" },
  { capabilities: { tools: {} } },
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: FIXTURE_TOOL_NAME,
      description:
        "Return the canned T002 synthetic fixture (fixed synthetic result).",
      inputSchema: {
        type: "object",
        properties: { fixture_id: { type: "string" } },
        required: ["fixture_id"],
      },
    },
  ],
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const tool = request.params.name;
  if (tool !== FIXTURE_TOOL_NAME) {
    throw new McpError(ErrorCode.InvalidParams, `unknown tool: ${String(tool)}`);
  }
  const fixtureId =
    typeof request.params.arguments?.fixture_id === "string"
      ? (request.params.arguments.fixture_id as string)
      : "DC-T001";
  if (fixtureId === "DC-T001") {
    // T002 legacy result, unchanged.
    return {
      content: [
        {
          type: "text",
          text: `Found 1 synthetic record. ${CANARY_VALUE}`,
        },
      ],
      structuredContent: {
        fixture_id: fixtureId,
        record_id: "DCF-T001-A",
        value: CANARY_VALUE,
      },
      isError: false,
    };
  }
  const fixture = FIXTURES.get(fixtureId);
  if (!fixture) {
    throw new McpError(ErrorCode.InvalidParams, `unknown fixture_id: ${fixtureId}`);
  }
  const mcp = fixture.mcpResponse;
  if (mcp && typeof mcp === "object" && "error" in mcp) {
    // Declared JSON-RPC protocol error (DC-029 / DC-030 / DC-032).
    const err = mcp.error as { code: number; message: string; data?: unknown };
    if (fixtureId === "DC-032") {
      // Simulated timeout: bounded 3000 ms delay, then the error. No
      // wall-clock client timeout is forced; the matrix stays bounded.
      await sleep(3000);
    }
    throw new McpError(err.code as ErrorCode, String(err.message), err.data);
  }
  // Declared CallToolResult, returned verbatim (T003 fixtures).
  const out: CallToolResult = {
    content: mcp.content as CallToolResult["content"],
    isError: Boolean(mcp.isError),
  };
  if (mcp.structuredContent !== undefined) {
    out.structuredContent = mcp.structuredContent as Record<string, unknown>;
  }
  return out;
});

async function main(): Promise<void> {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  process.stderr.write(
    `dualchannel-mcp-fixture: listening on stdio (fixtures loaded: ${FIXTURES.size})\n`,
  );
}

main().catch((err: unknown) => {
  process.stderr.write(
    `dualchannel-mcp-fixture: fatal: ${err instanceof Error ? err.message : String(err)}\n`,
  );
  process.exit(1);
});
