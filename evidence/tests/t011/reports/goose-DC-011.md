# DualChannel Forensic Report — DC-011 / goose

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `goose-DC-011`
- Client: goose (version 1.57.0)
- Fixture: DC-011 (category nested-json, expected disposition MODEL_VISIBLE)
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
| cafe-011 | MISSING | $.structuredContent.nested.café | — | SYNTHETIC-VALUE-011-CAFE | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.nested.café; provider-request.json:messages[] role=tool content (inspected; no matching value) |
| emoji-011 | MISSING | $.structuredContent.emoji🎉 | — | SYNTHETIC-VALUE-011-EMOJI | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.emoji🎉; provider-request.json:messages[] role=tool content (inspected; no matching value) |
| key-011 | MISSING | $.structuredContent.合成键 | — | SYNTHETIC-VALUE-011-KEY | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.合成键; provider-request.json:messages[] role=tool content (inspected; no matching value) |

### cafe-011 — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.nested.café
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `4db7f8ad55f9f5d6417c562add695ef7dd5340c231b09936e05e0a5e471e84d3`
- Source trace SHA-256: `789afdd144dbba4a00cdb53b95ad2efd0ec49e644e4a24c4df582b2cab4d422b`
- Provider trace SHA-256: `5c9a118a5adba72f9f9848a78c6359a293a5df39beedf3d0dbbb9984d79d4f76`

### emoji-011 — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.emoji🎉
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `4db7f8ad55f9f5d6417c562add695ef7dd5340c231b09936e05e0a5e471e84d3`
- Source trace SHA-256: `789afdd144dbba4a00cdb53b95ad2efd0ec49e644e4a24c4df582b2cab4d422b`
- Provider trace SHA-256: `5c9a118a5adba72f9f9848a78c6359a293a5df39beedf3d0dbbb9984d79d4f76`

### key-011 — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.合成键
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `4db7f8ad55f9f5d6417c562add695ef7dd5340c231b09936e05e0a5e471e84d3`
- Source trace SHA-256: `789afdd144dbba4a00cdb53b95ad2efd0ec49e644e4a24c4df582b2cab4d422b`
- Provider trace SHA-256: `5c9a118a5adba72f9f9848a78c6359a293a5df39beedf3d0dbbb9984d79d4f76`

## Hashes

- Fixture SHA-256: `4db7f8ad55f9f5d6417c562add695ef7dd5340c231b09936e05e0a5e471e84d3`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `789afdd144dbba4a00cdb53b95ad2efd0ec49e644e4a24c4df582b2cab4d422b`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `5c9a118a5adba72f9f9848a78c6359a293a5df39beedf3d0dbbb9984d79d4f76`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `d7b661dc1ac6aef145e7d96afb499b50c2ad90180c5a54864873ad3bd2d1fe97`
- Analysis SHA-256 (canonical T008 classifier output): `b9d8aa6c3a2a692cc2cb927d36e9272eff1008c7cf8e3fbef544af3434020e4c`
- Envelope canonical SHA-256: `241ecb6393a4625bc7f13d48b7d97c5711ec10bcbced46c245d3fd9291ed0208`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `24b147eb86cebea230a562ad04ed3b6e29512e0119121a2d7a9bd4c6ba7e8892`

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
