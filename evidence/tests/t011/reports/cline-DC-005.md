# DualChannel Forensic Report — DC-005 / cline

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `cline-DC-005`
- Client: cline (version 3.0.74)
- Fixture: DC-005 (category text, expected disposition MODEL_VISIBLE)
- Retention rate: 100.0% (2/2 required facts preserved)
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
| marker-005 | PRESERVED | $.content[0].text, $.structuredContent.marker | $.content[0].text, $.structuredContent.marker | SYNTHETIC-VALUE-005-STABLE | ["SYNTHETIC-VALUE-005-STABLE"] | 2 / 2 | AGREE | mcp-response.json:$.content[0].text; mcp-response.json:$.structuredContent.marker; provider-request.json:$.content[0].text; provider-request.json:$.structuredContent.marker |
| record-005 | PRESERVED | $.structuredContent.record_id | $.structuredContent.record_id | DCF-005-A | ["DCF-005-A"] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.record_id; provider-request.json:$.structuredContent.record_id |

### marker-005 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 2)
- Source evidence: mcp-response.json:$.content[0].text; mcp-response.json:$.structuredContent.marker
- Provider evidence: provider-request.json:$.content[0].text; provider-request.json:$.structuredContent.marker
- Fixture SHA-256: `0b7507ae1b2ce2ff7d2be19983158f954325c80d1c764e88115b393c9c06dfbd`
- Source trace SHA-256: `c73e59fdb354b6697fbe9fe0b317cf365f9b8da7fa74441f6ac102671f3d3976`
- Provider trace SHA-256: `612e32efb331b148e51eb6e382620471540050896eaa05f382ff366373e109c3`

### record-005 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.record_id
- Provider evidence: provider-request.json:$.structuredContent.record_id
- Fixture SHA-256: `0b7507ae1b2ce2ff7d2be19983158f954325c80d1c764e88115b393c9c06dfbd`
- Source trace SHA-256: `c73e59fdb354b6697fbe9fe0b317cf365f9b8da7fa74441f6ac102671f3d3976`
- Provider trace SHA-256: `612e32efb331b148e51eb6e382620471540050896eaa05f382ff366373e109c3`

## Hashes

- Fixture SHA-256: `0b7507ae1b2ce2ff7d2be19983158f954325c80d1c764e88115b393c9c06dfbd`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `c73e59fdb354b6697fbe9fe0b317cf365f9b8da7fa74441f6ac102671f3d3976`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `612e32efb331b148e51eb6e382620471540050896eaa05f382ff366373e109c3`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `d6c7903ef5d39a0c4d80e8ffe2fe37c5e43f11a00e38524164977f44729dc1ce`
- Analysis SHA-256 (canonical T008 classifier output): `91e1e9795e4000da2c6d1dc041ec633552654f5312660ac58bf5e9f8e9c5bdc6`
- Envelope canonical SHA-256: `e4c0d3757edd6f0d2e2982ac89cac7968136fa6b01c1a98d8ff6af8393b650c5`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `4246115d52ea560f278741a8807b79fe024f0c6d39ae67b076cc6974f5110d71`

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
