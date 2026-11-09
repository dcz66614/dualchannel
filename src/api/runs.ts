// T010 — local run records.
//
// A "run" is a local pointer to already-captured T009 evidence
// (client + fixtureId). POST /api/runs does NOT launch a client and
// does NOT contact any service: it only records that the Dashboard
// user selected an existing capture for inspection. Records are
// stored as JSON files under <repo>/tmp/api-runs/ (gitignored scratch)
// and can be deleted via DELETE /api/runs/:id.

import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { DataError, type ClientId, type DataStore } from "./data.js";
import type { RunRecord } from "./report.js";

export class RunStore {
  readonly dir: string;
  private readonly store: DataStore;
  private counter = 0;

  constructor(rootDir: string, store: DataStore) {
    this.dir = resolve(rootDir, "tmp", "api-runs");
    this.store = store;
    mkdirSync(this.dir, { recursive: true });
  }

  private stamp(): string {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, "0");
    return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}_${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}`;
  }

  create(client: ClientId, fixtureId: string): RunRecord {
    if (!this.store.captureExists(client, fixtureId)) {
      throw new DataError(404, `no capture evidence for ${client}-${fixtureId}`);
    }
    this.counter += 1;
    const id = `RUN-${client}-${fixtureId}-${this.stamp()}-${String(this.counter).padStart(3, "0")}`;
    const envelope = this.store.getEnvelope(client, fixtureId);
    const record: RunRecord = {
      id,
      client,
      fixtureId,
      captureDir: `evidence/clients/captures/${client}-${fixtureId}`,
      envelopeRunId: (envelope?.runId as string | undefined) ?? "unknown",
      status: "complete",
      createdAt: new Date().toISOString(),
    };
    writeFileSync(join(this.dir, `${id}.json`), `${JSON.stringify(record, null, 2)}\n`, "utf8");
    return record;
  }

  get(id: string): RunRecord {
    if (!/^[A-Za-z0-9._-]+$/.test(id)) throw new DataError(400, `invalid run id: ${id}`);
    const path = join(this.dir, `${id}.json`);
    if (!existsSync(path)) throw new DataError(404, `run not found: ${id}`);
    return JSON.parse(readFileSync(path, "utf8")) as RunRecord;
  }

  list(): RunRecord[] {
    if (!existsSync(this.dir)) return [];
    return readdirSync(this.dir)
      .filter((f) => f.endsWith(".json"))
      .map((f) => JSON.parse(readFileSync(join(this.dir, f), "utf8")) as RunRecord)
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  }

  delete(id: string): void {
    this.get(id); // throws 404 when missing
    rmSync(join(this.dir, `${id}.json`), { force: true });
  }
}
