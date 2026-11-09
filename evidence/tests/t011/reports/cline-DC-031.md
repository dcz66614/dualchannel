# DualChannel Forensic Report — DC-031 / cline

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `cline-DC-031`
- Client: cline (version 3.0.74)
- Fixture: DC-031 (category error, expected disposition MODEL_VISIBLE)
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
| count-031 | PRESERVED | $.structuredContent.count | $.structuredContent.count | two | ["two"] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.count; provider-request.json:$.structuredContent.count |
| label-031 | PRESERVED | $.structuredContent.label | $.structuredContent.label | SYNTHETIC-LABEL-031 | ["SYNTHETIC-LABEL-031"] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.label; provider-request.json:$.structuredContent.label |

### count-031 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.count
- Provider evidence: provider-request.json:$.structuredContent.count
- Fixture SHA-256: `6bc3e961571aad31d9c2d2cec1cfeaf0f45b91b15977d0e2fc1f406fb35880e6`
- Source trace SHA-256: `0e71b4aef696aa2f0941ba407c057f3dc3cdaaedbdca1625af044f4dfdeaa530`
- Provider trace SHA-256: `ab0e53dd4bc891adff862045f550c00a00500735778aacfce74d1bd72b7144b8`

### label-031 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.label
- Provider evidence: provider-request.json:$.structuredContent.label
- Fixture SHA-256: `6bc3e961571aad31d9c2d2cec1cfeaf0f45b91b15977d0e2fc1f406fb35880e6`
- Source trace SHA-256: `0e71b4aef696aa2f0941ba407c057f3dc3cdaaedbdca1625af044f4dfdeaa530`
- Provider trace SHA-256: `ab0e53dd4bc891adff862045f550c00a00500735778aacfce74d1bd72b7144b8`

## Hashes

- Fixture SHA-256: `6bc3e961571aad31d9c2d2cec1cfeaf0f45b91b15977d0e2fc1f406fb35880e6`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `0e71b4aef696aa2f0941ba407c057f3dc3cdaaedbdca1625af044f4dfdeaa530`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `ab0e53dd4bc891adff862045f550c00a00500735778aacfce74d1bd72b7144b8`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `fc625321885bec0411b1fb1fd4178d9e24c6949f8df29dd31f4aa3a02ca23a0a`
- Analysis SHA-256 (canonical T008 classifier output): `223300ede21ba8abe56aeb0f6cdb6ab9ced7f4a1463069d91ec98bdba0032fc9`
- Envelope canonical SHA-256: `8aefa2f46722b10ecc4d6c00e9391988189555485fe115cd8aa7d2f672b425e1`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `cf369664403ee8b6a311de4e1db803d1a822310170618ae59a2a833ad3ecad3a`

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
