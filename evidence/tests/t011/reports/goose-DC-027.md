# DualChannel Forensic Report — DC-027 / goose

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `goose-DC-027`
- Client: goose (version 1.57.0)
- Fixture: DC-027 (category error, expected disposition MODEL_VISIBLE)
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
| error-027 | PRESERVED | $.content[0].text | <text> | SYNTHETIC-ERROR-027 | ["SYNTHETIC-ERROR-027"] | 1 / 1 | AGREE | mcp-response.json:$.content[0].text; provider-request.json:messages[] role=tool content (flattened text) |

### error-027 — PRESERVED

- Witness: value present in the flattened tool text
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.content[0].text
- Provider evidence: provider-request.json:messages[] role=tool content (flattened text)
- Fixture SHA-256: `5595e8a0ff732ff4e145ff714c417a16155f6a1bee8d33f4d0c42f8f685f73ac`
- Source trace SHA-256: `2adee544c5a8bd0ea89f9e2ebbac04963dc28ca353aed054198665db509a9133`
- Provider trace SHA-256: `47e9c3724b15b8db87247f6d9033db5e57fb649ff7d180cb5c479f7e635a675c`

## Hashes

- Fixture SHA-256: `5595e8a0ff732ff4e145ff714c417a16155f6a1bee8d33f4d0c42f8f685f73ac`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `2adee544c5a8bd0ea89f9e2ebbac04963dc28ca353aed054198665db509a9133`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `47e9c3724b15b8db87247f6d9033db5e57fb649ff7d180cb5c479f7e635a675c`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `46c2feeb6ffae0ab6aadef73e16e0176524be813b1143f99ad192332fcf7571b`
- Analysis SHA-256 (canonical T008 classifier output): `618d5c0994a6bbdc4496514ff52b71496b13fc2c46b1ccfcdb2b391937dd26a2`
- Envelope canonical SHA-256: `4ec746ccbce86b1492eef570d0571450b97f7153a60f6980b48c09ee4b2a1d09`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `79982a93273ce2d3aa280266daf28aca365d0178a55da594a04562c0e68cf8b5`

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
