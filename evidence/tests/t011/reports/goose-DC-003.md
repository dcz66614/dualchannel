# DualChannel Forensic Report — DC-003 / goose

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `goose-DC-003`
- Client: goose (version 1.57.0)
- Fixture: DC-003 (category text, expected disposition MODEL_VISIBLE)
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
| text-003-full | PRESERVED | $.content[0].text | <text> | 中文合成记录：SYNTHETIC-VALUE-003-中文，café — naïve — ☃ snowman，标点！！ | ["中文合成记录：SYNTHETIC-VALUE-003-中文，café — naïve — ☃ snowman，标点！！"] | 1 / 1 | AGREE | mcp-response.json:$.content[0].text; provider-request.json:messages[] role=tool content (flattened text) |
| token-003 | PRESERVED | $.content[0].text | <text> | SYNTHETIC-VALUE-003-中文 | ["SYNTHETIC-VALUE-003-中文"] | 1 / 1 | AGREE | mcp-response.json:$.content[0].text; provider-request.json:messages[] role=tool content (flattened text) |

### text-003-full — PRESERVED

- Witness: value present in the flattened tool text
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.content[0].text
- Provider evidence: provider-request.json:messages[] role=tool content (flattened text)
- Fixture SHA-256: `15fc494d223525a7d3426ced31c365cd1cebf335d4d7545acae5b639430b0ba6`
- Source trace SHA-256: `692e02c6abcbaeca309a1dc26c6da8007151476f0e03af0f09a094d1cdeae80a`
- Provider trace SHA-256: `03a41243f0a5be76c89931daef76ec71c7429becf32da8f0f444da39fb50d3ec`

### token-003 — PRESERVED

- Witness: value present in the flattened tool text
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.content[0].text
- Provider evidence: provider-request.json:messages[] role=tool content (flattened text)
- Fixture SHA-256: `15fc494d223525a7d3426ced31c365cd1cebf335d4d7545acae5b639430b0ba6`
- Source trace SHA-256: `692e02c6abcbaeca309a1dc26c6da8007151476f0e03af0f09a094d1cdeae80a`
- Provider trace SHA-256: `03a41243f0a5be76c89931daef76ec71c7429becf32da8f0f444da39fb50d3ec`

## Hashes

- Fixture SHA-256: `15fc494d223525a7d3426ced31c365cd1cebf335d4d7545acae5b639430b0ba6`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `692e02c6abcbaeca309a1dc26c6da8007151476f0e03af0f09a094d1cdeae80a`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `03a41243f0a5be76c89931daef76ec71c7429becf32da8f0f444da39fb50d3ec`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `b25e4cfadf828e667159dcca83fb65db9168b0c1f2b3063ad259a20dc4dbfc9b`
- Analysis SHA-256 (canonical T008 classifier output): `1c51882e4d6df8340535c287f4c07fc49cf322244afffb251eabb298db070a35`
- Envelope canonical SHA-256: `e563eee270a0542efb5466ca9798bbdb783f79b45ff36262b35cb155992eb840`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `55590fb9c7f1e90faddb434987936094704bb3db4a56d9988d8989f5cbaf7e4a`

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
