# DualChannel Forensic Report — DC-015 / cline

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `cline-DC-015`
- Client: cline (version 3.0.74)
- Fixture: DC-015 (category image, expected disposition MODEL_VISIBLE)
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
| caption-015 | PRESERVED | $.content[0].text, $.structuredContent.caption | $.content[0].text, $.structuredContent.caption | SYNTHETIC-VALUE-015-CAPTION | ["SYNTHETIC-VALUE-015-CAPTION"] | 2 / 2 | AGREE | mcp-response.json:$.content[0].text; mcp-response.json:$.structuredContent.caption; provider-request.json:$.content[0].text; provider-request.json:$.structuredContent.caption |
| image-015 | PRESERVED | $.content[1].data | <image-block> | 619b0e8b0c8741604b8628c64323444df334846a0dfe13963662586a3603f14c | ["619b0e8b0c8741604b8628c64323444df334846a0dfe13963662586a3603f14c"] | 1 / 1 | AGREE | mcp-response.json:$.content[1].data; provider-request.json:messages[] role=tool content (image block) |
| image-id-015 | PRESERVED | $.structuredContent.image_id | $.structuredContent.image_id | IMG-DC-015-A | ["IMG-DC-015-A"] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.image_id; provider-request.json:$.structuredContent.image_id |

### caption-015 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 2)
- Source evidence: mcp-response.json:$.content[0].text; mcp-response.json:$.structuredContent.caption
- Provider evidence: provider-request.json:$.content[0].text; provider-request.json:$.structuredContent.caption
- Fixture SHA-256: `0c4b8737322501981e2c5f6494abc1b3155e492d61e8bdc783c7880d9fed72b3`
- Source trace SHA-256: `d2bdb33584b4f7e1349963f7da5cbefe10d06989f408b69a245533ee692609ae`
- Provider trace SHA-256: `9a24f5e6623ab00cf25279ee8ddf9fc04104d9250433a4dd0d5979888764b9a9`

### image-015 — PRESERVED

- Witness: image block data SHA-256 matches the fixture
- Representation: image-data; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.content[1].data
- Provider evidence: provider-request.json:messages[] role=tool content (image block)
- Fixture SHA-256: `0c4b8737322501981e2c5f6494abc1b3155e492d61e8bdc783c7880d9fed72b3`
- Source trace SHA-256: `d2bdb33584b4f7e1349963f7da5cbefe10d06989f408b69a245533ee692609ae`
- Provider trace SHA-256: `9a24f5e6623ab00cf25279ee8ddf9fc04104d9250433a4dd0d5979888764b9a9`

### image-id-015 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.image_id
- Provider evidence: provider-request.json:$.structuredContent.image_id
- Fixture SHA-256: `0c4b8737322501981e2c5f6494abc1b3155e492d61e8bdc783c7880d9fed72b3`
- Source trace SHA-256: `d2bdb33584b4f7e1349963f7da5cbefe10d06989f408b69a245533ee692609ae`
- Provider trace SHA-256: `9a24f5e6623ab00cf25279ee8ddf9fc04104d9250433a4dd0d5979888764b9a9`

## Hashes

- Fixture SHA-256: `0c4b8737322501981e2c5f6494abc1b3155e492d61e8bdc783c7880d9fed72b3`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `d2bdb33584b4f7e1349963f7da5cbefe10d06989f408b69a245533ee692609ae`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `9a24f5e6623ab00cf25279ee8ddf9fc04104d9250433a4dd0d5979888764b9a9`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `3f774da7a80c06c167158d3db11d68c4e51c61160b6a0045b2235d246aabe72f`
- Analysis SHA-256 (canonical T008 classifier output): `fc0d074156dfb2f8697691a9d3588e69c4d29fdf1e24ff9bd0252f675eec11fa`
- Envelope canonical SHA-256: `c0e926b04d2852b81025bba026bc43ccd940c3ab5d3b15e04713e40a0611ee0c`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `d45b585c5c68336c534a5c905b0c67fc77cc1831df50338cf2b8eb7f215c0780`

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
