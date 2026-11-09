# DualChannel Forensic Report — DC-004 / cline

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `cline-DC-004`
- Client: cline (version 3.0.74)
- Fixture: DC-004 (category text, expected disposition MODEL_VISIBLE)
- Retention rate: 100.0% (1/1 required facts preserved)
- Prediction agreement: 2/2 (classifier vs fixture expected classification)
- Oracle agreement: 2/2 (independent Python Oracle vs classifier, 2 facts checked)

## Classification counts

| Classification | Count |
| --- | ---: |
| PRESERVED | 2 |
| MISSING | 0 |
| DUPLICATED | 0 |
| REWRITTEN | 0 |
| CONFLICTED | 0 |
| EXPECTED_CLIENT_HANDLED | 0 |
| CAPTURE_INCOMPLETE | 0 |

## Facts

| Fact | Classification | Source paths | Provider paths | Expected value | Observed values | Count (observed / allowed) | Oracle | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| audience-004 | PRESERVED | $.content[0].annotations.audience[0] | $.content[0].annotations.audience[0] | user | ["user"] | 1 / 1 | AGREE | mcp-response.json:$.content[0].annotations.audience[0]; provider-request.json:$.content[0].annotations.audience[0] |
| marker-004 | PRESERVED | $.content[1].text | $.content[1].text | Empty-block marker: SYNTHETIC-VALUE-004-MARKER. | ["Empty-block marker: SYNTHETIC-VALUE-004-MARKER."] | 1 / 1 | AGREE | mcp-response.json:$.content[1].text; provider-request.json:$.content[1].text |

### audience-004 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.content[0].annotations.audience[0]
- Provider evidence: provider-request.json:$.content[0].annotations.audience[0]
- Fixture SHA-256: `3efcf679fb4f2bc4a501808fd84d7ca28671c86432d272e743a31c08d508905f`
- Source trace SHA-256: `121a053aedd8a3a48a6249392eb1b56e6b0c32f1cc45186eb59a3c32095ff6c8`
- Provider trace SHA-256: `b689c4bce055c7448dcb816af5eb3c8a98b8d205f7eb1c6bbb0efe0dd7dc74fe`

### marker-004 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.content[1].text
- Provider evidence: provider-request.json:$.content[1].text
- Fixture SHA-256: `3efcf679fb4f2bc4a501808fd84d7ca28671c86432d272e743a31c08d508905f`
- Source trace SHA-256: `121a053aedd8a3a48a6249392eb1b56e6b0c32f1cc45186eb59a3c32095ff6c8`
- Provider trace SHA-256: `b689c4bce055c7448dcb816af5eb3c8a98b8d205f7eb1c6bbb0efe0dd7dc74fe`

## Hashes

- Fixture SHA-256: `3efcf679fb4f2bc4a501808fd84d7ca28671c86432d272e743a31c08d508905f`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `121a053aedd8a3a48a6249392eb1b56e6b0c32f1cc45186eb59a3c32095ff6c8`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `b689c4bce055c7448dcb816af5eb3c8a98b8d205f7eb1c6bbb0efe0dd7dc74fe`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `63389e3fd904a90545e8a54f4ec02f3802bdde48396a6100db7b5740b19d94a8`
- Analysis SHA-256 (canonical T008 classifier output): `ece8dd78131bee93c38ca329af884aad92729e1921a660bcd9ddbe97f6a03a90`
- Envelope canonical SHA-256: `4cbc11b79b1cb91aa0092609060415536faa38625f86c30c37c50933f3a8fbbd`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `5b8152e12269e07cc71bbafe964f0050b81a4cf815a1b26fbfbd286ec11d01d7`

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
