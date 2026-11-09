# DualChannel Forensic Report — DC-003 / cline

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `cline-DC-003`
- Client: cline (version 3.0.74)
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
| text-003-full | PRESERVED | $.content[0].text | $.content[0].text | 中文合成记录：SYNTHETIC-VALUE-003-中文，café — naïve — ☃ snowman，标点！！ | ["中文合成记录：SYNTHETIC-VALUE-003-中文，café — naïve — ☃ snowman，标点！！"] | 1 / 1 | AGREE | mcp-response.json:$.content[0].text; provider-request.json:$.content[0].text |
| token-003 | PRESERVED | $.content[0].text | $.content[0].text | SYNTHETIC-VALUE-003-中文 | ["SYNTHETIC-VALUE-003-中文"] | 1 / 1 | AGREE | mcp-response.json:$.content[0].text; provider-request.json:$.content[0].text |

### text-003-full — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.content[0].text
- Provider evidence: provider-request.json:$.content[0].text
- Fixture SHA-256: `15fc494d223525a7d3426ced31c365cd1cebf335d4d7545acae5b639430b0ba6`
- Source trace SHA-256: `692e02c6abcbaeca309a1dc26c6da8007151476f0e03af0f09a094d1cdeae80a`
- Provider trace SHA-256: `d64d906ed03667081b7b8b2ed92cf6328e4273560fafe39fea26a3aeaa648b75`

### token-003 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.content[0].text
- Provider evidence: provider-request.json:$.content[0].text
- Fixture SHA-256: `15fc494d223525a7d3426ced31c365cd1cebf335d4d7545acae5b639430b0ba6`
- Source trace SHA-256: `692e02c6abcbaeca309a1dc26c6da8007151476f0e03af0f09a094d1cdeae80a`
- Provider trace SHA-256: `d64d906ed03667081b7b8b2ed92cf6328e4273560fafe39fea26a3aeaa648b75`

## Hashes

- Fixture SHA-256: `15fc494d223525a7d3426ced31c365cd1cebf335d4d7545acae5b639430b0ba6`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `692e02c6abcbaeca309a1dc26c6da8007151476f0e03af0f09a094d1cdeae80a`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `d64d906ed03667081b7b8b2ed92cf6328e4273560fafe39fea26a3aeaa648b75`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `993ecfae2994f1fde349c8816a7eea754b546fd28941aa8d51412b923858240a`
- Analysis SHA-256 (canonical T008 classifier output): `5af05db088a1e61a67814eb5d1c5a6aa3b44c2a55e329044bab3844238a07799`
- Envelope canonical SHA-256: `d697e6f51b9fc72edbd1caa8091d737b1a3d8ee6f40df6ea04969cadd60d7940`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `a7be8c6bf7db6c779d706d93c4796ca30ea4ecb4ae33b9c459b4b0262f0b9431`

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
