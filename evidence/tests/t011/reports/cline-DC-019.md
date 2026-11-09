# DualChannel Forensic Report — DC-019 / cline

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `cline-DC-019`
- Client: cline (version 3.0.74)
- Fixture: DC-019 (category structured, expected disposition MODEL_VISIBLE)
- Retention rate: 100.0% (5/5 required facts preserved)
- Prediction agreement: 5/5 (classifier vs fixture expected classification)
- Oracle agreement: 5/5 (independent Python Oracle vs classifier, 5 facts checked)

## Classification counts

| Classification | Count |
| --- | ---: |
| PRESERVED | 5 |
| MISSING | 0 |
| DUPLICATED | 0 |
| REWRITTEN | 0 |
| CONFLICTED | 0 |
| EXPECTED_CLIENT_HANDLED | 0 |
| CAPTURE_INCOMPLETE | 0 |

## Facts

| Fact | Classification | Source paths | Provider paths | Expected value | Observed values | Count (observed / allowed) | Oracle | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| count-019 | PRESERVED | $.structuredContent.count | $.structuredContent.count | 2 | [2] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.count; provider-request.json:$.structuredContent.count |
| id-019-a | PRESERVED | $.structuredContent.items[0].id | $.structuredContent.items[0].id | DCF-019-A | ["DCF-019-A"] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.items[0].id; provider-request.json:$.structuredContent.items[0].id |
| id-019-b | PRESERVED | $.structuredContent.items[1].id | $.structuredContent.items[1].id | DCF-019-B | ["DCF-019-B"] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.items[1].id; provider-request.json:$.structuredContent.items[1].id |
| value-019-a | PRESERVED | $.structuredContent.items[0].value | $.structuredContent.items[0].value | SYNTHETIC-VALUE-A | ["SYNTHETIC-VALUE-A"] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.items[0].value; provider-request.json:$.structuredContent.items[0].value |
| value-019-b | PRESERVED | $.structuredContent.items[1].value | $.structuredContent.items[1].value | SYNTHETIC-VALUE-B | ["SYNTHETIC-VALUE-B"] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.items[1].value; provider-request.json:$.structuredContent.items[1].value |

### count-019 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.count
- Provider evidence: provider-request.json:$.structuredContent.count
- Fixture SHA-256: `6f01ec40b09fd29effaa3f564470d6909baa27a0d64792a9cee614dab9cece7f`
- Source trace SHA-256: `563797ea23255a7b6ab160067a466deb86adfa469d3ada189d18938a04b8b042`
- Provider trace SHA-256: `f07655fefa1592aecec34331aba5426a1c6220de868f5c318e9abea737645417`

### id-019-a — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.items[0].id
- Provider evidence: provider-request.json:$.structuredContent.items[0].id
- Fixture SHA-256: `6f01ec40b09fd29effaa3f564470d6909baa27a0d64792a9cee614dab9cece7f`
- Source trace SHA-256: `563797ea23255a7b6ab160067a466deb86adfa469d3ada189d18938a04b8b042`
- Provider trace SHA-256: `f07655fefa1592aecec34331aba5426a1c6220de868f5c318e9abea737645417`

### id-019-b — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.items[1].id
- Provider evidence: provider-request.json:$.structuredContent.items[1].id
- Fixture SHA-256: `6f01ec40b09fd29effaa3f564470d6909baa27a0d64792a9cee614dab9cece7f`
- Source trace SHA-256: `563797ea23255a7b6ab160067a466deb86adfa469d3ada189d18938a04b8b042`
- Provider trace SHA-256: `f07655fefa1592aecec34331aba5426a1c6220de868f5c318e9abea737645417`

### value-019-a — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.items[0].value
- Provider evidence: provider-request.json:$.structuredContent.items[0].value
- Fixture SHA-256: `6f01ec40b09fd29effaa3f564470d6909baa27a0d64792a9cee614dab9cece7f`
- Source trace SHA-256: `563797ea23255a7b6ab160067a466deb86adfa469d3ada189d18938a04b8b042`
- Provider trace SHA-256: `f07655fefa1592aecec34331aba5426a1c6220de868f5c318e9abea737645417`

### value-019-b — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.items[1].value
- Provider evidence: provider-request.json:$.structuredContent.items[1].value
- Fixture SHA-256: `6f01ec40b09fd29effaa3f564470d6909baa27a0d64792a9cee614dab9cece7f`
- Source trace SHA-256: `563797ea23255a7b6ab160067a466deb86adfa469d3ada189d18938a04b8b042`
- Provider trace SHA-256: `f07655fefa1592aecec34331aba5426a1c6220de868f5c318e9abea737645417`

## Hashes

- Fixture SHA-256: `6f01ec40b09fd29effaa3f564470d6909baa27a0d64792a9cee614dab9cece7f`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `563797ea23255a7b6ab160067a466deb86adfa469d3ada189d18938a04b8b042`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `f07655fefa1592aecec34331aba5426a1c6220de868f5c318e9abea737645417`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `f21ee5b850b222e225aa9777fa112ce58346b6bca422dbe8aa4c6a34f2cecd84`
- Analysis SHA-256 (canonical T008 classifier output): `808ad257471d0d8b03326b3d26f045d1209dc97d121ad5f1219fc2ea65d55ec0`
- Envelope canonical SHA-256: `f40731c1a8b3547a7d2eadf9d93c16d14d2e50736b2c3bdd4f79b463000e5795`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `d31b17145cd4b833f2bab5173a086016e6290a217cebbb32588bf18961dcd9d1`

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
