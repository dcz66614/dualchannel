// T010 — local loopback API + static Dashboard server.
//
// Node built-in http only. Binds 127.0.0.1 only. Serves:
//   GET  /api/health, /api/clients, /api/fixtures
//   POST /api/runs            (client + fixtureId only; no URLs, no keys)
//   GET  /api/runs, /api/runs/:id, DELETE /api/runs/:id
//   GET  /api/runs/:id/trace, /api/runs/:id/analysis
//   GET  /api/reports/:id.json, /api/reports/:id.md
//   GET  /  (static Vite build in dist/ui, offline, no remote resources)
//
// The API never accepts a remote MCP URL, Provider URL or API key,
// never reads user files, and never makes an outbound request.

import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { DataError, DataStore, isClientId, type ClientId } from "./data.js";
import { buildReport, reportToMarkdown, type RunRecord } from "./report.js";
import { RunStore } from "./runs.js";

const MAX_BODY_BYTES = 64 * 1024;

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
};

function sendJson(res: ServerResponse, status: number, value: unknown): void {
  const body = `${JSON.stringify(value, null, 2)}\n`;
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "content-length": Buffer.byteLength(body) });
  res.end(body);
}

function sendText(res: ServerResponse, status: number, body: string, contentType: string, extra: Record<string, string> = {}): void {
  res.writeHead(status, { "content-type": contentType, "content-length": Buffer.byteLength(body), ...extra });
  res.end(body);
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolveBody, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new DataError(413, "request body too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolveBody(Buffer.concat(chunks).toString("utf8")));
    req.on("error", (err) => reject(new DataError(400, `cannot read request body: ${err.message}`)));
  });
}

interface ProviderMessageSummary {
  index: number;
  role: string;
  kind: string;
  excerpt: string;
  toolCalls: number;
}

function summariseProviderBody(body: unknown): {
  model: unknown;
  messageCount: number;
  messages: ProviderMessageSummary[];
  toolCallCount: number;
} {
  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    return { model: null, messageCount: 0, messages: [], toolCallCount: 0 };
  }
  const obj = body as Record<string, unknown>;
  const messages = Array.isArray(obj.messages) ? obj.messages : [];
  let toolCallCount = 0;
  const summaries: ProviderMessageSummary[] = messages.map((m, index) => {
    if (m === null || typeof m !== "object") return { index, role: "?", kind: "unknown", excerpt: "", toolCalls: 0 };
    const msg = m as Record<string, unknown>;
    const role = typeof msg.role === "string" ? msg.role : "?";
    const toolCalls = Array.isArray(msg.tool_calls) ? msg.tool_calls.length : 0;
    toolCallCount += toolCalls;
    const content = msg.content;
    let kind = "empty";
    let text = "";
    if (typeof content === "string") {
      kind = "text";
      text = content;
    } else if (Array.isArray(content)) {
      kind = content.map((p) => (p !== null && typeof p === "object" ? (p as Record<string, unknown>).type ?? "part" : "part")).join("+") || "parts";
      text = content
        .map((p) => {
          if (p === null || typeof p !== "object") return "";
          const part = p as Record<string, unknown>;
          if (typeof part.text === "string") return part.text;
          if (typeof part.content === "string") return part.content;
          return JSON.stringify(part);
        })
        .join(" ");
    }
    const excerpt = text.length > 300 ? `${text.slice(0, 300)}…` : text;
    return { index, role, kind, excerpt, toolCalls };
  });
  return { model: obj.model ?? null, messageCount: messages.length, messages: summaries, toolCallCount };
}

export interface ApiServerOptions {
  rootDir: string;
  port: number;
  host?: string;
}

