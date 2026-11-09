// T010 — Vitest tests for the local loopback API.
// The server under test reads only the frozen local evidence; the
// tests assert the API contract from PROJECT_BOOK §6.3 and the
// T010 acceptance rules (no remote input, no absolute paths, no
// dummy key leakage, reports carry fixture + run hashes).

import { afterAll, beforeAll, describe, expect, test } from "vitest";
import type { AddressInfo } from "node:net";
import { createApiServer } from "../../src/api/server";

let base = "";
let server: ReturnType<typeof createApiServer>;

beforeAll(async () => {
  server = createApiServer({ rootDir: process.cwd(), port: 0, host: "127.0.0.1" });
  await new Promise<void>((resolveListen) => {
    server.listen(0, "127.0.0.1", () => resolveListen());
  });
  const addr = server.address() as AddressInfo;
  base = `http://127.0.0.1:${addr.port}`;
});

afterAll(async () => {
  await new Promise<void>((resolveClose) => server.close(() => resolveClose()));
});

async function get(path: string) {
  const res = await fetch(`${base}${path}`);
  return { status: res.status, body: await res.text(), json: async () => JSON.parse(await res.clone().text()) as unknown };
}

describe("GET /api/health", () => {
  test("reports ok + loopbackOnly", async () => {
    const res = await fetch(`${base}/api/health`);
    expect(res.status).toBe(200);
    const j = (await res.json()) as Record<string, unknown>;
    expect(j.status).toBe("ok");
    expect(j.loopbackOnly).toBe(true);
  });
});

describe("GET /api/clients", () => {
  test("64-combo matrix with per-client retention from stored evidence", async () => {
    const res = await fetch(`${base}/api/clients`);
    expect(res.status).toBe(200);
    const j = (await res.json()) as {
      total: number;
      factsTotal: number;
      clients: Array<{ id: string; version: string; captures: number; linkable: number; retentionRate: number; classificationCounts: Record<string, number> }>;
    };
    expect(j.total).toBe(64);
    expect(j.factsTotal).toBe(166);
    expect(j.clients).toHaveLength(2);
    const cline = j.clients.find((c) => c.id === "cline");
    const goose = j.clients.find((c) => c.id === "goose");
    expect(cline?.captures).toBe(32);
    expect(cline?.linkable).toBe(32);
    expect(cline?.retentionRate).toBeCloseTo(80 / 81, 5);
    expect(goose?.retentionRate).toBeCloseTo(25 / 81, 5);
    expect(goose?.classificationCounts.MISSING).toBe(56);
    expect(cline?.version).toBe("3.0.74");
    expect(goose?.version).toBe("1.57.0");
  });
});

