# P018 T012 — Performance benchmark report

- Captures: evidence/clients/captures (fresh T012 matrix)
- Node: v24.22.1; date(UTC): 2026-11-08T02:37:37.828Z
- Targets (PROJECT_BOOK §10.1, unchanged): 32 fixtures offline analysis P95 ≤ 500 ms; single capture file parse P95 ≤ 100 ms (excludes client startup and tool execution).

## Gate metrics

| Metric | n | mean (ms) | p50 (ms) | p95 (ms) | max (ms) | Target | Result |
|---|---:|---:|---:|---:|---:|---|---:|
| 32 fixtures offline analysis (load + classify, both clients, per fixture) | 160 | 1.265 | 0.586 | 2.824 | 35.713 | ≤ 500 | PASS |
| Single capture file parse (JSON.parse of provider-request.json) | 640 | 0.105 | 0.029 | 0.085 | 45.320 | ≤ 100 | PASS |

## Diagnostic sub-metrics (not gated)

| Metric | n | mean (ms) | p50 (ms) | p95 (ms) | max (ms) |
|---|---:|---:|---:|---:|---:|
| fixture_classify_only_ms | 160 | 0.695 | 0.205 | 2.155 | 27.365 |
| capture_file_read_parse_ms | 192 | 0.087 | 0.069 | 0.203 | 0.821 |

Provider-request file sizes: min 3770 bytes, max 16216 bytes, 64 files.

## Verdict: PASS (offline-analysis P95 2.824 ms, parse P95 0.085 ms)

Raw per-sample data: `benchmark.csv` in this directory.