export function createApiServer(opts: ApiServerOptions): Server {
  const store = new DataStore(opts.rootDir);
  const runs = new RunStore(opts.rootDir, store);
  const uiDir = resolve(opts.rootDir, "dist", "ui");
  const host = opts.host ?? "127.0.0.1";

  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? "/", `http://${host}:${opts.port}`);
      const path = decodeURIComponent(url.pathname);
      const method = (req.method ?? "GET").toUpperCase();

      // ---- API: health ----
      if (method === "GET" && path === "/api/health") {
        sendJson(res, 200, {
          status: "ok",
          service: "dualchannel-api",
          loopbackOnly: true,
          host,
          port: opts.port,
          version: "t010",
          notes: "Local evidence only; no external requests; no real model/MCP.",
        });
        return;
      }

      // ---- API: clients matrix ----
      if (method === "GET" && path === "/api/clients") {
        sendJson(res, 200, store.clientsMatrix());
        return;
      }

      // ---- API: fixtures ----
      if (method === "GET" && path === "/api/fixtures") {
        sendJson(res, 200, { fixtures: store.listFixtures(), total: store.listFixtureIds().length });
        return;
      }

      // ---- API: create run ----
      if (method === "POST" && path === "/api/runs") {
        const raw = await readBody(req);
        let body: unknown;
        try {
          body = JSON.parse(raw);
        } catch {
          throw new DataError(400, "request body must be valid JSON");
        }
        if (body === null || typeof body !== "object" || Array.isArray(body)) {
          throw new DataError(400, "request body must be a JSON object");
        }
        const obj = body as Record<string, unknown>;
        const forbidden = ["url", "providerUrl", "mcpUrl", "endpoint", "apiKey", "key", "token", "baseUrl"];
        for (const k of forbidden) {
          if (k in obj) throw new DataError(400, `field not allowed (remote input forbidden): ${k}`);
        }
        const keys = Object.keys(obj).sort();
        if (keys.join(",") !== "client,fixtureId") {
          throw new DataError(400, `body must contain exactly {client, fixtureId}; got: ${keys.join(",") || "(none)"}`);
        }
        if (!isClientId(obj.client)) throw new DataError(400, `client must be "cline" or "goose"; got: ${String(obj.client)}`);
        if (typeof obj.fixtureId !== "string") throw new DataError(400, "fixtureId must be a string");
        const record = runs.create(obj.client as ClientId, obj.fixtureId);
        sendJson(res, 201, record);
        return;
      }

      // ---- API: list runs ----
      if (method === "GET" && path === "/api/runs") {
        sendJson(res, 200, { runs: runs.list() });
        return;
      }

      // ---- API: run detail / delete / trace / analysis ----
      const runMatch = path.match(/^\/api\/runs\/([^/]+)(?:\/(trace|analysis))?$/);
      if (runMatch) {
        const id = runMatch[1];
        const sub = runMatch[2];
        if (method === "DELETE" && !sub) {
          runs.delete(id);
          sendJson(res, 200, { deleted: id });
          return;
        }
        if (method !== "GET") throw new DataError(405, `method ${method} not allowed for ${path}`);
        const record: RunRecord = runs.get(id);
        if (!sub) {
          sendJson(res, 200, record);
          return;
        }
        const client = record.client as ClientId;
        if (sub === "trace") {
          const envelope = store.getEnvelope(client, record.fixtureId);
          // Sanitised envelope: hashes + correlation only. The stored
          // envelope's clientOutcome carries absolute local paths and
          // config snapshots, which must never be served.
          const mcpTrace = (envelope?.mcpTrace as Record<string, unknown> | undefined) ?? {};
          const providerTrace = (envelope?.providerTrace as Record<string, unknown> | undefined) ?? {};
          const correlation = (envelope?.correlation as Record<string, unknown> | undefined) ?? {};
          const mcpRequest = store.readCaptureJson(client, record.fixtureId, "mcp-request.json");
          const mcpResponse = store.readCaptureJson(client, record.fixtureId, "mcp-response.json");
          const providerBody = store.readCaptureJson(client, record.fixtureId, "provider-request.json");
          const providerSummary = summariseProviderBody(providerBody);
          const providerBodyText = providerBody === null ? null : JSON.stringify(providerBody);
          sendJson(res, 200, {
            run: record,
            fixtureId: record.fixtureId,
            client: record.client,
            envelopeRunId: record.envelopeRunId,
            mcp: {
              request: mcpRequest,
              response: mcpResponse,
              requestId: mcpTrace.requestId ?? null,
              method: mcpTrace.method ?? null,
              toolName: mcpTrace.toolName ?? null,
              rawRequestSha256: mcpTrace.rawRequestSha256 ?? null,
              rawResponseSha256: mcpTrace.rawResponseSha256 ?? null,
              responseSeen: mcpTrace.responseSeen ?? null,
              captureErrorCount: mcpTrace.captureErrorCount ?? null,
            },
            provider: {
              ...providerSummary,
              path: providerTrace.path ?? null,
              requestIndex: providerTrace.requestIndex ?? null,
              containsToolResult: providerTrace.containsToolResult ?? null,
              rawBodySha256: providerTrace.rawBodySha256 ?? null,
              bodyBytes: providerBodyText === null ? 0 : Buffer.byteLength(providerBodyText),
            },
            correlation: {
              mcpRequestId: correlation.mcpRequestId ?? null,
              providerRequestIndex: correlation.providerRequestIndex ?? null,
              providerContainsToolResult: correlation.providerContainsToolResult ?? null,
              linkable: correlation.linkable ?? null,
            },
          });
          return;
        }
        // sub === "analysis"
        const analysis = store.getAnalysis(client, record.fixtureId);
        const fixture = store.getFixture(record.fixtureId);
        sendJson(res, 200, { ...analysis, fixtureSha256: fixture.sha256 });
        return;
      }

      // ---- API: reports ----
      const reportMatch = path.match(/^\/api\/reports\/([^/]+)\.(json|md)$/);
      if (reportMatch && method === "GET") {
        const id = reportMatch[1];
        const format = reportMatch[2];
        const record = runs.get(id);
        const client = record.client as ClientId;
        const fixture = store.getFixture(record.fixtureId);
        const analysis = store.getAnalysis(client, record.fixtureId);
        const matrix = store.clientsMatrix();
        const clientEntry = matrix.clients.find((c) => c.id === client);
        const report = buildReport(store, record, fixture, analysis, clientEntry?.version ?? "unknown");
        if (format === "json") {
          sendText(res, 200, `${JSON.stringify(report, null, 2)}\n`, "application/json; charset=utf-8", {
            "content-disposition": `attachment; filename="${id}.json"`,
          });
        } else {
          sendText(res, 200, reportToMarkdown(report), "text/markdown; charset=utf-8", {
            "content-disposition": `attachment; filename="${id}.md"`,
          });
        }
        return;
      }

      // ---- Static UI (offline build in dist/ui) ----
      if (method === "GET" && !path.startsWith("/api/")) {
        const rel = path === "/" ? "index.html" : path.replace(/^\/+/, "");
        const file = resolve(uiDir, rel);
        if (!file.startsWith(uiDir + sep) && file !== uiDir) throw new DataError(403, "path not allowed");
        if (existsSync(file) && statSync(file).isFile()) {
          const body = readFileSync(file);
          res.writeHead(200, { "content-type": MIME[extname(file)] ?? "application/octet-stream", "content-length": body.length });
          res.end(body);
          return;
        }
        // SPA fallback: unknown non-API path serves the dashboard shell.
        const index = join(uiDir, "index.html");
        if (existsSync(index)) {
          const body = readFileSync(index);
          res.writeHead(200, { "content-type": "text/html; charset=utf-8", "content-length": body.length });
          res.end(body);
          return;
        }
        throw new DataError(404, "dashboard build not found (run npm run build)");
      }

      throw new DataError(404, `not found: ${method} ${path}`);
    } catch (err) {
      if (err instanceof DataError) {
        sendJson(res, err.status, { error: err.message, status: err.status });
      } else {
        sendJson(res, 500, { error: `internal error: ${String((err as Error).message)}`, status: 500 });
      }
    }
  });

  return server;
}

export function repoRootFromDist(): string {
  const here = fileURLToPath(import.meta.url);
  return resolve(here, "..", "..", "..");
}

export function sha256Hex(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}
