# DualChannel Forensic Report — DC-001 / cline

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `cline-DC-001`
- Client: cline (version 3.0.74)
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
| text-001 | PRESERVED | $.content[0].text | $.content[0].text | The synthetic record value is SYNTHETIC-VALUE-001-ALPHA. | ["The synthetic record value is SYNTHETIC-VALUE-001-ALPHA."] | 1 / 1 | AGREE | mcp-response.json:$.content[0].text; provider-request.json:$.content[0].text |

### text-001 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.content[0].text
- Provider evidence: provider-request.json:$.content[0].text
- Fixture SHA-256: `292c25664db2664add3931936913b403cbd4023471f84056aafefdfe5b5365a5`
- Source trace SHA-256: `3974d35fc33da7c02a41192b219bbc3af9f521ae41b4b064c1500ea7bfd4aab5`
- Provider trace SHA-256: `8d2fe05cdac06b6542662ec71679d6119aadcc98b8bc308b917ccf0a66fd866a`

## Hashes

- Fixture SHA-256: `292c25664db2664add3931936913b403cbd4023471f84056aafefdfe5b5365a5`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `3974d35fc33da7c02a41192b219bbc3af9f521ae41b4b064c1500ea7bfd4aab5`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `8d2fe05cdac06b6542662ec71679d6119aadcc98b8bc308b917ccf0a66fd866a`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `7b24149c18ec2d8bf153f5bc9bfa7662efcc55f8179e493415a3224b03a52dd3`
- Analysis SHA-256 (canonical T008 classifier output): `f8a28c6a1f56e87ecd310afd283ffb98788d96fdd6c41397b57252623df2ad04`
- Envelope canonical SHA-256: `3389208fe7e85567e32e2d90aea3539860e0c52678fe46a85a84c51ddb2ab2ca`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `1d0772c4710d4c3ae21fe250f63a0b87c78ad41a1753136a0356102cebe12199`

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
