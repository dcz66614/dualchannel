# DualChannel Forensic Report — DC-013 / cline

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `cline-DC-013`
- Client: cline (version 3.0.74)
- Fixture: DC-013 (category image, expected disposition MODEL_VISIBLE)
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
| image-013 | PRESERVED | $.content[0].data | <image-block> | 4ff6ab670a58c14270e034e2090d9a432caa263a14e0a25785386b0c12f880b5 | ["4ff6ab670a58c14270e034e2090d9a432caa263a14e0a25785386b0c12f880b5"] | 1 / 1 | AGREE | mcp-response.json:$.content[0].data; provider-request.json:messages[] role=tool content (image block) |
| image-id-013 | PRESERVED | $.structuredContent.image_id | $.structuredContent.image_id | IMG-DC-013-A | ["IMG-DC-013-A"] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.image_id; provider-request.json:$.structuredContent.image_id |

### image-013 — PRESERVED

- Witness: image block data SHA-256 matches the fixture
- Representation: image-data; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.content[0].data
- Provider evidence: provider-request.json:messages[] role=tool content (image block)
- Fixture SHA-256: `022bc061c1082c3b471d7ae3f52206583f8c31b564975069acf07c0f6b6b1d9c`
- Source trace SHA-256: `00cdcedc30d5fe325eafc9a0d21aa0fbe0313229aa34a9c0874a67951e5cdde4`
- Provider trace SHA-256: `1bfff2a8be6e0e0632c270c9de4db98591142b0d2dc3d50e2355b18becd6c807`

### image-id-013 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.image_id
- Provider evidence: provider-request.json:$.structuredContent.image_id
- Fixture SHA-256: `022bc061c1082c3b471d7ae3f52206583f8c31b564975069acf07c0f6b6b1d9c`
- Source trace SHA-256: `00cdcedc30d5fe325eafc9a0d21aa0fbe0313229aa34a9c0874a67951e5cdde4`
- Provider trace SHA-256: `1bfff2a8be6e0e0632c270c9de4db98591142b0d2dc3d50e2355b18becd6c807`

## Hashes

- Fixture SHA-256: `022bc061c1082c3b471d7ae3f52206583f8c31b564975069acf07c0f6b6b1d9c`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `00cdcedc30d5fe325eafc9a0d21aa0fbe0313229aa34a9c0874a67951e5cdde4`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `1bfff2a8be6e0e0632c270c9de4db98591142b0d2dc3d50e2355b18becd6c807`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `231314558524275110a94ba242c7ed2bf4c57817b071b9fcf3a59810ed1256d4`
- Analysis SHA-256 (canonical T008 classifier output): `447f28b9dc27b4856002ce88e3e9ede56947f5f5bfa4a3546154a732c47eb069`
- Envelope canonical SHA-256: `a2376c7fb8573ef23b7d6978b92d277ed23c411c142f7efd86c0db318e0847c1`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `5312f6e53aef232c3bc0d04e9a2d87b52710a19e154e7d7a9fe8e87b86e68e75`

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
