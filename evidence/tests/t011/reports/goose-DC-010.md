# DualChannel Forensic Report — DC-010 / goose

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `goose-DC-010`
- Client: goose (version 1.57.0)
- Fixture: DC-010 (category nested-json, expected disposition MODEL_VISIBLE)
- Retention rate: 0.0% (0/4 required facts preserved)
- Prediction agreement: 4/4 (classifier vs fixture expected classification)
- Oracle agreement: 4/4 (independent Python Oracle vs classifier, 4 facts checked)

## Classification counts

| Classification | Count |
| --- | ---: |
| PRESERVED | 0 |
| MISSING | 4 |
| DUPLICATED | 0 |
| REWRITTEN | 0 |
| CONFLICTED | 0 |
| EXPECTED_CLIENT_HANDLED | 0 |
| CAPTURE_INCOMPLETE | 0 |

## Facts

| Fact | Classification | Source paths | Provider paths | Expected value | Observed values | Count (observed / allowed) | Oracle | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| count-int-010 | MISSING | $.structuredContent.count_int | — | 42 | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.count_int; provider-request.json:messages[] role=tool content (inspected; no matching value) |
| count-str-010 | MISSING | $.structuredContent.count_str | — | 42 | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.count_str; provider-request.json:messages[] role=tool content (inspected; no matching value) |
| price-010 | MISSING | $.structuredContent.price | — | 19.95 | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.price; provider-request.json:messages[] role=tool content (inspected; no matching value) |
| price-str-010 | MISSING | $.structuredContent.price_str | — | 19.95 | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.price_str; provider-request.json:messages[] role=tool content (inspected; no matching value) |

### count-int-010 — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.count_int
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `4b3b07df03f0e99cedfa908123534b0c43a20523e7bdeff27227a68dc8d9d8e4`
- Source trace SHA-256: `44aacfb21c16b87e88603300efba36960bebf5f3c11157107372cd0c3b6a6b91`
- Provider trace SHA-256: `e3238a8fac2ceace28e79d1572bc096cf0fdd2a44705b0212e5e6cbffb91c2da`

### count-str-010 — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.count_str
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `4b3b07df03f0e99cedfa908123534b0c43a20523e7bdeff27227a68dc8d9d8e4`
- Source trace SHA-256: `44aacfb21c16b87e88603300efba36960bebf5f3c11157107372cd0c3b6a6b91`
- Provider trace SHA-256: `e3238a8fac2ceace28e79d1572bc096cf0fdd2a44705b0212e5e6cbffb91c2da`

### price-010 — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.price
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `4b3b07df03f0e99cedfa908123534b0c43a20523e7bdeff27227a68dc8d9d8e4`
- Source trace SHA-256: `44aacfb21c16b87e88603300efba36960bebf5f3c11157107372cd0c3b6a6b91`
- Provider trace SHA-256: `e3238a8fac2ceace28e79d1572bc096cf0fdd2a44705b0212e5e6cbffb91c2da`

### price-str-010 — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.price_str
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `4b3b07df03f0e99cedfa908123534b0c43a20523e7bdeff27227a68dc8d9d8e4`
- Source trace SHA-256: `44aacfb21c16b87e88603300efba36960bebf5f3c11157107372cd0c3b6a6b91`
- Provider trace SHA-256: `e3238a8fac2ceace28e79d1572bc096cf0fdd2a44705b0212e5e6cbffb91c2da`

## Hashes

- Fixture SHA-256: `4b3b07df03f0e99cedfa908123534b0c43a20523e7bdeff27227a68dc8d9d8e4`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `44aacfb21c16b87e88603300efba36960bebf5f3c11157107372cd0c3b6a6b91`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `e3238a8fac2ceace28e79d1572bc096cf0fdd2a44705b0212e5e6cbffb91c2da`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `5576125eb49f0553ab3dbd8049e65cd47b6e711d160794d9dc570572d1552a5d`
- Analysis SHA-256 (canonical T008 classifier output): `65f5dc50199103ff947d7b01f882b093448b9e93645053fac60a3ded91cc2db1`
- Envelope canonical SHA-256: `e46734dce5568729d3b38aa458b7f417355b66f198bb78426587a85bcbb73f3d`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `4480aa8c6b51bf1deb5b508d1798a67086a2ab65c9a1b8825da18808aa6c12ad`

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
