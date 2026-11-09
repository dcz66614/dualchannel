# DualChannel Forensic Report — DC-016 / cline

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `cline-DC-016`
- Client: cline (version 3.0.74)
- Fixture: DC-016 (category image, expected disposition MODEL_VISIBLE)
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
| image-016 | PRESERVED | $.content[0].data | <image-block> | 692f8b52e68cac05fbc3eaac19676555f171913729e39c3d4f98c530521456a8 | ["692f8b52e68cac05fbc3eaac19676555f171913729e39c3d4f98c530521456a8"] | 1 / 1 | AGREE | mcp-response.json:$.content[0].data; provider-request.json:messages[] role=tool content (image block) |
| image-id-016 | PRESERVED | $.structuredContent.image_id | $.structuredContent.image_id | IMG-DC-016-A | ["IMG-DC-016-A"] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.image_id; provider-request.json:$.structuredContent.image_id |
| mime-016 | PRESERVED | $.content[0].mimeType, $.structuredContent.mime | $.content[0].mimeType, $.structuredContent.mime | image/jpeg | ["image/jpeg"] | 2 / 2 | AGREE | mcp-response.json:$.content[0].mimeType; mcp-response.json:$.structuredContent.mime; provider-request.json:$.content[0].mimeType; provider-request.json:$.structuredContent.mime |

### image-016 — PRESERVED

- Witness: image block data SHA-256 matches the fixture
- Representation: image-data; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.content[0].data
- Provider evidence: provider-request.json:messages[] role=tool content (image block)
- Fixture SHA-256: `d95ae0d8ff0e516d926478a11084a962cb21cb93cbc48238fdc78388eb77100c`
- Source trace SHA-256: `2b179d9075bbedae1234f906d1af3cf3a09a7f613adb7e091249ca197fa77480`
- Provider trace SHA-256: `cb2c7c6a4ba451bd1411b66fcff0feb7c383540a4e728c3ca1c917e72eeffd33`

### image-id-016 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.image_id
- Provider evidence: provider-request.json:$.structuredContent.image_id
- Fixture SHA-256: `d95ae0d8ff0e516d926478a11084a962cb21cb93cbc48238fdc78388eb77100c`
- Source trace SHA-256: `2b179d9075bbedae1234f906d1af3cf3a09a7f613adb7e091249ca197fa77480`
- Provider trace SHA-256: `cb2c7c6a4ba451bd1411b66fcff0feb7c383540a4e728c3ca1c917e72eeffd33`

### mime-016 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 2)
- Source evidence: mcp-response.json:$.content[0].mimeType; mcp-response.json:$.structuredContent.mime
- Provider evidence: provider-request.json:$.content[0].mimeType; provider-request.json:$.structuredContent.mime
- Fixture SHA-256: `d95ae0d8ff0e516d926478a11084a962cb21cb93cbc48238fdc78388eb77100c`
- Source trace SHA-256: `2b179d9075bbedae1234f906d1af3cf3a09a7f613adb7e091249ca197fa77480`
- Provider trace SHA-256: `cb2c7c6a4ba451bd1411b66fcff0feb7c383540a4e728c3ca1c917e72eeffd33`

## Hashes

- Fixture SHA-256: `d95ae0d8ff0e516d926478a11084a962cb21cb93cbc48238fdc78388eb77100c`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `2b179d9075bbedae1234f906d1af3cf3a09a7f613adb7e091249ca197fa77480`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `cb2c7c6a4ba451bd1411b66fcff0feb7c383540a4e728c3ca1c917e72eeffd33`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `c1ce19d4e5d5339da83bd32151ba686aa796d4ecd84d2cc770f93c0336e835fa`
- Analysis SHA-256 (canonical T008 classifier output): `f9c3cea8997914c9d919d44f4c552b46c8729c627223c97b517e0a16a9d02c1f`
- Envelope canonical SHA-256: `73e2239293943d4a7fe5bee4b839b560f5c64e15ed3d3ad01029b1f83fd861b8`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `232fbd806351ef76672299ca891c1b0aa589fe846e227456e32f2c2a0ea51ec9`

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
