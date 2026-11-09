# DualChannel Forensic Report — DC-017 / cline

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `cline-DC-017`
- Client: cline (version 3.0.74)
- Fixture: DC-017 (category image, expected disposition MODEL_VISIBLE)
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
| hash-text-017 | PRESERVED | $.structuredContent.sha256 | $.structuredContent.sha256 | ec9fb4341e26d8ad4fa4c6f5742dc40423c6eee5452ac16444e5e8c2b5c7551f | ["ec9fb4341e26d8ad4fa4c6f5742dc40423c6eee5452ac16444e5e8c2b5c7551f"] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.sha256; provider-request.json:$.structuredContent.sha256 |
| image-017 | PRESERVED | $.content[0].data | <image-block> | ec9fb4341e26d8ad4fa4c6f5742dc40423c6eee5452ac16444e5e8c2b5c7551f | ["ec9fb4341e26d8ad4fa4c6f5742dc40423c6eee5452ac16444e5e8c2b5c7551f"] | 1 / 1 | AGREE | mcp-response.json:$.content[0].data; provider-request.json:messages[] role=tool content (image block) |
| witness-017 | PRESERVED | $.content[1].text | $.content[1].text | Image hash witness SYNTHETIC-VALUE-017-WITNESS. | ["Image hash witness SYNTHETIC-VALUE-017-WITNESS."] | 1 / 1 | AGREE | mcp-response.json:$.content[1].text; provider-request.json:$.content[1].text |

### hash-text-017 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.sha256
- Provider evidence: provider-request.json:$.structuredContent.sha256
- Fixture SHA-256: `c781a998b27cb74d801ce402b86568c29546d654c4519431ce1eaf2b5dec5974`
- Source trace SHA-256: `53cb0bc7ad0577b0d23b405597fa2ae75d82fb514c5aed05101e350a467a6a13`
- Provider trace SHA-256: `07354d7d5a2f386ef33d529e8dcc2c40f7db0dff23336eb084feafae995feae8`

### image-017 — PRESERVED

- Witness: image block data SHA-256 matches the fixture
- Representation: image-data; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.content[0].data
- Provider evidence: provider-request.json:messages[] role=tool content (image block)
- Fixture SHA-256: `c781a998b27cb74d801ce402b86568c29546d654c4519431ce1eaf2b5dec5974`
- Source trace SHA-256: `53cb0bc7ad0577b0d23b405597fa2ae75d82fb514c5aed05101e350a467a6a13`
- Provider trace SHA-256: `07354d7d5a2f386ef33d529e8dcc2c40f7db0dff23336eb084feafae995feae8`

### witness-017 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.content[1].text
- Provider evidence: provider-request.json:$.content[1].text
- Fixture SHA-256: `c781a998b27cb74d801ce402b86568c29546d654c4519431ce1eaf2b5dec5974`
- Source trace SHA-256: `53cb0bc7ad0577b0d23b405597fa2ae75d82fb514c5aed05101e350a467a6a13`
- Provider trace SHA-256: `07354d7d5a2f386ef33d529e8dcc2c40f7db0dff23336eb084feafae995feae8`

## Hashes

- Fixture SHA-256: `c781a998b27cb74d801ce402b86568c29546d654c4519431ce1eaf2b5dec5974`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `53cb0bc7ad0577b0d23b405597fa2ae75d82fb514c5aed05101e350a467a6a13`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `07354d7d5a2f386ef33d529e8dcc2c40f7db0dff23336eb084feafae995feae8`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `111093b54c6621a827e32fa180d5f0e00add1de0331577038667440c02f28c0b`
- Analysis SHA-256 (canonical T008 classifier output): `e4f2a80282d3efd60045ed6f67009790acb31dedeb878be13a28ecf9d4e61357`
- Envelope canonical SHA-256: `f69c1a3e2bfc6977dc2bff8d02ca977a08c1572d7a15db1c683f2c03899b2fd4`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `2c169b53424d4586d4d4bfe486170977723717ccbaebec7d9f00877d440a61c2`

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
