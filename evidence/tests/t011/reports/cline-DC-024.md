# DualChannel Forensic Report — DC-024 / cline

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `cline-DC-024`
- Client: cline (version 3.0.74)
- Fixture: DC-024 (category structured, expected disposition MODEL_VISIBLE)
- Retention rate: 100.0% (4/4 required facts preserved)
- Prediction agreement: 4/4 (classifier vs fixture expected classification)
- Oracle agreement: 4/4 (independent Python Oracle vs classifier, 4 facts checked)

## Classification counts

| Classification | Count |
| --- | ---: |
| PRESERVED | 4 |
| MISSING | 0 |
| DUPLICATED | 0 |
| REWRITTEN | 0 |
| CONFLICTED | 0 |
| EXPECTED_CLIENT_HANDLED | 0 |
| CAPTURE_INCOMPLETE | 0 |

## Facts

| Fact | Classification | Source paths | Provider paths | Expected value | Observed values | Count (observed / allowed) | Oracle | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| qty-024-1 | PRESERVED | $.structuredContent.items[0].qty | $.structuredContent.items[0].qty | 3 | [3] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.items[0].qty; provider-request.json:$.structuredContent.items[0].qty |
| sku-024-1 | PRESERVED | $.structuredContent.items[0].sku | $.structuredContent.items[0].sku | DCF-024-SKU-1 | ["DCF-024-SKU-1"] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.items[0].sku; provider-request.json:$.structuredContent.items[0].sku |
| sku-024-2 | PRESERVED | $.structuredContent.items[1].sku | $.structuredContent.items[1].sku | DCF-024-SKU-2 | ["DCF-024-SKU-2"] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.items[1].sku; provider-request.json:$.structuredContent.items[1].sku |
| total-024 | PRESERVED | $.structuredContent.total_qty | $.structuredContent.total_qty | 8 | [8] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.total_qty; provider-request.json:$.structuredContent.total_qty |

### qty-024-1 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.items[0].qty
- Provider evidence: provider-request.json:$.structuredContent.items[0].qty
- Fixture SHA-256: `d2454c2fd774e7b8b9e09633ae1992d62f606e24f261333524534a3767370eb7`
- Source trace SHA-256: `f0e5d80bae3cd8ad65029ff3c92f2c920043304500fded74611400709482b8d0`
- Provider trace SHA-256: `c9ed129f94d8e8dc8ee4f093d9827b148cab3e2bffe88d89f6f4e7017620f7cd`

### sku-024-1 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.items[0].sku
- Provider evidence: provider-request.json:$.structuredContent.items[0].sku
- Fixture SHA-256: `d2454c2fd774e7b8b9e09633ae1992d62f606e24f261333524534a3767370eb7`
- Source trace SHA-256: `f0e5d80bae3cd8ad65029ff3c92f2c920043304500fded74611400709482b8d0`
- Provider trace SHA-256: `c9ed129f94d8e8dc8ee4f093d9827b148cab3e2bffe88d89f6f4e7017620f7cd`

### sku-024-2 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.items[1].sku
- Provider evidence: provider-request.json:$.structuredContent.items[1].sku
- Fixture SHA-256: `d2454c2fd774e7b8b9e09633ae1992d62f606e24f261333524534a3767370eb7`
- Source trace SHA-256: `f0e5d80bae3cd8ad65029ff3c92f2c920043304500fded74611400709482b8d0`
- Provider trace SHA-256: `c9ed129f94d8e8dc8ee4f093d9827b148cab3e2bffe88d89f6f4e7017620f7cd`

### total-024 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.total_qty
- Provider evidence: provider-request.json:$.structuredContent.total_qty
- Fixture SHA-256: `d2454c2fd774e7b8b9e09633ae1992d62f606e24f261333524534a3767370eb7`
- Source trace SHA-256: `f0e5d80bae3cd8ad65029ff3c92f2c920043304500fded74611400709482b8d0`
- Provider trace SHA-256: `c9ed129f94d8e8dc8ee4f093d9827b148cab3e2bffe88d89f6f4e7017620f7cd`

## Hashes

- Fixture SHA-256: `d2454c2fd774e7b8b9e09633ae1992d62f606e24f261333524534a3767370eb7`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `f0e5d80bae3cd8ad65029ff3c92f2c920043304500fded74611400709482b8d0`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `c9ed129f94d8e8dc8ee4f093d9827b148cab3e2bffe88d89f6f4e7017620f7cd`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `90b43bab923085d6a7333567ddadf34a0f020fbf497501987dafbe07a2dd8ec4`
- Analysis SHA-256 (canonical T008 classifier output): `421ad6a80257d480cbe9d62b0e8f3d2de1223747c5d0596d1cd0f13cb6632eab`
- Envelope canonical SHA-256: `a12232287a92626c79fdc31893fdde2872e17ef2befec42cbeef4946c7c3d54d`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `ad1c192f8f0fbdef823b3de4eb1b1eba80d85745c1c153b9c1e24f82e223d38c`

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
