# DualChannel Forensic Report — DC-011 / cline

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `cline-DC-011`
- Client: cline (version 3.0.74)
- Fixture: DC-011 (category nested-json, expected disposition MODEL_VISIBLE)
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
| cafe-011 | PRESERVED | $.structuredContent.nested.café | $.structuredContent.nested.café | SYNTHETIC-VALUE-011-CAFE | ["SYNTHETIC-VALUE-011-CAFE"] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.nested.café; provider-request.json:$.structuredContent.nested.café |
| emoji-011 | PRESERVED | $.structuredContent.emoji🎉 | $.structuredContent.emoji🎉 | SYNTHETIC-VALUE-011-EMOJI | ["SYNTHETIC-VALUE-011-EMOJI"] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.emoji🎉; provider-request.json:$.structuredContent.emoji🎉 |
| key-011 | PRESERVED | $.structuredContent.合成键 | $.structuredContent.合成键 | SYNTHETIC-VALUE-011-KEY | ["SYNTHETIC-VALUE-011-KEY"] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.合成键; provider-request.json:$.structuredContent.合成键 |

### cafe-011 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.nested.café
- Provider evidence: provider-request.json:$.structuredContent.nested.café
- Fixture SHA-256: `4db7f8ad55f9f5d6417c562add695ef7dd5340c231b09936e05e0a5e471e84d3`
- Source trace SHA-256: `789afdd144dbba4a00cdb53b95ad2efd0ec49e644e4a24c4df582b2cab4d422b`
- Provider trace SHA-256: `65b3ee2632e3099a433eadfcc60371f8b7b57b13fd54ee3f99beaab3c0eafe5a`

### emoji-011 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.emoji🎉
- Provider evidence: provider-request.json:$.structuredContent.emoji🎉
- Fixture SHA-256: `4db7f8ad55f9f5d6417c562add695ef7dd5340c231b09936e05e0a5e471e84d3`
- Source trace SHA-256: `789afdd144dbba4a00cdb53b95ad2efd0ec49e644e4a24c4df582b2cab4d422b`
- Provider trace SHA-256: `65b3ee2632e3099a433eadfcc60371f8b7b57b13fd54ee3f99beaab3c0eafe5a`

### key-011 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.合成键
- Provider evidence: provider-request.json:$.structuredContent.合成键
- Fixture SHA-256: `4db7f8ad55f9f5d6417c562add695ef7dd5340c231b09936e05e0a5e471e84d3`
- Source trace SHA-256: `789afdd144dbba4a00cdb53b95ad2efd0ec49e644e4a24c4df582b2cab4d422b`
- Provider trace SHA-256: `65b3ee2632e3099a433eadfcc60371f8b7b57b13fd54ee3f99beaab3c0eafe5a`

## Hashes

- Fixture SHA-256: `4db7f8ad55f9f5d6417c562add695ef7dd5340c231b09936e05e0a5e471e84d3`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `789afdd144dbba4a00cdb53b95ad2efd0ec49e644e4a24c4df582b2cab4d422b`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `65b3ee2632e3099a433eadfcc60371f8b7b57b13fd54ee3f99beaab3c0eafe5a`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `336aa47697c5bda37ba6a844d3fe709da94dda9774e4794a5325eb3690da3565`
- Analysis SHA-256 (canonical T008 classifier output): `359314f4534079f3b6e594f3cd95011e28d497b31f61f710e74bb3bae89790af`
- Envelope canonical SHA-256: `661747cb35fd08f3e747fb4806afa617c2f2ec472e27dde40996d16e6079b556`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `0a5c1b201289d04708792e3ea4ed1aab9b43ba9ef12641c14b3059aba4c4c852`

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
