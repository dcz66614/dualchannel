# DualChannel Forensic Report — DC-016 / goose

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `goose-DC-016`
- Client: goose (version 1.57.0)
- Fixture: DC-016 (category image, expected disposition MODEL_VISIBLE)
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
| image-016 | MISSING | $.content[0].data | — | 692f8b52e68cac05fbc3eaac19676555f171913729e39c3d4f98c530521456a8 | [] | 0 / 1 | AGREE | mcp-response.json:$.content[0].data; provider-request.json:messages[] role=tool content (inspected; no matching value) |
| image-id-016 | MISSING | $.structuredContent.image_id | — | IMG-DC-016-A | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.image_id; provider-request.json:messages[] role=tool content (inspected; no matching value) |
| mime-016 | MISSING | $.content[0].mimeType, $.structuredContent.mime | — | image/jpeg | [] | 0 / 1 | AGREE | mcp-response.json:$.content[0].mimeType; mcp-response.json:$.structuredContent.mime; provider-request.json:messages[] role=tool content (inspected; no matching value) |

### image-016 — MISSING

- Witness: no image block carries the expected data
- Representation: image-data; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.content[0].data
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `d95ae0d8ff0e516d926478a11084a962cb21cb93cbc48238fdc78388eb77100c`
- Source trace SHA-256: `2b179d9075bbedae1234f906d1af3cf3a09a7f613adb7e091249ca197fa77480`
- Provider trace SHA-256: `e01a33d4140251c45a0e08afb8891678d7eb774dc39b8590ae141482ef86a31e`

### image-id-016 — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.image_id
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `d95ae0d8ff0e516d926478a11084a962cb21cb93cbc48238fdc78388eb77100c`
- Source trace SHA-256: `2b179d9075bbedae1234f906d1af3cf3a09a7f613adb7e091249ca197fa77480`
- Provider trace SHA-256: `e01a33d4140251c45a0e08afb8891678d7eb774dc39b8590ae141482ef86a31e`

### mime-016 — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.content[0].mimeType; mcp-response.json:$.structuredContent.mime
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `d95ae0d8ff0e516d926478a11084a962cb21cb93cbc48238fdc78388eb77100c`
- Source trace SHA-256: `2b179d9075bbedae1234f906d1af3cf3a09a7f613adb7e091249ca197fa77480`
- Provider trace SHA-256: `e01a33d4140251c45a0e08afb8891678d7eb774dc39b8590ae141482ef86a31e`

## Hashes

- Fixture SHA-256: `d95ae0d8ff0e516d926478a11084a962cb21cb93cbc48238fdc78388eb77100c`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `2b179d9075bbedae1234f906d1af3cf3a09a7f613adb7e091249ca197fa77480`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `e01a33d4140251c45a0e08afb8891678d7eb774dc39b8590ae141482ef86a31e`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `da0edf2d3703eaf3e927fc3a17a0b5f1d6932a567bc961f5c32184985eeea5e2`
- Analysis SHA-256 (canonical T008 classifier output): `846c675b8529de276ee8adc8a4ad87f6279e4065f32269a71429ede8b0434299`
- Envelope canonical SHA-256: `2ab36bbbe9e32e1010d0280dfa2e1e1b70a133a453f709d67ef31e3724a40898`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `a549a4da3dc1c9fb1f7efee97080b034a5a7a805c5bf424f1c8ace3e99c4d324`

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
