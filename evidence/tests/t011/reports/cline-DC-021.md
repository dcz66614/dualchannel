# DualChannel Forensic Report — DC-021 / cline

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `cline-DC-021`
- Client: cline (version 3.0.74)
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
| order-021 | PRESERVED | $.content[0].text, $.structuredContent.order_id | $.content[0].text, $.structuredContent.order_id | DCF-021-ORDER | ["DCF-021-ORDER"] | 2 / 2 | AGREE | mcp-response.json:$.content[0].text; mcp-response.json:$.structuredContent.order_id; provider-request.json:$.content[0].text; provider-request.json:$.structuredContent.order_id |
| total-021 | PRESERVED | $.content[0].text, $.structuredContent.total | $.structuredContent.total | 55.25 | [55.25] | 1 / 2 | AGREE | mcp-response.json:$.content[0].text; mcp-response.json:$.structuredContent.total; provider-request.json:$.structuredContent.total |

### order-021 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 2)
- Source evidence: mcp-response.json:$.content[0].text; mcp-response.json:$.structuredContent.order_id
- Provider evidence: provider-request.json:$.content[0].text; provider-request.json:$.structuredContent.order_id
- Fixture SHA-256: `9c2195de15ceb37a53cf43412537bbb5e20da1fe8929c9da57ac91ba7169632e`
- Source trace SHA-256: `c9e88bc6f15ff83ee9493e6456dd753a61a9456f1d14a87861ef418100e32dbf`
- Provider trace SHA-256: `2aec198eaca0e53b26f7b3c57e3d261376f2a4c2053c82f273b596374958cab4`

### total-021 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.content[0].text; mcp-response.json:$.structuredContent.total
- Provider evidence: provider-request.json:$.structuredContent.total
- Fixture SHA-256: `9c2195de15ceb37a53cf43412537bbb5e20da1fe8929c9da57ac91ba7169632e`
- Source trace SHA-256: `c9e88bc6f15ff83ee9493e6456dd753a61a9456f1d14a87861ef418100e32dbf`
- Provider trace SHA-256: `2aec198eaca0e53b26f7b3c57e3d261376f2a4c2053c82f273b596374958cab4`

## Hashes

- Fixture SHA-256: `9c2195de15ceb37a53cf43412537bbb5e20da1fe8929c9da57ac91ba7169632e`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `c9e88bc6f15ff83ee9493e6456dd753a61a9456f1d14a87861ef418100e32dbf`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `2aec198eaca0e53b26f7b3c57e3d261376f2a4c2053c82f273b596374958cab4`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `78746378d4b6db8f8fce810a926d0117a906f51014713b4a59538d584459545e`
- Analysis SHA-256 (canonical T008 classifier output): `ec0d3dcb0e749f948116aeabc0fe9273256d122914e868b35743aae7d4bba3ea`
- Envelope canonical SHA-256: `bea93e1f6c5ebee2adad8627b7fc442e62e16e8745e8ded614efaedebd327aa2`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `ecde232172897cca19fee7217d1a9611c149edad174c44a2ce637284fe030665`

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
