# DualChannel Forensic Report — DC-009 / cline

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `cline-DC-009`
- Client: cline (version 3.0.74)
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
| id-009 | PRESERVED | $.content[0].text, $.structuredContent.id | $.content[0].text, $.structuredContent.id | DCF-009-A | ["DCF-009-A"] | 2 / 2 | AGREE | mcp-response.json:$.content[0].text; mcp-response.json:$.structuredContent.id; provider-request.json:$.content[0].text; provider-request.json:$.structuredContent.id |
| value-009 | PRESERVED | $.content[0].text, $.structuredContent.value | $.content[0].text, $.structuredContent.value | SYNTHETIC-VALUE-009-A | ["SYNTHETIC-VALUE-009-A"] | 2 / 2 | AGREE | mcp-response.json:$.content[0].text; mcp-response.json:$.structuredContent.value; provider-request.json:$.content[0].text; provider-request.json:$.structuredContent.value |

### id-009 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 2)
- Source evidence: mcp-response.json:$.content[0].text; mcp-response.json:$.structuredContent.id
- Provider evidence: provider-request.json:$.content[0].text; provider-request.json:$.structuredContent.id
- Fixture SHA-256: `ec6b47660c6999fa48dffca87dead5d5e8caefd22715a8f0c4303dd0c53c393c`
- Source trace SHA-256: `027d6b30eb5bcf13a7fd849e9f61701d95b6197a46ad5fdc51c47d297b5a2635`
- Provider trace SHA-256: `21a8076548f9be15052884b899b67f703804efa2d4adb0c1cfa9489909efaeed`

### value-009 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 2)
- Source evidence: mcp-response.json:$.content[0].text; mcp-response.json:$.structuredContent.value
- Provider evidence: provider-request.json:$.content[0].text; provider-request.json:$.structuredContent.value
- Fixture SHA-256: `ec6b47660c6999fa48dffca87dead5d5e8caefd22715a8f0c4303dd0c53c393c`
- Source trace SHA-256: `027d6b30eb5bcf13a7fd849e9f61701d95b6197a46ad5fdc51c47d297b5a2635`
- Provider trace SHA-256: `21a8076548f9be15052884b899b67f703804efa2d4adb0c1cfa9489909efaeed`

## Hashes

- Fixture SHA-256: `ec6b47660c6999fa48dffca87dead5d5e8caefd22715a8f0c4303dd0c53c393c`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `027d6b30eb5bcf13a7fd849e9f61701d95b6197a46ad5fdc51c47d297b5a2635`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `21a8076548f9be15052884b899b67f703804efa2d4adb0c1cfa9489909efaeed`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `6e79f65006da1a3a4dee540395f96976d3ee16bf2b6ee7900fdde19bf0a60c97`
- Analysis SHA-256 (canonical T008 classifier output): `732704f3c67b7684affb89f91fd88c12f453ab38c26da10e20af3c686a17cc48`
- Envelope canonical SHA-256: `45c9efdbab4ccfa8607c2375cef00f9f75e7dcfd263e2d2303b93c9acf2fa0c8`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `10e4f3407d8b42b398525dbd6d3de38b643c1dfaefc0a452dff5a80203ba3d20`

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
