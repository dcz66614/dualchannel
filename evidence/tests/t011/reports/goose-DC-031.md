# DualChannel Forensic Report — DC-031 / goose

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `goose-DC-031`
- Client: goose (version 1.57.0)
- Fixture: DC-031 (category error, expected disposition MODEL_VISIBLE)
- Retention rate: 0.0% (0/2 required facts preserved)
- Prediction agreement: 2/2 (classifier vs fixture expected classification)
- Oracle agreement: 2/2 (independent Python Oracle vs classifier, 2 facts checked)

## Classification counts

| Classification | Count |
| --- | ---: |
| PRESERVED | 0 |
| MISSING | 2 |
| DUPLICATED | 0 |
| REWRITTEN | 0 |
| CONFLICTED | 0 |
| EXPECTED_CLIENT_HANDLED | 0 |
| CAPTURE_INCOMPLETE | 0 |

## Facts

| Fact | Classification | Source paths | Provider paths | Expected value | Observed values | Count (observed / allowed) | Oracle | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| count-031 | MISSING | $.structuredContent.count | — | two | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.count; provider-request.json:messages[] role=tool content (inspected; no matching value) |
| label-031 | MISSING | $.structuredContent.label | — | SYNTHETIC-LABEL-031 | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.label; provider-request.json:messages[] role=tool content (inspected; no matching value) |

### count-031 — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.count
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `6bc3e961571aad31d9c2d2cec1cfeaf0f45b91b15977d0e2fc1f406fb35880e6`
- Source trace SHA-256: `0e71b4aef696aa2f0941ba407c057f3dc3cdaaedbdca1625af044f4dfdeaa530`
- Provider trace SHA-256: `59a31a9e35158685d7f2747e7cb64f5be88478453cb12aa7df0e3daab1597d3c`

### label-031 — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.label
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `6bc3e961571aad31d9c2d2cec1cfeaf0f45b91b15977d0e2fc1f406fb35880e6`
- Source trace SHA-256: `0e71b4aef696aa2f0941ba407c057f3dc3cdaaedbdca1625af044f4dfdeaa530`
- Provider trace SHA-256: `59a31a9e35158685d7f2747e7cb64f5be88478453cb12aa7df0e3daab1597d3c`

## Hashes

- Fixture SHA-256: `6bc3e961571aad31d9c2d2cec1cfeaf0f45b91b15977d0e2fc1f406fb35880e6`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `0e71b4aef696aa2f0941ba407c057f3dc3cdaaedbdca1625af044f4dfdeaa530`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `59a31a9e35158685d7f2747e7cb64f5be88478453cb12aa7df0e3daab1597d3c`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `82b1f25b9faf4990118fc232f96100d05f2bc035d208ec543719532bfc19d01d`
- Analysis SHA-256 (canonical T008 classifier output): `86f136faed58c4cb7f5c9150f43e8420075e57fd8661ba531ff89bb35f3fd4a0`
- Envelope canonical SHA-256: `b78f318af8c4c88b9d56a582334d5fe817171ff333cc98bd1f3036feb712a488`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `8028334a16f9289a2d87056d6553b1c4b926c29c93c5dfbf233c893371f38b81`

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
