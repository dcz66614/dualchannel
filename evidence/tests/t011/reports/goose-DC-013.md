# DualChannel Forensic Report — DC-013 / goose

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `goose-DC-013`
- Client: goose (version 1.57.0)
- Fixture: DC-013 (category image, expected disposition MODEL_VISIBLE)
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
| image-013 | MISSING | $.content[0].data | — | 4ff6ab670a58c14270e034e2090d9a432caa263a14e0a25785386b0c12f880b5 | [] | 0 / 1 | AGREE | mcp-response.json:$.content[0].data; provider-request.json:messages[] role=tool content (inspected; no matching value) |
| image-id-013 | MISSING | $.structuredContent.image_id | — | IMG-DC-013-A | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.image_id; provider-request.json:messages[] role=tool content (inspected; no matching value) |

### image-013 — MISSING

- Witness: no image block carries the expected data
- Representation: image-data; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.content[0].data
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `022bc061c1082c3b471d7ae3f52206583f8c31b564975069acf07c0f6b6b1d9c`
- Source trace SHA-256: `00cdcedc30d5fe325eafc9a0d21aa0fbe0313229aa34a9c0874a67951e5cdde4`
- Provider trace SHA-256: `5962a22da3e2a0a5b3c793b9ee2339c420c4abd7aedc17a4524bd8bbc9d275ec`

### image-id-013 — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.image_id
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `022bc061c1082c3b471d7ae3f52206583f8c31b564975069acf07c0f6b6b1d9c`
- Source trace SHA-256: `00cdcedc30d5fe325eafc9a0d21aa0fbe0313229aa34a9c0874a67951e5cdde4`
- Provider trace SHA-256: `5962a22da3e2a0a5b3c793b9ee2339c420c4abd7aedc17a4524bd8bbc9d275ec`

## Hashes

- Fixture SHA-256: `022bc061c1082c3b471d7ae3f52206583f8c31b564975069acf07c0f6b6b1d9c`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `00cdcedc30d5fe325eafc9a0d21aa0fbe0313229aa34a9c0874a67951e5cdde4`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `5962a22da3e2a0a5b3c793b9ee2339c420c4abd7aedc17a4524bd8bbc9d275ec`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `db7d2cfcd5793c7f56c4bd7e8f9b9ba68f8c52a2e6289a1b97c12d6bc3241048`
- Analysis SHA-256 (canonical T008 classifier output): `71351244271ca6999f85051dcff1264a963c46c49b978e6fe6a73da1ebe5e416`
- Envelope canonical SHA-256: `32109b4dfac5cd50bd64eb5b68915d1749a97118fcee251fbb324ee46a1c4186`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `08eb8226e50484f2dbae1f8c80c1995a3dcf932080244b906b0a865289ac8f6b`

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
