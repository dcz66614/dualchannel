# DualChannel Forensic Report — DC-005 / goose

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `goose-DC-005`
- Client: goose (version 1.57.0)
- Fixture: DC-005 (category text, expected disposition MODEL_VISIBLE)
- Retention rate: 50.0% (1/2 required facts preserved)
- Prediction agreement: 2/2 (classifier vs fixture expected classification)
- Oracle agreement: 2/2 (independent Python Oracle vs classifier, 2 facts checked)

## Classification counts

| Classification | Count |
| --- | ---: |
| PRESERVED | 1 |
| MISSING | 1 |
| DUPLICATED | 0 |
| REWRITTEN | 0 |
| CONFLICTED | 0 |
| EXPECTED_CLIENT_HANDLED | 0 |
| CAPTURE_INCOMPLETE | 0 |

## Facts

| Fact | Classification | Source paths | Provider paths | Expected value | Observed values | Count (observed / allowed) | Oracle | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| marker-005 | PRESERVED | $.content[0].text, $.structuredContent.marker | <text> | SYNTHETIC-VALUE-005-STABLE | ["SYNTHETIC-VALUE-005-STABLE"] | 1 / 1 | AGREE | mcp-response.json:$.content[0].text; mcp-response.json:$.structuredContent.marker; provider-request.json:messages[] role=tool content (flattened text) |
| record-005 | MISSING | $.structuredContent.record_id | — | DCF-005-A | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.record_id; provider-request.json:messages[] role=tool content (inspected; no matching value) |

### marker-005 — PRESERVED

- Witness: value present in the flattened tool text
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.content[0].text; mcp-response.json:$.structuredContent.marker
- Provider evidence: provider-request.json:messages[] role=tool content (flattened text)
- Fixture SHA-256: `0b7507ae1b2ce2ff7d2be19983158f954325c80d1c764e88115b393c9c06dfbd`
- Source trace SHA-256: `c73e59fdb354b6697fbe9fe0b317cf365f9b8da7fa74441f6ac102671f3d3976`
- Provider trace SHA-256: `44fe783d73ebc91c32e631de519929dd2dcc5b505f79dc67d558d1302f1e2020`

### record-005 — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.record_id
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `0b7507ae1b2ce2ff7d2be19983158f954325c80d1c764e88115b393c9c06dfbd`
- Source trace SHA-256: `c73e59fdb354b6697fbe9fe0b317cf365f9b8da7fa74441f6ac102671f3d3976`
- Provider trace SHA-256: `44fe783d73ebc91c32e631de519929dd2dcc5b505f79dc67d558d1302f1e2020`

## Hashes

- Fixture SHA-256: `0b7507ae1b2ce2ff7d2be19983158f954325c80d1c764e88115b393c9c06dfbd`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `c73e59fdb354b6697fbe9fe0b317cf365f9b8da7fa74441f6ac102671f3d3976`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `44fe783d73ebc91c32e631de519929dd2dcc5b505f79dc67d558d1302f1e2020`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `02d6bb154d637c85e88c7c1332bc05590901a6e477710741e93744756f37fcb4`
- Analysis SHA-256 (canonical T008 classifier output): `85de5ea4bcb1807cb90cc1b977d2fd402cdab9f52d8635e2dc58dc29716cf012`
- Envelope canonical SHA-256: `75c401f564ea2258f679c2123575272b4594e701e026beaa1801f60521c24b7f`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `3a3af74320c05ea943f9cb983cee64fb9248b7bc0608d30accf5cf663707914a`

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
