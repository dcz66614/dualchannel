# DualChannel Forensic Report — DC-008 / goose

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `goose-DC-008`
- Client: goose (version 1.57.0)
- Fixture: DC-008 (category nested-json, expected disposition MODEL_VISIBLE)
- Retention rate: 0.0% (0/3 required facts preserved)
- Prediction agreement: 3/3 (classifier vs fixture expected classification)
- Oracle agreement: 3/3 (independent Python Oracle vs classifier, 3 facts checked)

## Classification counts

| Classification | Count |
| --- | ---: |
| PRESERVED | 0 |
| MISSING | 3 |
| DUPLICATED | 0 |
| REWRITTEN | 0 |
| CONFLICTED | 0 |
| EXPECTED_CLIENT_HANDLED | 0 |
| CAPTURE_INCOMPLETE | 0 |

## Facts

| Fact | Classification | Source paths | Provider paths | Expected value | Observed values | Count (observed / allowed) | Oracle | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| group-008-a | MISSING | $.structuredContent.groups[0].name | — | SYNTHETIC-GROUP-008-A | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.groups[0].name; provider-request.json:messages[] role=tool content (inspected; no matching value) |
| tag-008-m1 | MISSING | $.structuredContent.groups[0].members[0].tag | — | SYNTHETIC-TAG-008-M1 | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.groups[0].members[0].tag; provider-request.json:messages[] role=tool content (inspected; no matching value) |
| tag-008-m2 | MISSING | $.structuredContent.groups[0].members[1].tag | — | SYNTHETIC-TAG-008-M2 | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.groups[0].members[1].tag; provider-request.json:messages[] role=tool content (inspected; no matching value) |

### group-008-a — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.groups[0].name
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `0a253495b672fc77b44ebcb7169c258d00e88f49c99a5e6be6cc33db88c6e822`
- Source trace SHA-256: `5595ee93e1cf7a6c9a837664c69661d416eb1e8c466450d43aafe470908e9942`
- Provider trace SHA-256: `04a8177300d4b0823eb8e664ea728e480b171b23905f0e5ca9108af7757b0ab8`

### tag-008-m1 — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.groups[0].members[0].tag
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `0a253495b672fc77b44ebcb7169c258d00e88f49c99a5e6be6cc33db88c6e822`
- Source trace SHA-256: `5595ee93e1cf7a6c9a837664c69661d416eb1e8c466450d43aafe470908e9942`
- Provider trace SHA-256: `04a8177300d4b0823eb8e664ea728e480b171b23905f0e5ca9108af7757b0ab8`

### tag-008-m2 — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.groups[0].members[1].tag
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `0a253495b672fc77b44ebcb7169c258d00e88f49c99a5e6be6cc33db88c6e822`
- Source trace SHA-256: `5595ee93e1cf7a6c9a837664c69661d416eb1e8c466450d43aafe470908e9942`
- Provider trace SHA-256: `04a8177300d4b0823eb8e664ea728e480b171b23905f0e5ca9108af7757b0ab8`

## Hashes

- Fixture SHA-256: `0a253495b672fc77b44ebcb7169c258d00e88f49c99a5e6be6cc33db88c6e822`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `5595ee93e1cf7a6c9a837664c69661d416eb1e8c466450d43aafe470908e9942`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `04a8177300d4b0823eb8e664ea728e480b171b23905f0e5ca9108af7757b0ab8`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `66a14d4884866e92570b78a3d7aec7cf2cd9ff4fc4520c6824944341a97a3354`
- Analysis SHA-256 (canonical T008 classifier output): `9ced987c16683b5283d11c9d6e2d36a7500630afcd534fa106968a4a1e31033c`
- Envelope canonical SHA-256: `0035602929f5b9518b168579cbddd48bc50f3b723469468dbffb76c2f05976ff`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `a627ffc00a9e6278c34555a18d462b567c812180a9e005be539f8e21df1c47e2`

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
