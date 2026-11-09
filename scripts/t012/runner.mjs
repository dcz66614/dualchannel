// T012 gate harness — shared runner helpers (no product logic).
// Runs a command, captures stdout/stderr + exit code + wall time.
import { spawnSync } from "node:child_process";
import fs from "node:fs";

export function runCmd(label, command, args, opts = {}) {
  const started = Date.now();
  const res = spawnSync(command, args, {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    ...opts,
  });
  const ms = Date.now() - started;
  return {
    label,
    command: [command, ...args].join(" "),
    exitCode: res.status ?? -1,
    signal: res.signal ?? null,
    ms,
    stdout: res.stdout ?? "",
    stderr: res.stderr ?? "",
  };
}

export function percentile(sortedAsc, p) {
  if (sortedAsc.length === 0) return null;
  const idx = Math.min(sortedAsc.length - 1, Math.max(0, Math.ceil((p / 100) * sortedAsc.length) - 1));
  return sortedAsc[idx];
}

export function summarizeNumbers(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const sum = values.reduce((a, b) => a + b, 0);
  return {
    n: values.length,
    min: sorted[0] ?? null,
    max: sorted[sorted.length - 1] ?? null,
    mean: values.length ? sum / values.length : null,
    p50: percentile(sorted, 50),
    p95: percentile(sorted, 95),
    p99: percentile(sorted, 99),
  };
}

export function writeLogFile(filePath, result) {
  fs.mkdirSync(filePath.split("/").slice(0, -1).join("/"), { recursive: true });
  const text =
    `$ ${result.command}\n` +
    `exit=${result.exitCode} signal=${result.signal ?? ""} wallMs=${result.ms}\n` +
    `--- stdout ---\n${result.stdout}` +
    `--- stderr ---\n${result.stderr}`;
  fs.writeFileSync(filePath, text, "utf8");
}
