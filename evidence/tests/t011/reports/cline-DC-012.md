# DualChannel Forensic Report — DC-012 / cline

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `cline-DC-012`
- Client: cline (version 3.0.74)
- Fixture: DC-012 (category nested-json, expected disposition MODEL_VISIBLE)
- Retention rate: 100.0% (3/3 required facts preserved)
- Prediction agreement: 3/3 (classifier vs fixture expected classification)
- Oracle agreement: 3/3 (independent Python Oracle vs classifier, 3 facts checked)

## Classification counts

| Classification | Count |
| --- | ---: |
| PRESERVED | 3 |
| MISSING | 0 |
| DUPLICATED | 0 |
| REWRITTEN | 0 |
| CONFLICTED | 0 |
| EXPECTED_CLIENT_HANDLED | 0 |
| CAPTURE_INCOMPLETE | 0 |

## Facts

| Fact | Classification | Source paths | Provider paths | Expected value | Observed values | Count (observed / allowed) | Oracle | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| deep-012 | PRESERVED | $.structuredContent.a.b.c.d.required_deep | $.structuredContent.a.b.c.d.required_deep | SYNTHETIC-VALUE-012-DEEP | ["SYNTHETIC-VALUE-012-DEEP"] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.a.b.c.d.required_deep; provider-request.json:$.structuredContent.a.b.c.d.required_deep |
| empty-012 | PRESERVED | $.structuredContent.empty_val | $.structuredContent.empty_val | null | [null] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.empty_val; provider-request.json:$.structuredContent.empty_val |
| present-012 | PRESERVED | $.structuredContent.present | $.structuredContent.present | SYNTHETIC-VALUE-012-PRESENT | ["SYNTHETIC-VALUE-012-PRESENT"] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.present; provider-request.json:$.structuredContent.present |

### deep-012 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.a.b.c.d.required_deep
- Provider evidence: provider-request.json:$.structuredContent.a.b.c.d.required_deep
- Fixture SHA-256: `2eef621a6d5e15f71023dddb7413ca8da860e7f9bbcc98b9bce3e2cec3d36c2d`
- Source trace SHA-256: `600e789570a225ba31a3f616be2d9bcfe7e3423f8fb9c436cd8d05747eebba1c`
- Provider trace SHA-256: `bf98d1e4e81ac2cc21d3206053a226841f702b11be53e08bf9b6dc56db242d8d`

### empty-012 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.empty_val
- Provider evidence: provider-request.json:$.structuredContent.empty_val
- Fixture SHA-256: `2eef621a6d5e15f71023dddb7413ca8da860e7f9bbcc98b9bce3e2cec3d36c2d`
- Source trace SHA-256: `600e789570a225ba31a3f616be2d9bcfe7e3423f8fb9c436cd8d05747eebba1c`
- Provider trace SHA-256: `bf98d1e4e81ac2cc21d3206053a226841f702b11be53e08bf9b6dc56db242d8d`

### present-012 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.present
- Provider evidence: provider-request.json:$.structuredContent.present
- Fixture SHA-256: `2eef621a6d5e15f71023dddb7413ca8da860e7f9bbcc98b9bce3e2cec3d36c2d`
- Source trace SHA-256: `600e789570a225ba31a3f616be2d9bcfe7e3423f8fb9c436cd8d05747eebba1c`
- Provider trace SHA-256: `bf98d1e4e81ac2cc21d3206053a226841f702b11be53e08bf9b6dc56db242d8d`

## Hashes

- Fixture SHA-256: `2eef621a6d5e15f71023dddb7413ca8da860e7f9bbcc98b9bce3e2cec3d36c2d`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `600e789570a225ba31a3f616be2d9bcfe7e3423f8fb9c436cd8d05747eebba1c`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `bf98d1e4e81ac2cc21d3206053a226841f702b11be53e08bf9b6dc56db242d8d`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `4e4b35b56cb609135403a72b7a46daefc86f422de342b65ac7ca65b8c5b2d704`
- Analysis SHA-256 (canonical T008 classifier output): `ac80fe47fa9855186bf328c951e0037363c023ff7aebe7ebedff5efbd8b5613b`
- Envelope canonical SHA-256: `a27c60e4ceba9eb123869ca428e15745b48b0ee62ca1135a9ffa66ac4b14454c`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `63b87e0b8ed0ec3ffb68c6d473ed53e8fb4bcc9ea2e1b2c9f443e03216030242`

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
