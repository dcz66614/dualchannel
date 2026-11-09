# DualChannel Forensic Report — DC-008 / cline

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `cline-DC-008`
- Client: cline (version 3.0.74)
- Fixture: DC-008 (category nested-json, expected disposition MODEL_VISIBLE)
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
| group-008-a | PRESERVED | $.structuredContent.groups[0].name | $.structuredContent.groups[0].name | SYNTHETIC-GROUP-008-A | ["SYNTHETIC-GROUP-008-A"] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.groups[0].name; provider-request.json:$.structuredContent.groups[0].name |
| tag-008-m1 | PRESERVED | $.structuredContent.groups[0].members[0].tag | $.structuredContent.groups[0].members[0].tag | SYNTHETIC-TAG-008-M1 | ["SYNTHETIC-TAG-008-M1"] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.groups[0].members[0].tag; provider-request.json:$.structuredContent.groups[0].members[0].tag |
| tag-008-m2 | PRESERVED | $.structuredContent.groups[0].members[1].tag | $.structuredContent.groups[0].members[1].tag | SYNTHETIC-TAG-008-M2 | ["SYNTHETIC-TAG-008-M2"] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.groups[0].members[1].tag; provider-request.json:$.structuredContent.groups[0].members[1].tag |

### group-008-a — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.groups[0].name
- Provider evidence: provider-request.json:$.structuredContent.groups[0].name
- Fixture SHA-256: `0a253495b672fc77b44ebcb7169c258d00e88f49c99a5e6be6cc33db88c6e822`
- Source trace SHA-256: `5595ee93e1cf7a6c9a837664c69661d416eb1e8c466450d43aafe470908e9942`
- Provider trace SHA-256: `02aee013bcc13e4c0746886b99174f93f1e1c04ffde78d1a31f6cca673367bc4`

### tag-008-m1 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.groups[0].members[0].tag
- Provider evidence: provider-request.json:$.structuredContent.groups[0].members[0].tag
- Fixture SHA-256: `0a253495b672fc77b44ebcb7169c258d00e88f49c99a5e6be6cc33db88c6e822`
- Source trace SHA-256: `5595ee93e1cf7a6c9a837664c69661d416eb1e8c466450d43aafe470908e9942`
- Provider trace SHA-256: `02aee013bcc13e4c0746886b99174f93f1e1c04ffde78d1a31f6cca673367bc4`

### tag-008-m2 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.groups[0].members[1].tag
- Provider evidence: provider-request.json:$.structuredContent.groups[0].members[1].tag
- Fixture SHA-256: `0a253495b672fc77b44ebcb7169c258d00e88f49c99a5e6be6cc33db88c6e822`
- Source trace SHA-256: `5595ee93e1cf7a6c9a837664c69661d416eb1e8c466450d43aafe470908e9942`
- Provider trace SHA-256: `02aee013bcc13e4c0746886b99174f93f1e1c04ffde78d1a31f6cca673367bc4`

## Hashes

- Fixture SHA-256: `0a253495b672fc77b44ebcb7169c258d00e88f49c99a5e6be6cc33db88c6e822`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `5595ee93e1cf7a6c9a837664c69661d416eb1e8c466450d43aafe470908e9942`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `02aee013bcc13e4c0746886b99174f93f1e1c04ffde78d1a31f6cca673367bc4`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `5b015d0e738aae9a650f16318351d48b9b9f7e50d010401171d7cd379cdae43e`
- Analysis SHA-256 (canonical T008 classifier output): `40c58895ce0cac62683a313aeb6ff5bb9588b52c6b3b836ddeb5e55c12398203`
- Envelope canonical SHA-256: `3d013ebd2e7a13bfd209396839d27cb92c1d900aa5f16cb546afc557ed8deb68`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `797c3c6a9374acd9a28040da1ecbfe0520dfb9b4b4fcdb10102fbc6f78fcae4e`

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
