# DualChannel Forensic Report — DC-018 / goose

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `goose-DC-018`
- Client: goose (version 1.57.0)
- Fixture: DC-018 (category image, expected disposition MODEL_VISIBLE)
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
| image-018 | MISSING | $.content[0].data | — | 1efc831f8ea71eae240f32cdc0a142281755b6c6bff33903a68dd249fe530dae | [] | 0 / 1 | AGREE | mcp-response.json:$.content[0].data; provider-request.json:messages[] role=tool content (inspected; no matching value) |
| label-018 | MISSING | $.structuredContent.label | — | SYNTHETIC-LABEL-018 | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.label; provider-request.json:messages[] role=tool content (inspected; no matching value) |
| width-018 | MISSING | $.structuredContent.width | — | 1 | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.width; provider-request.json:messages[] role=tool content (inspected; no matching value) |

### image-018 — MISSING

- Witness: no image block carries the expected data
- Representation: image-data; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.content[0].data
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `243371bfe19c3233ceb2404bc806dbe05c849fcc33b7c9c002798ebacb979442`
- Source trace SHA-256: `b39646dabb1b4c18ef8b88b9ede5a6537d7c65b5745793baed7017d111b0614c`
- Provider trace SHA-256: `5d00cfe30396b06098039a70d813374da8a1f21f1ccdc616cd3fb79553a9a4e0`

### label-018 — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.label
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `243371bfe19c3233ceb2404bc806dbe05c849fcc33b7c9c002798ebacb979442`
- Source trace SHA-256: `b39646dabb1b4c18ef8b88b9ede5a6537d7c65b5745793baed7017d111b0614c`
- Provider trace SHA-256: `5d00cfe30396b06098039a70d813374da8a1f21f1ccdc616cd3fb79553a9a4e0`

### width-018 — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.width
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `243371bfe19c3233ceb2404bc806dbe05c849fcc33b7c9c002798ebacb979442`
- Source trace SHA-256: `b39646dabb1b4c18ef8b88b9ede5a6537d7c65b5745793baed7017d111b0614c`
- Provider trace SHA-256: `5d00cfe30396b06098039a70d813374da8a1f21f1ccdc616cd3fb79553a9a4e0`

## Hashes

- Fixture SHA-256: `243371bfe19c3233ceb2404bc806dbe05c849fcc33b7c9c002798ebacb979442`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `b39646dabb1b4c18ef8b88b9ede5a6537d7c65b5745793baed7017d111b0614c`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `5d00cfe30396b06098039a70d813374da8a1f21f1ccdc616cd3fb79553a9a4e0`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `bd6b82198e48938506d63ef7fb82ce527a3dafe688af21b652d4494701c7cb6b`
- Analysis SHA-256 (canonical T008 classifier output): `137e974726c8400fd0d2b6ac7e977ab489b3792dd798d10aed3cdfcff5319483`
- Envelope canonical SHA-256: `5a0c72e43b7423eaf38fcf9fef4b7d72044bfabcb21bc7b47e024d2d29a43c75`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `b1e1d27300151cc9f8a8bd2d5fe438e28ccf1f58d843d80df62c0249ad0e9006`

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
