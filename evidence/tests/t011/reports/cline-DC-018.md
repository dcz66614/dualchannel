# DualChannel Forensic Report — DC-018 / cline

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `cline-DC-018`
- Client: cline (version 3.0.74)
- Fixture: DC-018 (category image, expected disposition MODEL_VISIBLE)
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
| image-018 | PRESERVED | $.content[0].data | <image-block> | 1efc831f8ea71eae240f32cdc0a142281755b6c6bff33903a68dd249fe530dae | ["1efc831f8ea71eae240f32cdc0a142281755b6c6bff33903a68dd249fe530dae"] | 1 / 1 | AGREE | mcp-response.json:$.content[0].data; provider-request.json:messages[] role=tool content (image block) |
| label-018 | PRESERVED | $.structuredContent.label | $.structuredContent.label | SYNTHETIC-LABEL-018 | ["SYNTHETIC-LABEL-018"] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.label; provider-request.json:$.structuredContent.label |
| width-018 | PRESERVED | $.structuredContent.width | $.structuredContent.width | 1 | [1] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.width; provider-request.json:$.structuredContent.width |

### image-018 — PRESERVED

- Witness: image block data SHA-256 matches the fixture
- Representation: image-data; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.content[0].data
- Provider evidence: provider-request.json:messages[] role=tool content (image block)
- Fixture SHA-256: `243371bfe19c3233ceb2404bc806dbe05c849fcc33b7c9c002798ebacb979442`
- Source trace SHA-256: `b39646dabb1b4c18ef8b88b9ede5a6537d7c65b5745793baed7017d111b0614c`
- Provider trace SHA-256: `1d488adf719669aedbf1ad02ad10df921c3ad39fa385d8bb6bb4a677f670c071`

### label-018 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.label
- Provider evidence: provider-request.json:$.structuredContent.label
- Fixture SHA-256: `243371bfe19c3233ceb2404bc806dbe05c849fcc33b7c9c002798ebacb979442`
- Source trace SHA-256: `b39646dabb1b4c18ef8b88b9ede5a6537d7c65b5745793baed7017d111b0614c`
- Provider trace SHA-256: `1d488adf719669aedbf1ad02ad10df921c3ad39fa385d8bb6bb4a677f670c071`

### width-018 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.width
- Provider evidence: provider-request.json:$.structuredContent.width
- Fixture SHA-256: `243371bfe19c3233ceb2404bc806dbe05c849fcc33b7c9c002798ebacb979442`
- Source trace SHA-256: `b39646dabb1b4c18ef8b88b9ede5a6537d7c65b5745793baed7017d111b0614c`
- Provider trace SHA-256: `1d488adf719669aedbf1ad02ad10df921c3ad39fa385d8bb6bb4a677f670c071`

## Hashes

- Fixture SHA-256: `243371bfe19c3233ceb2404bc806dbe05c849fcc33b7c9c002798ebacb979442`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `b39646dabb1b4c18ef8b88b9ede5a6537d7c65b5745793baed7017d111b0614c`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `1d488adf719669aedbf1ad02ad10df921c3ad39fa385d8bb6bb4a677f670c071`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `6b43a00e3c161ff8032cfae9c6ddb2b76d6be3005b151f2c51e11bbc265ea385`
- Analysis SHA-256 (canonical T008 classifier output): `9d6457633e8a86163ddff825a3fe0d85821beb82604cb29986b5fd64d1ddfb65`
- Envelope canonical SHA-256: `2b263e065c6005f0eefde0f43c09acfd7d10bb4a4e3931e83428f79ca3d8c5f0`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `357de9ebe333b2d9c1f1de0cfe2b2ec3e05fc5bbd6f4af88394445adee43dd3d`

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
