# DualChannel Forensic Report — DC-025 / goose

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `goose-DC-025`
- Client: goose (version 1.57.0)
- Fixture: DC-025 (category structured, expected disposition MODEL_VISIBLE)
- Retention rate: 0.0% (0/2 required facts preserved)
- Prediction agreement: 2/2 (classifier vs fixture expected classification)
- Oracle agreement: 2/2 (independent Python Oracle vs classifier, 2 facts checked)

## Classification counts

| Classification | Count |
| --- | ---: |
| PRESERVED | 0 |
| MISSING | 1 |
| DUPLICATED | 0 |
| REWRITTEN | 0 |
| CONFLICTED | 1 |
| EXPECTED_CLIENT_HANDLED | 0 |
| CAPTURE_INCOMPLETE | 0 |

## Facts

| Fact | Classification | Source paths | Provider paths | Expected value | Observed values | Count (observed / allowed) | Oracle | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| note-025 | MISSING | $.structuredContent.note | — | conflict fixture | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.note; provider-request.json:messages[] role=tool content (inspected; no matching value) |
| value-025 | CONFLICTED | $.content[0].text, $.structuredContent.value | — | SYNTHETIC-VALUE-025-STRUCTURED | ["SYNTHETIC-VALUE-025-TEXT","SYNTHETIC-VALUE-025-STRUCTURED"] | 2 / 1 | AGREE | mcp-response.json:$.content[0].text; mcp-response.json:$.structuredContent.value; provider-request.json:messages[] role=tool content (inspected; no matching value) |

### note-025 — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.note
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `9b0f80301d27b2d44191c4f1f3e0c92d6e3f16665ffb61e7aa1d7175ccff86b4`
- Source trace SHA-256: `a042e60b7b9892819dc04f808a581ddee72cb2edbf354528871e1c864b337dfe`
- Provider trace SHA-256: `d4670d1d9336dc7dd388ef404be89e05420d6e9936eb1ccf080c61755178ba55`

### value-025 — CONFLICTED

- Witness: source carries conflicting values for this fact: ["SYNTHETIC-VALUE-025-TEXT","SYNTHETIC-VALUE-025-STRUCTURED"]
- Representation: none; conflict origin: source (source conflict)
- Expected classification: CONFLICTED; agrees with expected: true
- Oracle: AGREE (oracle classification CONFLICTED, multiplicity 2)
- Source evidence: mcp-response.json:$.content[0].text; mcp-response.json:$.structuredContent.value
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `9b0f80301d27b2d44191c4f1f3e0c92d6e3f16665ffb61e7aa1d7175ccff86b4`
- Source trace SHA-256: `a042e60b7b9892819dc04f808a581ddee72cb2edbf354528871e1c864b337dfe`
- Provider trace SHA-256: `d4670d1d9336dc7dd388ef404be89e05420d6e9936eb1ccf080c61755178ba55`

## Hashes

- Fixture SHA-256: `9b0f80301d27b2d44191c4f1f3e0c92d6e3f16665ffb61e7aa1d7175ccff86b4`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `a042e60b7b9892819dc04f808a581ddee72cb2edbf354528871e1c864b337dfe`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `d4670d1d9336dc7dd388ef404be89e05420d6e9936eb1ccf080c61755178ba55`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `92ae93f0c72e441b859404c7a2810e410393fecbc9fbb1fa842ff9a1e810651d`
- Analysis SHA-256 (canonical T008 classifier output): `0ea1081b7cd726f09104db71fe8e594871db15108da3df3d142ad0b4d61f57a1`
- Envelope canonical SHA-256: `e8c63d9885d7835816edd9b5015bf8dc9735dee7837dab6580523f15049caa6e`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `d50375dc4bb9a7de22e01bdbcd03657ff2114abfcfab8bbf86f30d2182ecfa5f`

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
