# DualChannel Forensic Report — DC-024 / goose

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `goose-DC-024`
- Client: goose (version 1.57.0)
- Fixture: DC-024 (category structured, expected disposition MODEL_VISIBLE)
- Retention rate: 0.0% (0/4 required facts preserved)
- Prediction agreement: 4/4 (classifier vs fixture expected classification)
- Oracle agreement: 4/4 (independent Python Oracle vs classifier, 4 facts checked)

## Classification counts

| Classification | Count |
| --- | ---: |
| PRESERVED | 0 |
| MISSING | 4 |
| DUPLICATED | 0 |
| REWRITTEN | 0 |
| CONFLICTED | 0 |
| EXPECTED_CLIENT_HANDLED | 0 |
| CAPTURE_INCOMPLETE | 0 |

## Facts

| Fact | Classification | Source paths | Provider paths | Expected value | Observed values | Count (observed / allowed) | Oracle | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| qty-024-1 | MISSING | $.structuredContent.items[0].qty | — | 3 | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.items[0].qty; provider-request.json:messages[] role=tool content (inspected; no matching value) |
| sku-024-1 | MISSING | $.structuredContent.items[0].sku | — | DCF-024-SKU-1 | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.items[0].sku; provider-request.json:messages[] role=tool content (inspected; no matching value) |
| sku-024-2 | MISSING | $.structuredContent.items[1].sku | — | DCF-024-SKU-2 | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.items[1].sku; provider-request.json:messages[] role=tool content (inspected; no matching value) |
| total-024 | MISSING | $.structuredContent.total_qty | — | 8 | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.total_qty; provider-request.json:messages[] role=tool content (inspected; no matching value) |

### qty-024-1 — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.items[0].qty
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `d2454c2fd774e7b8b9e09633ae1992d62f606e24f261333524534a3767370eb7`
- Source trace SHA-256: `f0e5d80bae3cd8ad65029ff3c92f2c920043304500fded74611400709482b8d0`
- Provider trace SHA-256: `1f026342d14889ce0394a202a6a0abaff2bed88b6d7a3667191f358b26d3fbb7`

### sku-024-1 — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.items[0].sku
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `d2454c2fd774e7b8b9e09633ae1992d62f606e24f261333524534a3767370eb7`
- Source trace SHA-256: `f0e5d80bae3cd8ad65029ff3c92f2c920043304500fded74611400709482b8d0`
- Provider trace SHA-256: `1f026342d14889ce0394a202a6a0abaff2bed88b6d7a3667191f358b26d3fbb7`

### sku-024-2 — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.items[1].sku
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `d2454c2fd774e7b8b9e09633ae1992d62f606e24f261333524534a3767370eb7`
- Source trace SHA-256: `f0e5d80bae3cd8ad65029ff3c92f2c920043304500fded74611400709482b8d0`
- Provider trace SHA-256: `1f026342d14889ce0394a202a6a0abaff2bed88b6d7a3667191f358b26d3fbb7`

### total-024 — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.total_qty
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `d2454c2fd774e7b8b9e09633ae1992d62f606e24f261333524534a3767370eb7`
- Source trace SHA-256: `f0e5d80bae3cd8ad65029ff3c92f2c920043304500fded74611400709482b8d0`
- Provider trace SHA-256: `1f026342d14889ce0394a202a6a0abaff2bed88b6d7a3667191f358b26d3fbb7`

## Hashes

- Fixture SHA-256: `d2454c2fd774e7b8b9e09633ae1992d62f606e24f261333524534a3767370eb7`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `f0e5d80bae3cd8ad65029ff3c92f2c920043304500fded74611400709482b8d0`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `1f026342d14889ce0394a202a6a0abaff2bed88b6d7a3667191f358b26d3fbb7`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `e98fd552c57aad794e1e81d1f1d599e258cacc8baff17268deb22271a7543ac0`
- Analysis SHA-256 (canonical T008 classifier output): `ece6cb1bbefe8fcdcd952e123e364e7a9484e51de3dcfa4320a26c003bdb953a`
- Envelope canonical SHA-256: `dcfe8b311fadf9aeac9b973e3e9cf5cb92d8d49caf57f244bbf8ba311425b4b1`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `842263884635b057a6b4ba3076e15477f8c3775243a5dadc663c5fa9cd998dbe`

## How to verify this report

1. Recompute the report hash: take this report's JSON, remove the `reportHash` field and the `sourceRunId` field, serialize with sorted object keys and no whitespace, and SHA-256 it. It must equal `reportHash` above. (`npm run verify:report-hashes` does this independently.)
2. Recompute the fixture hash: take the fixture file, remove its `sha256` field, serialize with sorted object keys and no whitespace, and SHA-256 it. It must equal the fixture SHA-256 above.
3. Recompute the source trace hash: SHA-256 the raw bytes of `mcp-response.json` in the capture directory (a single trailing newline, added when the file was written, is ignored). It must equal the source trace SHA-256 above.
4. Recompute the provider trace hash: SHA-256 the raw bytes of `provider-request.json` in the capture directory (same trailing-newline rule). It must equal the provider trace SHA-256 above.
5. Every fact's evidence location names the exact file and JSONPath to re-read: `mcp-response.json:<sourcePath>` for the MCP side, `provider-request.json:<providerPath>` for the model-input side.

## Notes

- Synthetic fixtures only; no real model, real MCP service, real account or real key involved.
- Local loopback only; no external request was made to produce this report.
- USER_VALUE_NOT_MEASURED: this report proves field-level observation, not market demand.
- Classifications are the T008 deterministic classifier output; this report does not compute classifications.
- Oracle verdicts are the independent Python Oracle's own classifications for the same capture; a DISAGREE means the two implementations differ and must be investigated, never averaged away.
- A low retention rate is an observation about the client, not a failure of this report: the report's job is to observe and classify accurately.
