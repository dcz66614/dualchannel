# DualChannel Forensic Report — DC-009 / goose

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `goose-DC-009`
- Client: goose (version 1.57.0)
- Fixture: DC-009 (category nested-json, expected disposition MODEL_VISIBLE)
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
| id-009 | PRESERVED | $.content[0].text, $.structuredContent.id | <text> | DCF-009-A | ["DCF-009-A"] | 1 / 1 | AGREE | mcp-response.json:$.content[0].text; mcp-response.json:$.structuredContent.id; provider-request.json:messages[] role=tool content (flattened text) |
| value-009 | PRESERVED | $.content[0].text, $.structuredContent.value | <text> | SYNTHETIC-VALUE-009-A | ["SYNTHETIC-VALUE-009-A"] | 1 / 1 | AGREE | mcp-response.json:$.content[0].text; mcp-response.json:$.structuredContent.value; provider-request.json:messages[] role=tool content (flattened text) |

### id-009 — PRESERVED

- Witness: value present in the flattened tool text
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.content[0].text; mcp-response.json:$.structuredContent.id
- Provider evidence: provider-request.json:messages[] role=tool content (flattened text)
- Fixture SHA-256: `ec6b47660c6999fa48dffca87dead5d5e8caefd22715a8f0c4303dd0c53c393c`
- Source trace SHA-256: `027d6b30eb5bcf13a7fd849e9f61701d95b6197a46ad5fdc51c47d297b5a2635`
- Provider trace SHA-256: `784c5b00aae57f975502d207b1075739d72d3535cce413b35fd752adfd1ca49e`

### value-009 — PRESERVED

- Witness: value present in the flattened tool text
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.content[0].text; mcp-response.json:$.structuredContent.value
- Provider evidence: provider-request.json:messages[] role=tool content (flattened text)
- Fixture SHA-256: `ec6b47660c6999fa48dffca87dead5d5e8caefd22715a8f0c4303dd0c53c393c`
- Source trace SHA-256: `027d6b30eb5bcf13a7fd849e9f61701d95b6197a46ad5fdc51c47d297b5a2635`
- Provider trace SHA-256: `784c5b00aae57f975502d207b1075739d72d3535cce413b35fd752adfd1ca49e`

## Hashes

- Fixture SHA-256: `ec6b47660c6999fa48dffca87dead5d5e8caefd22715a8f0c4303dd0c53c393c`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `027d6b30eb5bcf13a7fd849e9f61701d95b6197a46ad5fdc51c47d297b5a2635`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `784c5b00aae57f975502d207b1075739d72d3535cce413b35fd752adfd1ca49e`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `16500c0f71c60480e9b9c6a4c77c7c8a2f1438fc1fd88ee400b20d47ad5d647c`
- Analysis SHA-256 (canonical T008 classifier output): `a7e9e9fc784516b6e894a530e5a98acda4df20a4dd439b55c85196d41e6941ff`
- Envelope canonical SHA-256: `046c8cb83e85522d7debbdd0eb29c11f4a61caa539467b095a1b9ca03c3a6698`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `c7fd58f6c0358015c4d9065081e768aa60f5fd7b40397b1f685522c02e908517`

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
