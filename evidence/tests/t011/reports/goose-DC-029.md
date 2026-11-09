# DualChannel Forensic Report — DC-029 / goose

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `goose-DC-029`
- Client: goose (version 1.57.0)
- Fixture: DC-029 (category error, expected disposition MODEL_VISIBLE)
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
| code-029 | PRESERVED | $.error.code | <text> | -32602 | [-32602] | 1 / 1 | AGREE | mcp-response.json:$.error.code; provider-request.json:messages[] role=tool content (flattened text) |
| message-029 | PRESERVED | $.error.message | <text> | Invalid params | ["Invalid params"] | 1 / 1 | AGREE | mcp-response.json:$.error.message; provider-request.json:messages[] role=tool content (flattened text) |

### code-029 — PRESERVED

- Witness: value present in the flattened tool text
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.error.code
- Provider evidence: provider-request.json:messages[] role=tool content (flattened text)
- Fixture SHA-256: `7dc2fabdfc5ea74bfb60b962e3b17b88a50c78a74907082e9282b033572353f8`
- Source trace SHA-256: `dc5351880797725c2a7716126f126fc7649a242ff671b12ea5c6e4cbee30f4ff`
- Provider trace SHA-256: `cdfee604384303d21add97c1897aadff94da3024034b2e30f6ba33b778962b0d`

### message-029 — PRESERVED

- Witness: value present in the flattened tool text
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.error.message
- Provider evidence: provider-request.json:messages[] role=tool content (flattened text)
- Fixture SHA-256: `7dc2fabdfc5ea74bfb60b962e3b17b88a50c78a74907082e9282b033572353f8`
- Source trace SHA-256: `dc5351880797725c2a7716126f126fc7649a242ff671b12ea5c6e4cbee30f4ff`
- Provider trace SHA-256: `cdfee604384303d21add97c1897aadff94da3024034b2e30f6ba33b778962b0d`

## Hashes

- Fixture SHA-256: `7dc2fabdfc5ea74bfb60b962e3b17b88a50c78a74907082e9282b033572353f8`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `dc5351880797725c2a7716126f126fc7649a242ff671b12ea5c6e4cbee30f4ff`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `cdfee604384303d21add97c1897aadff94da3024034b2e30f6ba33b778962b0d`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `8d4e710f5fab71e72cdfe828504da5b207c65183aa2150c81f2c2e93b6fc0e43`
- Analysis SHA-256 (canonical T008 classifier output): `316777505668db401e4279ffd908230cbd91db8d9bc41ce2e97cbb18137022dc`
- Envelope canonical SHA-256: `47ebf5efba210844a0d17a0fb140f9c80cb579dd19fa035ba4c4322e418b6c67`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `bf1955961b2c84cbc2ba536a0e1ff8743382592859a0ade646eb45a62ef0b0e6`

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
