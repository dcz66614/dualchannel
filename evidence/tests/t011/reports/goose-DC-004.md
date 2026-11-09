# DualChannel Forensic Report — DC-004 / goose

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `goose-DC-004`
- Client: goose (version 1.57.0)
- Fixture: DC-004 (category text, expected disposition MODEL_VISIBLE)
- Retention rate: 100.0% (1/1 required facts preserved)
- Prediction agreement: 2/2 (classifier vs fixture expected classification)
- Oracle agreement: 2/2 (independent Python Oracle vs classifier, 2 facts checked)

## Classification counts

| Classification | Count |
| --- | ---: |
| PRESERVED | 1 |
| MISSING | 1 |
| DUPLICATED | 0 |
| REWRITTEN | 0 |
| CONFLICTED | 0 |
| EXPECTED_CLIENT_HANDLED | 0 |
| CAPTURE_INCOMPLETE | 0 |

## Facts

| Fact | Classification | Source paths | Provider paths | Expected value | Observed values | Count (observed / allowed) | Oracle | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| audience-004 | MISSING | $.content[0].annotations.audience[0] | — | user | [] | 0 / 1 | AGREE | mcp-response.json:$.content[0].annotations.audience[0]; provider-request.json:messages[] role=tool content (inspected; no matching value) |
| marker-004 | PRESERVED | $.content[1].text | <text> | Empty-block marker: SYNTHETIC-VALUE-004-MARKER. | ["Empty-block marker: SYNTHETIC-VALUE-004-MARKER."] | 1 / 1 | AGREE | mcp-response.json:$.content[1].text; provider-request.json:messages[] role=tool content (flattened text) |

### audience-004 — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.content[0].annotations.audience[0]
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `3efcf679fb4f2bc4a501808fd84d7ca28671c86432d272e743a31c08d508905f`
- Source trace SHA-256: `121a053aedd8a3a48a6249392eb1b56e6b0c32f1cc45186eb59a3c32095ff6c8`
- Provider trace SHA-256: `8a7c7e9b5f226d90391cc3f79b3ce649c5692dba6a28487835e4004eb9136723`

### marker-004 — PRESERVED

- Witness: value present in the flattened tool text
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.content[1].text
- Provider evidence: provider-request.json:messages[] role=tool content (flattened text)
- Fixture SHA-256: `3efcf679fb4f2bc4a501808fd84d7ca28671c86432d272e743a31c08d508905f`
- Source trace SHA-256: `121a053aedd8a3a48a6249392eb1b56e6b0c32f1cc45186eb59a3c32095ff6c8`
- Provider trace SHA-256: `8a7c7e9b5f226d90391cc3f79b3ce649c5692dba6a28487835e4004eb9136723`

## Hashes

- Fixture SHA-256: `3efcf679fb4f2bc4a501808fd84d7ca28671c86432d272e743a31c08d508905f`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `121a053aedd8a3a48a6249392eb1b56e6b0c32f1cc45186eb59a3c32095ff6c8`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `8a7c7e9b5f226d90391cc3f79b3ce649c5692dba6a28487835e4004eb9136723`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `db9fd52789aaeb0bdda0eb768242a5c363263f1f7bb794afe72b2ca9af1f920f`
- Analysis SHA-256 (canonical T008 classifier output): `f2aefdc620414edc6e021396ade4550199db004ad789164f567a02c9733fc81d`
- Envelope canonical SHA-256: `9cbc941fcbe94f9ad5dc1017be03b273ce04c4bda28c0ba096abbfa3702a5870`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `251fc355662668975c399e65080114e7e32b0efe2f93c72a23baa4d1daef02cd`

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
