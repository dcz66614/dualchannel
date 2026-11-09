// T012 gate harness — `npm run benchmark`.
// Measures, against PROJECT_BOOK §10.1 targets (no target numbers changed):
//   A. 32 fixtures offline analysis P95 <= 500 ms — per-fixture analysis =
//      load fixture + envelope + MCP source + Provider body for BOTH clients
//      and run the production classifier (classifyCapture) on both.
//      32 fixtures x 5 repetitions = 160 samples. (A pure-classify
//      sub-metric, files pre-loaded, is reported alongside for diagnosis.)
//   B. Single capture file parse P95 <= 100 ms — JSON.parse of one
//      provider-request.json (raw file bytes, read once outside timing);
//      64 capture files x 10 repetitions = 640 samples. A read+parse
//      sub-metric is reported alongside. Client startup and tool execution
//      are excluded (analysis/parsing only, per §10.1).
// Captures come from the fresh T012 matrix (evidence/clients/captures/);
// if absent, falls back to evidence/s0/captures/ and says so.
// Outputs: evidence/performance/benchmark.csv (per-sample rows),
// evidence/performance/benchmark-report.md, console summary.
// Exit 0 iff both P95 targets are met; otherwise exit 1 (gate FAIL, recorded).
// Usage: npm run benchmark (run `npm run build` first — the script does it).
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { classifyCapture, sourceObject } from "../../dist/analysis/classify.js";
import { summarizeNumbers } from "./runner.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..", "..");
const FIXTURES_DIR = path.join(PROJECT_ROOT, "fixtures");
const PERF_DIR = path.join(PROJECT_ROOT, "evidence", "performance");

function nowMs() {
  return Number(process.hrtime.bigint()) / 1e6;
}