describe("GET /api/fixtures", () => {
  test("32 fixtures in 5 categories", async () => {
    const res = await fetch(`${base}/api/fixtures`);
    expect(res.status).toBe(200);
    const j = (await res.json()) as { total: number; fixtures: Array<{ fixtureId: string; category: string; facts: unknown[]; sha256: string }> };
    expect(j.total).toBe(32);
    const cats: Record<string, number> = {};
    for (const f of j.fixtures) cats[f.category] = (cats[f.category] ?? 0) + 1;
    expect(cats).toEqual({ text: 6, "nested-json": 6, image: 6, structured: 8, error: 6 });
    expect(j.fixtures[0].sha256).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe("runs + trace + analysis + reports", () => {
  test("full flow for cline/DC-001, sanitised, hashed", async () => {
    const created = await fetch(`${base}/api/runs`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ client: "cline", fixtureId: "DC-001" }),
    });
    expect(created.status).toBe(201);
    const run = (await created.json()) as { id: string; envelopeRunId: string };
    expect(run.id).toMatch(/^RUN-cline-DC-001-/);
    expect(run.envelopeRunId).toContain("T009-cline-DC-001");

    const traceRes = await fetch(`${base}/api/runs/${run.id}/trace`);
    expect(traceRes.status).toBe(200);
    const traceText = await traceRes.text();
    const trace = JSON.parse(traceText) as {
      mcp: { method: string; toolName: string; rawResponseSha256: string };
      provider: { model: string; containsToolResult: boolean; rawBodySha256: string };
      correlation: { linkable: boolean };
    };
    expect(trace.mcp.method).toBe("tools/call");
    expect(trace.mcp.toolName).toBe("get_fixture");
    expect(trace.mcp.rawResponseSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(trace.provider.model).toBe("dualchannel-deterministic-v1");
    expect(trace.provider.containsToolResult).toBe(true);
    expect(trace.correlation.linkable).toBe(true);
    // Sanitisation: no absolute local paths, no dummy key in the trace.
    expect(traceText).not.toContain("/home/hatch");
    expect(traceText).not.toContain("DUALCHANNEL_LOCAL_ONLY");

    const analysisRes = await fetch(`${base}/api/runs/${run.id}/analysis`);
    expect(analysisRes.status).toBe(200);
    const analysis = (await analysisRes.json()) as {
      fixtureId: string;
      fixtureSha256: string;
      facts: Array<{ factId: string; classification: string; evidence: { source: string[]; provider: string[] } }>;
    };
    expect(analysis.fixtureId).toBe("DC-001");
    expect(analysis.facts).toHaveLength(1);
    expect(analysis.facts[0].classification).toBe("PRESERVED");
    expect(analysis.facts[0].evidence.source[0]).toContain("mcp-response.json:$.content[0].text");
    expect(analysis.facts[0].evidence.provider[0]).toContain("provider-request.json:");

    const jsonRes = await fetch(`${base}/api/reports/${run.id}.json`);
    expect(jsonRes.status).toBe(200);
    const report = (await jsonRes.json()) as { runHash: string; fixtureSha256: string; counts: Record<string, number> };
    expect(report.runHash).toMatch(/^[0-9a-f]{64}$/);
    expect(report.fixtureSha256).toBe(analysis.fixtureSha256);
    expect(report.counts.PRESERVED).toBe(1);

    const mdRes = await fetch(`${base}/api/reports/${run.id}.md`);
    expect(mdRes.status).toBe(200);
    const md = await mdRes.text();
    expect(md).toContain("DC-001");
    expect(md).toContain(report.runHash);
    expect(md).toContain("PRESERVED");

    // Delete the local record.
    const del = await fetch(`${base}/api/runs/${run.id}`, { method: "DELETE" });
    expect(del.status).toBe(200);
    const gone = await fetch(`${base}/api/runs/${run.id}`);
    expect(gone.status).toBe(404);
  });

  test("goose/DC-025 shows the stored CONFLICTED classification", async () => {
    const created = await fetch(`${base}/api/runs`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ client: "goose", fixtureId: "DC-025" }),
    });
    expect(created.status).toBe(201);
    const run = (await created.json()) as { id: string };
    const analysis = (await (await fetch(`${base}/api/runs/${run.id}/analysis`)).json()) as {
      facts: Array<{ classification: string }>;
    };
    expect(analysis.facts.some((f) => f.classification === "CONFLICTED")).toBe(true);
    await fetch(`${base}/api/runs/${run.id}`, { method: "DELETE" });
  });
});

describe("remote input is rejected", () => {
  test("apiKey / url / providerUrl fields are refused", async () => {
    for (const bad of [
      { client: "cline", fixtureId: "DC-001", apiKey: "x" },
      { client: "cline", fixtureId: "DC-001", providerUrl: "http://example.com" },
      { client: "cline", fixtureId: "DC-001", mcpUrl: "http://example.com" },
      { client: "cline", fixtureId: "DC-001", url: "http://example.com" },
    ]) {
      const res = await fetch(`${base}/api/runs`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(bad),
      });
      expect(res.status).toBe(400);
    }
  });

  test("unknown client / unknown fixture rejected", async () => {
    const badClient = await fetch(`${base}/api/runs`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ client: "codex", fixtureId: "DC-001" }),
    });
    expect(badClient.status).toBe(400);
    const badFixture = await fetch(`${base}/api/runs`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ client: "cline", fixtureId: "DC-999" }),
    });
    expect(badFixture.status).toBe(404);
  });

  test("unknown run / report 404", async () => {
    expect((await get("/api/runs/NOPE")).status).toBe(404);
    expect((await get("/api/reports/NOPE.json")).status).toBe(404);
  });
});
