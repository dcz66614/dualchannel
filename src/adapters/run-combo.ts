// T009 — one client x fixture combination runner (DualChannel).
//
// Ties the frozen pieces together without changing their semantics:
//   * client run      — src/adapters/cline/ or src/adapters/goose/
//   * envelope        — T004 buildCaptureEnvelope (raw bytes hashed
//                       exactly as saved; canonical hash excludes
//                       runId, ports, pids, absolute paths)
//   * correlation     — T005 buildCorrelationKey (fixtureId, runId,
//                       clientId, requestId, toolName)
//   * classification  — T008 classifyCapture (deterministic; the
//                       Oracle cross-check runs separately over the
//                       same capture directory)
//
// Per combination the runner writes into
//   evidence/clients/captures/<client>-<fixtureId>/
//     envelope.json            (dualchannel.capture.v1, T004 builder)
//     mcp-request.json         (raw JSON-RPC tools/call request)
//     mcp-response.json        (raw JSON-RPC result / error response)
//     provider-request.json    (raw body of the first Provider request
//                              carrying a tool message; if none, the
//                              last chat completion, flagged as such)
//     analysis.json            (T008 classification of this capture;
//                               overwritten later by the Oracle's
//                               --verify run — FIX-T013-P1-01: that
//                               run is chained into the matrix flow
//                               itself (scripts/t009/run-matrix.mjs
//                               and run-client.mjs run `python3
//                               oracle/python/oracle.py --verify
//                               fixtures/ evidence/clients/captures/`
//                               after the combinations finish, and
//                               fail the run if the Oracle step
//                               fails), so a bare matrix re-run can
//                               no longer leave classifier copies
//                               behind with no committed script to
//                               repair them)
//     analysis-classifier.json (the SAME T008 classifier output,
//                               written by this runner so the
//                               production classification survives
//                               the Oracle overwrite and is
//                               reproducible by `npm run
//                               test:client-matrix` alone — FIX-T009:
//                               previously this file was a manual
//                               copy of analysis.json taken before
//                               the Oracle run, so no committed
//                               script could regenerate it)
//     summary.json             (combo outcome + pass/fail vs fixture)
//     mock-requests-<client>.jsonl, proxy/mcp-trace.jsonl,
//     <client>-run.stdout/.stderr, redacted config snapshot
//
// A combination MEETS EXPECTATION iff: the MCP side and the Provider
// side correlate (linkable), the client run itself succeeded, and
// EVERY fact's classification agrees with the fixture's
// per-client expectedClassificationByFact (clean-golden false
// positive check — a MISSING that the fixture predicts is a PASS,
// an unexpected PRESERVED would be a FAIL). No classification is
// ever relaxed to make a combination pass.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { buildCaptureEnvelope } from "../capture/capture-envelope.js";
import { buildCorrelationKey } from "../capture/correlation.js";
import { classifyCapture, sourceObject } from "../analysis/classify.js";
import { runClineFixture, type ClineComboOutcome } from "./cline/index.js";
import { runGooseFixture, type GooseComboOutcome } from "./goose/index.js";
import { CLINE_VERSION, GOOSE_VERSION, PROJECT_ROOT } from "./common.js";

export type ClientId = "cline" | "goose";

export const ALL_FIXTURES: readonly string[] = Array.from(
  { length: 32 },
  (_, i) => `DC-${String(i + 1).padStart(3, "0")}`,
);

export const CAPTURES_ROOT = path.join(PROJECT_ROOT, "evidence", "clients", "captures");

export interface ComboResult {
  client: ClientId;
  fixtureId: string;
  runId: string;
  captureDir: string;
  linkable: boolean;
  meetsExpectation: boolean;
  wallMs: number;
  mcpResponseSeen: boolean;
  providerContainsToolResult: boolean;
  providerChatCompletions: number;
  classificationCounts: Record<string, number>;
  predictionAgreement: string;
  configHash: string;
  clientOutcome: ClineComboOutcome | GooseComboOutcome;
  correlationKey: string;
  correlationStatus: string;
  note?: string;
}

