# DualChannel Forensic Report — DC-026 / goose

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `goose-DC-026`
- Client: goose (version 1.57.0)
- Fixture: DC-026 (category structured, expected disposition MODEL_VISIBLE)
- Retention rate: 66.7% (2/3 required facts preserved)
- Prediction agreement: 3/3 (classifier vs fixture expected classification)
- Oracle agreement: 3/3 (independent Python Oracle vs classifier, 3 facts checked)

## Classification counts

| Classification | Count |
| --- | ---: |
| PRESERVED | 2 |
| MISSING | 1 |
| DUPLICATED | 0 |
| REWRITTEN | 0 |
| CONFLICTED | 0 |
| EXPECTED_CLIENT_HANDLED | 0 |
| CAPTURE_INCOMPLETE | 0 |

## Facts

| Fact | Classification | Source paths | Provider paths | Expected value | Observed values | Count (observed / allowed) | Oracle | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id-026 | PRESERVED | $.content[0].text, $.structuredContent.id | <text> | DCF-026-A | ["DCF-026-A"] | 1 / 1 | AGREE | mcp-response.json:$.content[0].text; mcp-response.json:$.structuredContent.id; provider-request.json:messages[] role=tool content (flattened text) |
| mirror-count-026 | MISSING | $.structuredContent.mirror_count | — | 2 | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.mirror_count; provider-request.json:messages[] role=tool content (inspected; no matching value) |
| value-026 | PRESERVED | $.content[0].text, $.structuredContent.value | <text> | SYNTHETIC-VALUE-026-A | ["SYNTHETIC-VALUE-026-A"] | 1 / 1 | AGREE | mcp-response.json:$.content[0].text; mcp-response.json:$.structuredContent.value; provider-request.json:messages[] role=tool content (flattened text) |

### id-026 — PRESERVED

- Witness: value present in the flattened tool text
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.content[0].text; mcp-response.json:$.structuredContent.id
- Provider evidence: provider-request.json:messages[] role=tool content (flattened text)
- Fixture SHA-256: `bcb3fa6f4cb3972da8811e7ec8da036536f16d3f4b4596e9fc11ee3b1afeb5cf`
- Source trace SHA-256: `791e6cd657da0274df3ac8ebd20c43f96c8896faa13bbeb86b704a169efe0bdc`
- Provider trace SHA-256: `f46443036366a93a79f92b267b97ae7ecdbd9ea87e2ffbf29fea4d589701207e`

### mirror-count-026 — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.mirror_count
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `bcb3fa6f4cb3972da8811e7ec8da036536f16d3f4b4596e9fc11ee3b1afeb5cf`
- Source trace SHA-256: `791e6cd657da0274df3ac8ebd20c43f96c8896faa13bbeb86b704a169efe0bdc`
- Provider trace SHA-256: `f46443036366a93a79f92b267b97ae7ecdbd9ea87e2ffbf29fea4d589701207e`

### value-026 — PRESERVED

- Witness: value present in the flattened tool text
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.content[0].text; mcp-response.json:$.structuredContent.value
- Provider evidence: provider-request.json:messages[] role=tool content (flattened text)
- Fixture SHA-256: `bcb3fa6f4cb3972da8811e7ec8da036536f16d3f4b4596e9fc11ee3b1afeb5cf`
- Source trace SHA-256: `791e6cd657da0274df3ac8ebd20c43f96c8896faa13bbeb86b704a169efe0bdc`
- Provider trace SHA-256: `f46443036366a93a79f92b267b97ae7ecdbd9ea87e2ffbf29fea4d589701207e`

## Hashes

- Fixture SHA-256: `bcb3fa6f4cb3972da8811e7ec8da036536f16d3f4b4596e9fc11ee3b1afeb5cf`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `791e6cd657da0274df3ac8ebd20c43f96c8896faa13bbeb86b704a169efe0bdc`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `f46443036366a93a79f92b267b97ae7ecdbd9ea87e2ffbf29fea4d589701207e`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `4bafd49a3c84508e5955fcf6a26aaadbfb1380b2a0d8387006234a188704cd41`
- Analysis SHA-256 (canonical T008 classifier output): `c05d0a381deae16328b8380e6b2692d96d43e9ed2b9cde79886a74fddf4c22a6`
- Envelope canonical SHA-256: `397880c755271d77f51a819b4680ee8d335dc80eb66b16fd06900009fe0706a8`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `9b8e0d523f128be29a6fd63ce261464ec6fe4a5de0eae6d500124d1257f0f042`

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
