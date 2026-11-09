# DualChannel Forensic Report — DC-021 / goose

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `goose-DC-021`
- Client: goose (version 1.57.0)
- Fixture: DC-021 (category structured, expected disposition MODEL_VISIBLE)
- Retention rate: 100.0% (2/2 required facts preserved)
- Prediction agreement: 2/2 (classifier vs fixture expected classification)
- Oracle agreement: 2/2 (independent Python Oracle vs classifier, 2 facts checked)

## Classification counts

| Classification | Count |
| --- | ---: |
| PRESERVED | 2 |
| MISSING | 0 |
| DUPLICATED | 0 |
| REWRITTEN | 0 |
| CONFLICTED | 0 |
| EXPECTED_CLIENT_HANDLED | 0 |
| CAPTURE_INCOMPLETE | 0 |

## Facts

| Fact | Classification | Source paths | Provider paths | Expected value | Observed values | Count (observed / allowed) | Oracle | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| order-021 | PRESERVED | $.content[0].text, $.structuredContent.order_id | <text> | DCF-021-ORDER | ["DCF-021-ORDER"] | 1 / 1 | AGREE | mcp-response.json:$.content[0].text; mcp-response.json:$.structuredContent.order_id; provider-request.json:messages[] role=tool content (flattened text) |
| total-021 | PRESERVED | $.content[0].text, $.structuredContent.total | <text> | 55.25 | [55.25] | 1 / 1 | AGREE | mcp-response.json:$.content[0].text; mcp-response.json:$.structuredContent.total; provider-request.json:messages[] role=tool content (flattened text) |

### order-021 — PRESERVED

- Witness: value present in the flattened tool text
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.content[0].text; mcp-response.json:$.structuredContent.order_id
- Provider evidence: provider-request.json:messages[] role=tool content (flattened text)
- Fixture SHA-256: `9c2195de15ceb37a53cf43412537bbb5e20da1fe8929c9da57ac91ba7169632e`
- Source trace SHA-256: `c9e88bc6f15ff83ee9493e6456dd753a61a9456f1d14a87861ef418100e32dbf`
- Provider trace SHA-256: `af1ade39cdd510b9ce4c9ea4d94e459d05a9e2b828e8d91f7d26bcd3c6569787`

### total-021 — PRESERVED

- Witness: value present in the flattened tool text
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.content[0].text; mcp-response.json:$.structuredContent.total
- Provider evidence: provider-request.json:messages[] role=tool content (flattened text)
- Fixture SHA-256: `9c2195de15ceb37a53cf43412537bbb5e20da1fe8929c9da57ac91ba7169632e`
- Source trace SHA-256: `c9e88bc6f15ff83ee9493e6456dd753a61a9456f1d14a87861ef418100e32dbf`
- Provider trace SHA-256: `af1ade39cdd510b9ce4c9ea4d94e459d05a9e2b828e8d91f7d26bcd3c6569787`

## Hashes

- Fixture SHA-256: `9c2195de15ceb37a53cf43412537bbb5e20da1fe8929c9da57ac91ba7169632e`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `c9e88bc6f15ff83ee9493e6456dd753a61a9456f1d14a87861ef418100e32dbf`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `af1ade39cdd510b9ce4c9ea4d94e459d05a9e2b828e8d91f7d26bcd3c6569787`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `b2eec01f59b8b898fccdcffbfec4ff853354ff8d1cf63b93ce247affbf076400`
- Analysis SHA-256 (canonical T008 classifier output): `33fa7b0aa2dafcb0a556e0df38d36242b10dd50f3b06599bf76c9548d576fa4d`
- Envelope canonical SHA-256: `5d799696a9dc2991bfa136a8299fa606da6ec7d5295098afda82c7e9acf447ba`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `ac61966195aea8808e8fbe745d9cb3895ab4ee855eb4da231440e8f85013fa56`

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
