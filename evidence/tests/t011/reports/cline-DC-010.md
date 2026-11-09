# DualChannel Forensic Report — DC-010 / cline

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `cline-DC-010`
- Client: cline (version 3.0.74)
- Fixture: DC-010 (category nested-json, expected disposition MODEL_VISIBLE)
- Retention rate: 100.0% (4/4 required facts preserved)
- Prediction agreement: 4/4 (classifier vs fixture expected classification)
- Oracle agreement: 4/4 (independent Python Oracle vs classifier, 4 facts checked)

## Classification counts

| Classification | Count |
| --- | ---: |
| PRESERVED | 4 |
| MISSING | 0 |
| DUPLICATED | 0 |
| REWRITTEN | 0 |
| CONFLICTED | 0 |
| EXPECTED_CLIENT_HANDLED | 0 |
| CAPTURE_INCOMPLETE | 0 |

## Facts

| Fact | Classification | Source paths | Provider paths | Expected value | Observed values | Count (observed / allowed) | Oracle | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| count-int-010 | PRESERVED | $.structuredContent.count_int | $.structuredContent.count_int | 42 | [42] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.count_int; provider-request.json:$.structuredContent.count_int |
| count-str-010 | PRESERVED | $.structuredContent.count_str | $.structuredContent.count_str | 42 | ["42"] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.count_str; provider-request.json:$.structuredContent.count_str |
| price-010 | PRESERVED | $.structuredContent.price | $.structuredContent.price | 19.95 | [19.95] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.price; provider-request.json:$.structuredContent.price |
| price-str-010 | PRESERVED | $.structuredContent.price_str | $.structuredContent.price_str | 19.95 | ["19.95"] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.price_str; provider-request.json:$.structuredContent.price_str |

### count-int-010 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.count_int
- Provider evidence: provider-request.json:$.structuredContent.count_int
- Fixture SHA-256: `4b3b07df03f0e99cedfa908123534b0c43a20523e7bdeff27227a68dc8d9d8e4`
- Source trace SHA-256: `44aacfb21c16b87e88603300efba36960bebf5f3c11157107372cd0c3b6a6b91`
- Provider trace SHA-256: `f2a057d29314f76595e317684dbcff8b63d5bf5251a2eaba1f0083321d9d0cb4`

### count-str-010 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.count_str
- Provider evidence: provider-request.json:$.structuredContent.count_str
- Fixture SHA-256: `4b3b07df03f0e99cedfa908123534b0c43a20523e7bdeff27227a68dc8d9d8e4`
- Source trace SHA-256: `44aacfb21c16b87e88603300efba36960bebf5f3c11157107372cd0c3b6a6b91`
- Provider trace SHA-256: `f2a057d29314f76595e317684dbcff8b63d5bf5251a2eaba1f0083321d9d0cb4`

### price-010 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.price
- Provider evidence: provider-request.json:$.structuredContent.price
- Fixture SHA-256: `4b3b07df03f0e99cedfa908123534b0c43a20523e7bdeff27227a68dc8d9d8e4`
- Source trace SHA-256: `44aacfb21c16b87e88603300efba36960bebf5f3c11157107372cd0c3b6a6b91`
- Provider trace SHA-256: `f2a057d29314f76595e317684dbcff8b63d5bf5251a2eaba1f0083321d9d0cb4`

### price-str-010 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.price_str
- Provider evidence: provider-request.json:$.structuredContent.price_str
- Fixture SHA-256: `4b3b07df03f0e99cedfa908123534b0c43a20523e7bdeff27227a68dc8d9d8e4`
- Source trace SHA-256: `44aacfb21c16b87e88603300efba36960bebf5f3c11157107372cd0c3b6a6b91`
- Provider trace SHA-256: `f2a057d29314f76595e317684dbcff8b63d5bf5251a2eaba1f0083321d9d0cb4`

## Hashes

- Fixture SHA-256: `4b3b07df03f0e99cedfa908123534b0c43a20523e7bdeff27227a68dc8d9d8e4`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `44aacfb21c16b87e88603300efba36960bebf5f3c11157107372cd0c3b6a6b91`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `f2a057d29314f76595e317684dbcff8b63d5bf5251a2eaba1f0083321d9d0cb4`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `5c93fd717dd61131b3a53c941d40e2dfa847a3c14b9e319e373bd0cfb457f2a7`
- Analysis SHA-256 (canonical T008 classifier output): `5be1dfdfc6f05ab613b22ece53f03f3681a2a6ebdcd73aef83e78d768cd6978a`
- Envelope canonical SHA-256: `5ebdcdcc48215bc5916497ecb0fdfa510b490ded3bc7f6b6b420d6b71e98ccaa`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `40afcdd4f10f9f922a2adba4c191ce83f6f819bdaa2f28f06ab401637353d4dc`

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
