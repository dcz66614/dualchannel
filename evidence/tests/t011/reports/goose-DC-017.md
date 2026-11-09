# DualChannel Forensic Report — DC-017 / goose

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `goose-DC-017`
- Client: goose (version 1.57.0)
- Fixture: DC-017 (category image, expected disposition MODEL_VISIBLE)
- Retention rate: 33.3% (1/3 required facts preserved)
- Prediction agreement: 3/3 (classifier vs fixture expected classification)
- Oracle agreement: 3/3 (independent Python Oracle vs classifier, 3 facts checked)

## Classification counts

| Classification | Count |
| --- | ---: |
| PRESERVED | 1 |
| MISSING | 2 |
| DUPLICATED | 0 |
| REWRITTEN | 0 |
| CONFLICTED | 0 |
| EXPECTED_CLIENT_HANDLED | 0 |
| CAPTURE_INCOMPLETE | 0 |

## Facts

| Fact | Classification | Source paths | Provider paths | Expected value | Observed values | Count (observed / allowed) | Oracle | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| hash-text-017 | MISSING | $.structuredContent.sha256 | — | ec9fb4341e26d8ad4fa4c6f5742dc40423c6eee5452ac16444e5e8c2b5c7551f | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.sha256; provider-request.json:messages[] role=tool content (inspected; no matching value) |
| image-017 | MISSING | $.content[0].data | — | ec9fb4341e26d8ad4fa4c6f5742dc40423c6eee5452ac16444e5e8c2b5c7551f | [] | 0 / 1 | AGREE | mcp-response.json:$.content[0].data; provider-request.json:messages[] role=tool content (inspected; no matching value) |
| witness-017 | PRESERVED | $.content[1].text | <text> | Image hash witness SYNTHETIC-VALUE-017-WITNESS. | ["Image hash witness SYNTHETIC-VALUE-017-WITNESS."] | 1 / 1 | AGREE | mcp-response.json:$.content[1].text; provider-request.json:messages[] role=tool content (flattened text) |

### hash-text-017 — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.sha256
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `c781a998b27cb74d801ce402b86568c29546d654c4519431ce1eaf2b5dec5974`
- Source trace SHA-256: `53cb0bc7ad0577b0d23b405597fa2ae75d82fb514c5aed05101e350a467a6a13`
- Provider trace SHA-256: `1cedc2500b3b7ac12ccea4a730849be8d54de11d62c1e1081a2a4fa8cfedb6c8`

### image-017 — MISSING

- Witness: no image block carries the expected data
- Representation: image-data; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.content[0].data
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `c781a998b27cb74d801ce402b86568c29546d654c4519431ce1eaf2b5dec5974`
- Source trace SHA-256: `53cb0bc7ad0577b0d23b405597fa2ae75d82fb514c5aed05101e350a467a6a13`
- Provider trace SHA-256: `1cedc2500b3b7ac12ccea4a730849be8d54de11d62c1e1081a2a4fa8cfedb6c8`

### witness-017 — PRESERVED

- Witness: value present in the flattened tool text
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.content[1].text
- Provider evidence: provider-request.json:messages[] role=tool content (flattened text)
- Fixture SHA-256: `c781a998b27cb74d801ce402b86568c29546d654c4519431ce1eaf2b5dec5974`
- Source trace SHA-256: `53cb0bc7ad0577b0d23b405597fa2ae75d82fb514c5aed05101e350a467a6a13`
- Provider trace SHA-256: `1cedc2500b3b7ac12ccea4a730849be8d54de11d62c1e1081a2a4fa8cfedb6c8`

## Hashes

- Fixture SHA-256: `c781a998b27cb74d801ce402b86568c29546d654c4519431ce1eaf2b5dec5974`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `53cb0bc7ad0577b0d23b405597fa2ae75d82fb514c5aed05101e350a467a6a13`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `1cedc2500b3b7ac12ccea4a730849be8d54de11d62c1e1081a2a4fa8cfedb6c8`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `db2d4aad8ca302e2bc0e7c2834f206ca12caf82043b4bb6e029fbcd54e38da65`
- Analysis SHA-256 (canonical T008 classifier output): `c47ee6e82384843a3e89a5d7b02b72023ab5f294fe970ce26434281f5ed7a7ee`
- Envelope canonical SHA-256: `5176a8cb9caf0d463e19a7b74f5fded7cc930c7334d81183fa33ce52be10bc87`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `abb9a8f51a0d4a56201f16eb78b32f1e2e05861fed7733ff464fe31a9bf3930b`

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
