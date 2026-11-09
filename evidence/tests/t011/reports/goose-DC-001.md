# DualChannel Forensic Report — DC-001 / goose

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `goose-DC-001`
- Client: goose (version 1.57.0)
- Fixture: DC-001 (category text, expected disposition MODEL_VISIBLE)
- Retention rate: 100.0% (1/1 required facts preserved)
- Prediction agreement: 1/1 (classifier vs fixture expected classification)
- Oracle agreement: 1/1 (independent Python Oracle vs classifier, 1 facts checked)

## Classification counts

| Classification | Count |
| --- | ---: |
| PRESERVED | 1 |
| MISSING | 0 |
| DUPLICATED | 0 |
| REWRITTEN | 0 |
| CONFLICTED | 0 |
| EXPECTED_CLIENT_HANDLED | 0 |
| CAPTURE_INCOMPLETE | 0 |

## Facts

| Fact | Classification | Source paths | Provider paths | Expected value | Observed values | Count (observed / allowed) | Oracle | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| text-001 | PRESERVED | $.content[0].text | <text> | The synthetic record value is SYNTHETIC-VALUE-001-ALPHA. | ["The synthetic record value is SYNTHETIC-VALUE-001-ALPHA."] | 1 / 1 | AGREE | mcp-response.json:$.content[0].text; provider-request.json:messages[] role=tool content (flattened text) |

### text-001 — PRESERVED

- Witness: value present in the flattened tool text
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.content[0].text
- Provider evidence: provider-request.json:messages[] role=tool content (flattened text)
- Fixture SHA-256: `292c25664db2664add3931936913b403cbd4023471f84056aafefdfe5b5365a5`
- Source trace SHA-256: `3974d35fc33da7c02a41192b219bbc3af9f521ae41b4b064c1500ea7bfd4aab5`
- Provider trace SHA-256: `19fc9569691548b608e594dc26d072c9e3f8d1ce26e2d672037d5c715c3c3a8f`

## Hashes

- Fixture SHA-256: `292c25664db2664add3931936913b403cbd4023471f84056aafefdfe5b5365a5`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `3974d35fc33da7c02a41192b219bbc3af9f521ae41b4b064c1500ea7bfd4aab5`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `19fc9569691548b608e594dc26d072c9e3f8d1ce26e2d672037d5c715c3c3a8f`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `5951f977ae30f84d8872b9b1e4df1fb18c423ebbbaa81a7563294b64fd78eb7d`
- Analysis SHA-256 (canonical T008 classifier output): `54aa00d173f7b5726d9a4e4cbc9610c4876747b0295141d36158bfc05d4438e7`
- Envelope canonical SHA-256: `366bfacaa81f2df10f77e6828b22aa82ce5d210249061b52aba485b764a00c22`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `05d7ef5ab6e9d6f0d881c995c4048ac8891104089a41b59200aa68a9c68deead`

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
