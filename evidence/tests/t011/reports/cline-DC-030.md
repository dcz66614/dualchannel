# DualChannel Forensic Report — DC-030 / cline

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `cline-DC-030`
- Client: cline (version 3.0.74)
- Fixture: DC-030 (category error, expected disposition MODEL_VISIBLE)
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
| code-030 | PRESERVED | $.error.code | <text> | -32601 | [-32601] | 1 / 1 | AGREE | mcp-response.json:$.error.code; provider-request.json:messages[] role=tool content (flattened text) |
| message-030 | PRESERVED | $.error.message | <text> | Method not found | ["Method not found"] | 1 / 1 | AGREE | mcp-response.json:$.error.message; provider-request.json:messages[] role=tool content (flattened text) |

### code-030 — PRESERVED

- Witness: value present in the flattened tool text
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.error.code
- Provider evidence: provider-request.json:messages[] role=tool content (flattened text)
- Fixture SHA-256: `d3fa0cf3685eb60827988313680081f8a76d10d9bad8b15bc4d42368668dece7`
- Source trace SHA-256: `2ae9da9d60951eaff0671d7577f81042c393106c8cc46872eb299ccde9ce6de8`
- Provider trace SHA-256: `2918d013be06204cabd1ec6131937de257abc472d2deab12f2eb92cdb6fdec7c`

### message-030 — PRESERVED

- Witness: value present in the flattened tool text
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.error.message
- Provider evidence: provider-request.json:messages[] role=tool content (flattened text)
- Fixture SHA-256: `d3fa0cf3685eb60827988313680081f8a76d10d9bad8b15bc4d42368668dece7`
- Source trace SHA-256: `2ae9da9d60951eaff0671d7577f81042c393106c8cc46872eb299ccde9ce6de8`
- Provider trace SHA-256: `2918d013be06204cabd1ec6131937de257abc472d2deab12f2eb92cdb6fdec7c`

## Hashes

- Fixture SHA-256: `d3fa0cf3685eb60827988313680081f8a76d10d9bad8b15bc4d42368668dece7`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `2ae9da9d60951eaff0671d7577f81042c393106c8cc46872eb299ccde9ce6de8`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `2918d013be06204cabd1ec6131937de257abc472d2deab12f2eb92cdb6fdec7c`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `6ddb914e3442f4631879dc2659327359d1a514e15d7d02f9b5c9f00f02ab12b6`
- Analysis SHA-256 (canonical T008 classifier output): `7f5e1b0319d971331fc0416229c88953d8948c170413873bebf3b28688b7d657`
- Envelope canonical SHA-256: `efd581b8aeb737569451ccea8a089c7c680b9353fac66f6e2e02c0cf6a1e15b7`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `b7dbf583648899727390d40b670e0afbf0990bb7cf00cf7f7f1c87981f55c32f`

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