function main() {
  // Build first so dist matches the frozen source.
  execFileSync("npm", ["run", "build"], { cwd: PROJECT_ROOT, stdio: "inherit" });

  const clientsCaptures = path.join(PROJECT_ROOT, "evidence", "clients", "captures");
  const s0Captures = path.join(PROJECT_ROOT, "evidence", "s0", "captures");
  let capturesRoot = null;
  let capturesSource = "";
  for (const [root, name] of [
    [clientsCaptures, "evidence/clients/captures (fresh T012 matrix)"],
    [s0Captures, "evidence/s0/captures (S0 fallback)"],
  ]) {
    const dirs = fs.existsSync(root)
      ? fs.readdirSync(root).filter((d) => /^(cline|goose)-DC-\d{3}$/.test(d))
      : [];
    if (dirs.length === 64) {
      capturesRoot = root;
      capturesSource = name;
      break;
    }
  }
  if (!capturesRoot) {
    console.log("FAIL: no 64-combination capture set found (checked evidence/clients/captures and evidence/s0/captures)");
    process.exit(1);
  }
  console.log(`benchmark captures: ${capturesSource}`);

  const fixtureIds = Array.from({ length: 32 }, (_, i) => `DC-${String(i + 1).padStart(3, "0")}`);

  // Pre-load everything once (outside timing) for the pure-classify metric.
  const loaded = new Map(); // fixtureId -> { fixture, perClient: { cline: {source, body, hasPostTool}, goose: {...} } }
  const rawProviderTexts = []; // { capture, bytes, text }
  for (const fid of fixtureIds) {
    const fixture = JSON.parse(fs.readFileSync(path.join(FIXTURES_DIR, `${fid}.json`), "utf8"));
    const perClient = {};
    for (const client of ["cline", "goose"]) {
      const dir = path.join(capturesRoot, `${client}-${fid}`);
      const envelope = JSON.parse(fs.readFileSync(path.join(dir, "envelope.json"), "utf8"));
      const source = sourceObject(JSON.parse(fs.readFileSync(path.join(dir, "mcp-response.json"), "utf8")));
      const rawText = fs.readFileSync(path.join(dir, "provider-request.json"), "utf8");
      const body = JSON.parse(rawText);
      perClient[client] = { source, body, hasPostTool: envelope.providerTrace?.containsToolResult };
      rawProviderTexts.push({ capture: `${client}-${fid}`, bytes: Buffer.byteLength(rawText), text: rawText });
    }
    loaded.set(fid, { fixture, perClient });
  }

  const rows = []; // { metric, sample, ms }

  // Warmup (not counted): one full pass of each metric.
  for (const fid of fixtureIds) {
    const { fixture, perClient } = loaded.get(fid);
    for (const client of ["cline", "goose"]) {
      classifyCapture(fixture, perClient[client].source, perClient[client].body, client, {
        hasPostTool: perClient[client].hasPostTool,
      });
    }
  }
  for (const f of rawProviderTexts) JSON.parse(f.text);

  // Metric A: per-fixture offline analysis (load from disk + classify both clients).
  const REPS_A = 5;
  for (let rep = 1; rep <= REPS_A; rep++) {
    for (const fid of fixtureIds) {
      const t0 = nowMs();
      const fixture = JSON.parse(fs.readFileSync(path.join(FIXTURES_DIR, `${fid}.json`), "utf8"));
      for (const client of ["cline", "goose"]) {
        const dir = path.join(capturesRoot, `${client}-${fid}`);
        const envelope = JSON.parse(fs.readFileSync(path.join(dir, "envelope.json"), "utf8"));
        const source = sourceObject(JSON.parse(fs.readFileSync(path.join(dir, "mcp-response.json"), "utf8")));
        const body = JSON.parse(fs.readFileSync(path.join(dir, "provider-request.json"), "utf8"));
        classifyCapture(fixture, source, body, client, {
          hasPostTool: envelope.providerTrace?.containsToolResult,
        });
      }
      const ms = nowMs() - t0;
      rows.push({ metric: "fixture_offline_analysis_ms", sample: `${fid}#${rep}`, ms });
    }
  }

  // Metric A2 (diagnostic): pure classify, files pre-loaded, both clients per fixture.
  for (let rep = 1; rep <= REPS_A; rep++) {
    for (const fid of fixtureIds) {
      const { fixture, perClient } = loaded.get(fid);
      const t0 = nowMs();
      for (const client of ["cline", "goose"]) {
        classifyCapture(fixture, perClient[client].source, perClient[client].body, client, {
          hasPostTool: perClient[client].hasPostTool,
        });
      }
      rows.push({ metric: "fixture_classify_only_ms", sample: `${fid}#${rep}`, ms: nowMs() - t0 });
    }
  }

  // Metric B: single capture file parse (JSON.parse of provider-request.json).
  const REPS_B = 10;
  for (let rep = 1; rep <= REPS_B; rep++) {
    for (const f of rawProviderTexts) {
      const t0 = nowMs();
      JSON.parse(f.text);
      rows.push({ metric: "capture_file_parse_ms", sample: `${f.capture}#${rep}`, ms: nowMs() - t0 });
    }
  }

  // Metric B2 (diagnostic): read file from disk + parse.
  for (let rep = 1; rep <= 3; rep++) {
    for (const f of rawProviderTexts) {
      const t0 = nowMs();
      const text = fs.readFileSync(
        path.join(capturesRoot, f.capture, "provider-request.json"),
        "utf8",
      );
      JSON.parse(text);
      rows.push({ metric: "capture_file_read_parse_ms", sample: `${f.capture}#${rep}`, ms: nowMs() - t0 });
    }
  }

  fs.mkdirSync(PERF_DIR, { recursive: true });
  const csv =
    "metric,sample,ms\n" +
    rows.map((r) => `${r.metric},${r.sample},${r.ms.toFixed(3)}`).join("\n") +
    "\n";
  fs.writeFileSync(path.join(PERF_DIR, "benchmark.csv"), csv, "utf8");

  const byMetric = {};
  for (const r of rows) (byMetric[r.metric] ??= []).push(r.ms);
  const stats = {};
  for (const [m, vals] of Object.entries(byMetric)) stats[m] = summarizeNumbers(vals);

  const a = stats.fixture_offline_analysis_ms;
  const b = stats.capture_file_parse_ms;
  const aPass = a.p95 <= 500;
  const bPass = b.p95 <= 100;
  const overallPass = aPass && bPass;

  const report = [
    "# P018 T012 — Performance benchmark report",
    "",
    `- Captures: ${capturesSource}`,
    `- Node: ${process.version}; date(UTC): ${new Date().toISOString()}`,
    "- Targets (PROJECT_BOOK §10.1, unchanged): 32 fixtures offline analysis P95 ≤ 500 ms; single capture file parse P95 ≤ 100 ms (excludes client startup and tool execution).",
    "",
    "## Gate metrics",
    "",
    "| Metric | n | mean (ms) | p50 (ms) | p95 (ms) | max (ms) | Target | Result |",
    "|---|---:|---:|---:|---:|---:|---|---:|",
    `| 32 fixtures offline analysis (load + classify, both clients, per fixture) | ${a.n} | ${a.mean.toFixed(3)} | ${a.p50.toFixed(3)} | ${a.p95.toFixed(3)} | ${a.max.toFixed(3)} | ≤ 500 | ${aPass ? "PASS" : "FAIL"} |`,
    `| Single capture file parse (JSON.parse of provider-request.json) | ${b.n} | ${b.mean.toFixed(3)} | ${b.p50.toFixed(3)} | ${b.p95.toFixed(3)} | ${b.max.toFixed(3)} | ≤ 100 | ${bPass ? "PASS" : "FAIL"} |`,
    "",
    "## Diagnostic sub-metrics (not gated)",
    "",
    "| Metric | n | mean (ms) | p50 (ms) | p95 (ms) | max (ms) |",
    "|---|---:|---:|---:|---:|---:|",
    ...Object.entries(stats)
      .filter(([m]) => m === "fixture_classify_only_ms" || m === "capture_file_read_parse_ms")
      .map(
        ([m, s]) =>
          `| ${m} | ${s.n} | ${s.mean.toFixed(3)} | ${s.p50.toFixed(3)} | ${s.p95.toFixed(3)} | ${s.max.toFixed(3)} |`,
      ),
    "",
    `Provider-request file sizes: min ${Math.min(...rawProviderTexts.map((f) => f.bytes))} bytes, max ${Math.max(...rawProviderTexts.map((f) => f.bytes))} bytes, 64 files.`,
    "",
    `## Verdict: ${overallPass ? "PASS" : "FAIL"} (offline-analysis P95 ${a.p95.toFixed(3)} ms, parse P95 ${b.p95.toFixed(3)} ms)`,
    "",
    "Raw per-sample data: `benchmark.csv` in this directory.",
    "",
  ].join("\n");
  fs.writeFileSync(path.join(PERF_DIR, "benchmark-report.md"), report, "utf8");

  console.log(report);
  process.exit(overallPass ? 0 : 1);
}

main();