function sha256Hex(s: string): string {
  return crypto.createHash("sha256").update(s, "utf8").digest("hex");
}

function readJsonlSync(file: string): Array<Record<string, unknown> | null> {
  if (!fs.existsSync(file)) return [];
  const out: Array<Record<string, unknown> | null> = [];
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    if (!line.trim()) continue;
    try {
      out.push(JSON.parse(line) as Record<string, unknown>);
    } catch {
      out.push(null);
    }
  }
  return out;
}

function loadFixture(fixtureId: string): Record<string, unknown> {
  return JSON.parse(
    fs.readFileSync(path.join(PROJECT_ROOT, "fixtures", `${fixtureId}.json`), "utf8"),
  ) as Record<string, unknown>;
}

/**
 * Run one client x fixture combination end to end and write its full
 * evidence directory. The temporary isolated-config root is deleted
 * afterwards (the redacted config snapshot + hash stay in the
 * capture dir). Never throws for a failed combination: the failure is
 * recorded in the returned ComboResult and summary.json.
 */
export async function runCombo(opts: {
  client: ClientId;
  fixtureId: string;
  runId: string;
  captureDir: string;
  tmpRoot: string;
}): Promise<ComboResult> {
  const { client, fixtureId, runId, captureDir, tmpRoot } = opts;
  const t0 = Date.now();
  fs.mkdirSync(captureDir, { recursive: true });
  fs.mkdirSync(tmpRoot, { recursive: true });
  const clientVersion = client === "cline" ? CLINE_VERSION : GOOSE_VERSION;

  let clientOutcome: ClineComboOutcome | GooseComboOutcome;
  let mockLogFile: string;
  let proxyCaptureDir: string;
  try {
    const res =
      client === "cline"
        ? await runClineFixture({ fixtureId, runId, captureDir, tmpRoot })
        : await runGooseFixture({ fixtureId, runId, captureDir, tmpRoot });
    clientOutcome = res.outcome;
    mockLogFile = path.join(captureDir, res.mockLogFile);
    proxyCaptureDir = path.join(captureDir, res.proxyCaptureDir);
  } catch (err) {
    clientOutcome = {
      mockPort: 0,
      runExitCode: null,
      runTimedOut: false,
      runKilledAfterResult: false,
      runMs: 0,
      mockChatCompletions: 0,
      mockToolResultPosts: 0,
      mockNonLoopback: 0,
      mcpToolCalls: 0,
      mcpResponses: 0,
      homeCleanupRemoved: 0,
      configHash: "",
      configSnapshot: {},
      runnerError: err instanceof Error ? err.message : String(err),
    } as ClineComboOutcome | GooseComboOutcome;
    mockLogFile = path.join(captureDir, `mock-requests-${client}.jsonl`);
    proxyCaptureDir = path.join(captureDir, "proxy");
  } finally {
    // Temporary isolated config is deleted after the run (T009
    // contract); the redacted snapshot + hash in the capture dir
    // remain as the auditable record.
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }

  // ---- assemble the envelope from the raw logs (T004 builder) ----
  const mockEvents = readJsonlSync(mockLogFile);
  const chatPosts: Array<{ body: string; headers?: Record<string, unknown> }> = [];
  for (const e of mockEvents) {
    if (e && e.method === "POST" && e.path === "/v1/chat/completions") {
      chatPosts.push({
        body: typeof e.body === "string" ? e.body : "",
        headers: (e.headers ?? {}) as Record<string, unknown>,
      });
    }
  }
  let postToolIndex = -1;
  for (let i = 0; i < chatPosts.length; i++) {
    try {
      const body = JSON.parse(chatPosts[i].body) as Record<string, unknown>;
      if (((body.messages ?? []) as Array<Record<string, unknown>>).some((m) => m.role === "tool")) {
        postToolIndex = i;
        break;
      }
    } catch {
      // unparseable body: ignore for tool-message detection
    }
  }
  const chosenPost = chatPosts.length > 0
    ? chatPosts[postToolIndex >= 0 ? postToolIndex : chatPosts.length - 1]
    : null;

  const traceEvents = readJsonlSync(path.join(proxyCaptureDir, "mcp-trace.jsonl"));
  let toolCallReq: Record<string, unknown> | null = null;
  let initializeVersion: string | null = null;
  for (const e of traceEvents) {
    if (!e) continue;
    if (e.direction === "client-to-server" && e.method === "initialize") {
      try {
        const raw = JSON.parse(String(e.raw)) as Record<string, unknown>;
        const params = raw.params as Record<string, unknown> | undefined;
        if (typeof params?.protocolVersion === "string") initializeVersion = params.protocolVersion;
      } catch {
        // ignore
      }
    }
    if (e.direction === "client-to-server" && e.method === "tools/call" && !toolCallReq) {
      toolCallReq = e;
    }
  }
  let mcpResponseRaw: string | null = null;
  let mcpResponseId: unknown = undefined;
  if (toolCallReq) {
    const resp = traceEvents.find(
      (e) =>
        e &&
        e.direction === "server-to-client" &&
        e.request_id !== undefined &&
        String(e.request_id) === String(toolCallReq!.request_id),
    );
    if (resp && typeof resp.raw === "string") {
      mcpResponseRaw = resp.raw;
      mcpResponseId = resp.request_id;
    }
  }
  const captureErrors: Array<{ code: string; message: string; direction: "client-to-server" | "server-to-client"; frameSha256: string }> = [];
  const errorsFile = path.join(proxyCaptureDir, "capture-errors.jsonl");
  if (fs.existsSync(errorsFile)) {
    for (const e of readJsonlSync(errorsFile)) {
      if (!e) continue;
      captureErrors.push({
        code: String(e.code ?? "capture_error"),
        message: String(e.message ?? ""),
        direction: (e.direction as "client-to-server" | "server-to-client") ?? "server-to-client",
        frameSha256: typeof e.frame_sha256 === "string" ? e.frame_sha256 : sha256Hex(String(e.raw ?? "")),
      });
    }
  }

  const requestId = toolCallReq ? String(toolCallReq.request_id ?? "") : null;
  const { envelope, files } = buildCaptureEnvelope({
    runId,
    fixtureId,
    client: { id: client, version: clientVersion },
    protocolVersion: initializeVersion ?? "client-negotiated",
    mcpRequest: toolCallReq
      ? {
          raw: String(toolCallReq.raw ?? ""),
          id: toolCallReq.request_id,
          method: "tools/call",
          toolName: typeof toolCallReq.tool_name === "string" ? toolCallReq.tool_name : "get_fixture",
          fixtureId: typeof toolCallReq.fixture_id === "string" ? toolCallReq.fixture_id : fixtureId,
        }
      : null,
    mcpResponse: mcpResponseRaw !== null
      ? { raw: mcpResponseRaw, id: mcpResponseId }
      : null,
    provider: chosenPost
      ? {
          endpoint: "127.0.0.1",
          path: "/v1/chat/completions",
          requestIndex: postToolIndex >= 0 ? postToolIndex + 1 : null,
          lastRequestIndex: chatPosts.length,
          containsToolResult: postToolIndex >= 0,
          rawBody: chosenPost.body,
          headers: (chosenPost.headers ?? {}) as Record<string, string | string[] | undefined>,
          mcpRequestId: requestId ?? undefined,
        }
      : null,
    captureErrors,
    clientOutcome: clientOutcome as unknown as Record<string, unknown>,
  });
  for (const [name, content] of Object.entries(files)) {
    fs.writeFileSync(path.join(captureDir, name), content);
  }
  fs.writeFileSync(path.join(captureDir, "envelope.json"), JSON.stringify(envelope, null, 2) + "\n");

  // ---- correlation (T005) ----
  const corr = buildCorrelationKey({
    fixtureId,
    runId,
    clientId: client,
    requestId: requestId ?? null,
    toolName: "get_fixture",
  });

  // ---- classification (T008) ----
  const fixture = loadFixture(fixtureId);
  let classification: ReturnType<typeof classifyCapture> | null = null;
  let classificationCounts: Record<string, number> = {};
  let predictionAgreement = "0/0";
  let note: string | undefined;
  try {
    const mcpResponseJson = fs.existsSync(path.join(captureDir, "mcp-response.json"))
      ? JSON.parse(fs.readFileSync(path.join(captureDir, "mcp-response.json"), "utf8")) as unknown
      : null;
    const providerBody = fs.existsSync(path.join(captureDir, "provider-request.json"))
      ? JSON.parse(fs.readFileSync(path.join(captureDir, "provider-request.json"), "utf8")) as unknown
      : null;
    classification = classifyCapture(
      fixture as unknown as Parameters<typeof classifyCapture>[0],
      sourceObject(mcpResponseJson),
      providerBody,
      client,
      { hasPostTool: (envelope.providerTrace as Record<string, unknown> | null)?.containsToolResult === true },
    );
    classificationCounts = classification.summary.counts as unknown as Record<string, number>;
    predictionAgreement = classification.summary.predictionAgreement;
    // FIX-T009: persist the production classifier output under its
    // own name. analysis.json is overwritten later by the Oracle's
    // --verify run (Oracle output, schemaVersion
    // dualchannel.analysis.v1) — FIX-T013-P1-01: that run is chained
    // into scripts/t009/run-matrix.mjs and run-client.mjs, which
    // execute it after the combinations finish and fail the run if
    // it fails; without this second write the classifier evidence
    // existed only as a manual copy taken between the matrix run and
    // the Oracle run, and no committed script could regenerate it.
    // Same object, same serialization — the two files are
    // byte-identical until the Oracle overwrites analysis.json.
    // No classifier/extractor/adapter semantics change: this is
    // persistence only.
    const classifierJson = JSON.stringify(classification, null, 2) + "\n";
    fs.writeFileSync(path.join(captureDir, "analysis.json"), classifierJson);
    fs.writeFileSync(path.join(captureDir, "analysis-classifier.json"), classifierJson);
  } catch (err) {
    note = `classification failed: ${err instanceof Error ? err.message : String(err)}`;
  }

  const runOk =
    clientOutcome.runnerError === undefined &&
    !clientOutcome.runTimedOut &&
    (client === "cline"
      ? (clientOutcome as ClineComboOutcome).authExit0 &&
        (clientOutcome as ClineComboOutcome).mcpAddExit0 &&
        (clientOutcome as ClineComboOutcome).runResultNotError
      : clientOutcome.runExitCode === 0);
  const allFactsAgree =
    classification !== null &&
    classification.facts.every((f) => f.agreesWithExpected === true);
  const noIncomplete =
    classification !== null && (classification.summary.counts.CAPTURE_INCOMPLETE ?? 0) === 0;
  const linkable = Boolean(
    (envelope.correlation as Record<string, unknown> | undefined)?.linkable,
  );
  const meetsExpectation = runOk && linkable && allFactsAgree && noIncomplete;

  const result: ComboResult = {
    client,
    fixtureId,
    runId,
    captureDir: path.relative(PROJECT_ROOT, captureDir),
    linkable,
    meetsExpectation,
    wallMs: Date.now() - t0,
    mcpResponseSeen: Boolean((envelope.mcpTrace as Record<string, unknown> | undefined)?.responseSeen),
    providerContainsToolResult: Boolean(
      (envelope.providerTrace as Record<string, unknown> | null)?.containsToolResult,
    ),
    providerChatCompletions: chatPosts.length,
    classificationCounts,
    predictionAgreement,
    configHash: clientOutcome.configHash,
    clientOutcome,
    correlationKey: corr.key,
    correlationStatus: corr.status,
    note,
  };
  fs.writeFileSync(path.join(captureDir, "summary.json"), JSON.stringify(result, null, 2) + "\n");
  return result;
}
