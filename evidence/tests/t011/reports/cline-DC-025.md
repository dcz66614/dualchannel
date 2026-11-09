# DualChannel Forensic Report — DC-025 / cline

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `cline-DC-025`
- Client: cline (version 3.0.74)
- Fixture: DC-025 (category structured, expected disposition MODEL_VISIBLE)
- Retention rate: 50.0% (1/2 required facts preserved)
- Prediction agreement: 2/2 (classifier vs fixture expected classification)
- Oracle agreement: 2/2 (independent Python Oracle vs classifier, 2 facts checked)

## Classification counts

| Classification | Count |
| --- | ---: |
| PRESERVED | 1 |
| MISSING | 0 |
| DUPLICATED | 0 |
| REWRITTEN | 0 |
| CONFLICTED | 1 |
| EXPECTED_CLIENT_HANDLED | 0 |
| CAPTURE_INCOMPLETE | 0 |

## Facts

| Fact | Classification | Source paths | Provider paths | Expected value | Observed values | Count (observed / allowed) | Oracle | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| note-025 | PRESERVED | $.structuredContent.note | $.structuredContent.note | conflict fixture | ["conflict fixture"] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.note; provider-request.json:$.structuredContent.note |
| value-025 | CONFLICTED | $.content[0].text, $.structuredContent.value | $.content[0].text, $.structuredContent.value | SYNTHETIC-VALUE-025-STRUCTURED | ["SYNTHETIC-VALUE-025-TEXT","SYNTHETIC-VALUE-025-STRUCTURED"] | 2 / 1 | AGREE | mcp-response.json:$.content[0].text; mcp-response.json:$.structuredContent.value; provider-request.json:$.content[0].text; provider-request.json:$.structuredContent.value |

### note-025 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.note
- Provider evidence: provider-request.json:$.structuredContent.note
- Fixture SHA-256: `9b0f80301d27b2d44191c4f1f3e0c92d6e3f16665ffb61e7aa1d7175ccff86b4`
- Source trace SHA-256: `a042e60b7b9892819dc04f808a581ddee72cb2edbf354528871e1c864b337dfe`
- Provider trace SHA-256: `fd52e98a707a32aee6ccde9d61f980785a355f77c52763ffea2343dc10dfd63f`

### value-025 — CONFLICTED

- Witness: source carries conflicting values for this fact: ["SYNTHETIC-VALUE-025-TEXT","SYNTHETIC-VALUE-025-STRUCTURED"]; the Provider request also carries conflicting values
- Representation: json; conflict origin: both (source conflict)
- Expected classification: CONFLICTED; agrees with expected: true
- Oracle: AGREE (oracle classification CONFLICTED, multiplicity 2)
- Source evidence: mcp-response.json:$.content[0].text; mcp-response.json:$.structuredContent.value
- Provider evidence: provider-request.json:$.content[0].text; provider-request.json:$.structuredContent.value
- Fixture SHA-256: `9b0f80301d27b2d44191c4f1f3e0c92d6e3f16665ffb61e7aa1d7175ccff86b4`
- Source trace SHA-256: `a042e60b7b9892819dc04f808a581ddee72cb2edbf354528871e1c864b337dfe`
- Provider trace SHA-256: `fd52e98a707a32aee6ccde9d61f980785a355f77c52763ffea2343dc10dfd63f`

## Hashes

- Fixture SHA-256: `9b0f80301d27b2d44191c4f1f3e0c92d6e3f16665ffb61e7aa1d7175ccff86b4`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `a042e60b7b9892819dc04f808a581ddee72cb2edbf354528871e1c864b337dfe`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `fd52e98a707a32aee6ccde9d61f980785a355f77c52763ffea2343dc10dfd63f`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `c8d9bf7a40a5b0e49bc3bb693d6df9077df9514eba214e2a29fe905ff8d737c8`
- Analysis SHA-256 (canonical T008 classifier output): `8a6ecfe5d897ae2e9d1b9123b80ee53b66c89cca69b75bf62bccfb3b8dc7c1a9`
- Envelope canonical SHA-256: `347b731f7d648d02d1380e97bb15fd8b26cbc83b14c9abd1be38d7cc94d1ec17`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `1b75ec853793d50b9768276537468d630e1e27e04cdb76d4ed559051d4e772c6`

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
