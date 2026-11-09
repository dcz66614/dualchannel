# DualChannel Forensic Report — DC-032 / goose

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `goose-DC-032`
- Client: goose (version 1.57.0)
- Fixture: DC-032 (category error, expected disposition MODEL_VISIBLE)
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
| code-032 | PRESERVED | $.error.code | <text> | -32000 | [-32000] | 1 / 1 | AGREE | mcp-response.json:$.error.code; provider-request.json:messages[] role=tool content (flattened text) |
| message-032 | PRESERVED | $.error.message | <text> | Timeout | ["Timeout"] | 1 / 1 | AGREE | mcp-response.json:$.error.message; provider-request.json:messages[] role=tool content (flattened text) |

### code-032 — PRESERVED

- Witness: value present in the flattened tool text
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.error.code
- Provider evidence: provider-request.json:messages[] role=tool content (flattened text)
- Fixture SHA-256: `ab8dc15742ff59b6a60bd81e021d286728e0a4cdcba46cf6d1b3974a79ddc3c3`
- Source trace SHA-256: `5507bb27ba6760b102c846ce501244e3ff6c6ed603102fa8fd6d7676135d4748`
- Provider trace SHA-256: `93662c885a27c3ca0c0f8c3c35e0dd4cf3ea1333199fab783eb453413b1cbb0a`

### message-032 — PRESERVED

- Witness: value present in the flattened tool text
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.error.message
- Provider evidence: provider-request.json:messages[] role=tool content (flattened text)
- Fixture SHA-256: `ab8dc15742ff59b6a60bd81e021d286728e0a4cdcba46cf6d1b3974a79ddc3c3`
- Source trace SHA-256: `5507bb27ba6760b102c846ce501244e3ff6c6ed603102fa8fd6d7676135d4748`
- Provider trace SHA-256: `93662c885a27c3ca0c0f8c3c35e0dd4cf3ea1333199fab783eb453413b1cbb0a`

## Hashes

- Fixture SHA-256: `ab8dc15742ff59b6a60bd81e021d286728e0a4cdcba46cf6d1b3974a79ddc3c3`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `5507bb27ba6760b102c846ce501244e3ff6c6ed603102fa8fd6d7676135d4748`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `93662c885a27c3ca0c0f8c3c35e0dd4cf3ea1333199fab783eb453413b1cbb0a`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `7e3b68bcc44fc62c6c620894ce76c8910bd2d8e15f1d9699640d8d9cdb7c5d20`
- Analysis SHA-256 (canonical T008 classifier output): `39b80a075aec272f5cd440118354c1ba8120925603468ecc6479318ddb229b08`
- Envelope canonical SHA-256: `74a2b3d4a432884945e937113c793667b53a60fec7af083341d4b076aa87cd8f`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `9719466b0edead2dd457a5d34bfef2f2c3f09bd2ab38554744bfe7c58f99588a`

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
