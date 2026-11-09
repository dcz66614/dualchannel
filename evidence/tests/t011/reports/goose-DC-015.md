# DualChannel Forensic Report — DC-015 / goose

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `goose-DC-015`
- Client: goose (version 1.57.0)
- Fixture: DC-015 (category image, expected disposition MODEL_VISIBLE)
- Retention rate: 33.3% (1/3 required facts preserved)
- Prediction agreement: 3/3 (classifier vs fixture expected classification)
- Oracle agreement: 3/3 (independent Python Oracle vs classifier, 3 facts checked)

## Classification counts

| Classification | Count |
| --- | ---: |
| PRESERVED | 1 |
| MISSING | 2 |
| DUPLICATED | 0 |
| REWRITTEN | 0 |
| CONFLICTED | 0 |
| EXPECTED_CLIENT_HANDLED | 0 |
| CAPTURE_INCOMPLETE | 0 |

## Facts

| Fact | Classification | Source paths | Provider paths | Expected value | Observed values | Count (observed / allowed) | Oracle | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| caption-015 | PRESERVED | $.content[0].text, $.structuredContent.caption | <text> | SYNTHETIC-VALUE-015-CAPTION | ["SYNTHETIC-VALUE-015-CAPTION"] | 1 / 1 | AGREE | mcp-response.json:$.content[0].text; mcp-response.json:$.structuredContent.caption; provider-request.json:messages[] role=tool content (flattened text) |
| image-015 | MISSING | $.content[1].data | — | 619b0e8b0c8741604b8628c64323444df334846a0dfe13963662586a3603f14c | [] | 0 / 1 | AGREE | mcp-response.json:$.content[1].data; provider-request.json:messages[] role=tool content (inspected; no matching value) |
| image-id-015 | MISSING | $.structuredContent.image_id | — | IMG-DC-015-A | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.image_id; provider-request.json:messages[] role=tool content (inspected; no matching value) |

### caption-015 — PRESERVED

- Witness: value present in the flattened tool text
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.content[0].text; mcp-response.json:$.structuredContent.caption
- Provider evidence: provider-request.json:messages[] role=tool content (flattened text)
- Fixture SHA-256: `0c4b8737322501981e2c5f6494abc1b3155e492d61e8bdc783c7880d9fed72b3`
- Source trace SHA-256: `d2bdb33584b4f7e1349963f7da5cbefe10d06989f408b69a245533ee692609ae`
- Provider trace SHA-256: `2533a15e58a1972206967e210ff50cf5e782bb4356e8d15cf1e27877302f48dd`

### image-015 — MISSING

- Witness: no image block carries the expected data
- Representation: image-data; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.content[1].data
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `0c4b8737322501981e2c5f6494abc1b3155e492d61e8bdc783c7880d9fed72b3`
- Source trace SHA-256: `d2bdb33584b4f7e1349963f7da5cbefe10d06989f408b69a245533ee692609ae`
- Provider trace SHA-256: `2533a15e58a1972206967e210ff50cf5e782bb4356e8d15cf1e27877302f48dd`

### image-id-015 — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.image_id
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `0c4b8737322501981e2c5f6494abc1b3155e492d61e8bdc783c7880d9fed72b3`
- Source trace SHA-256: `d2bdb33584b4f7e1349963f7da5cbefe10d06989f408b69a245533ee692609ae`
- Provider trace SHA-256: `2533a15e58a1972206967e210ff50cf5e782bb4356e8d15cf1e27877302f48dd`

## Hashes

- Fixture SHA-256: `0c4b8737322501981e2c5f6494abc1b3155e492d61e8bdc783c7880d9fed72b3`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `d2bdb33584b4f7e1349963f7da5cbefe10d06989f408b69a245533ee692609ae`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `2533a15e58a1972206967e210ff50cf5e782bb4356e8d15cf1e27877302f48dd`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `77f16cb0c15b71a9ecdefeae91846f5146fa28a48d0794a5f13dee9bc123e7e1`
- Analysis SHA-256 (canonical T008 classifier output): `ffad56e570d42c7c3ae93a4c1f3ccaad6b51aaa9a4f081ff45c8d88f95b8603b`
- Envelope canonical SHA-256: `a235b8b050afa0aaa19573297fc3c4cd82fb5dc3842f9ce7cce9763e7f6073d1`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `2e97a1c7bafc716a804533c9f466ebc2702183f43640060bb2cd37d0d204e4c8`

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
