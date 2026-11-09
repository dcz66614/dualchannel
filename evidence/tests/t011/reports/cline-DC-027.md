# DualChannel Forensic Report — DC-027 / cline

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `cline-DC-027`
- Client: cline (version 3.0.74)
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
| error-027 | PRESERVED | $.content[0].text | $.content[0].text | SYNTHETIC-ERROR-027 | ["SYNTHETIC-ERROR-027"] | 1 / 1 | AGREE | mcp-response.json:$.content[0].text; provider-request.json:$.content[0].text |

### error-027 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.content[0].text
- Provider evidence: provider-request.json:$.content[0].text
- Fixture SHA-256: `5595e8a0ff732ff4e145ff714c417a16155f6a1bee8d33f4d0c42f8f685f73ac`
- Source trace SHA-256: `2adee544c5a8bd0ea89f9e2ebbac04963dc28ca353aed054198665db509a9133`
- Provider trace SHA-256: `44df1657aa5b96e135fdb913815fbca9bef487594c0929cd919f27ab1c8f3545`

## Hashes

- Fixture SHA-256: `5595e8a0ff732ff4e145ff714c417a16155f6a1bee8d33f4d0c42f8f685f73ac`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `2adee544c5a8bd0ea89f9e2ebbac04963dc28ca353aed054198665db509a9133`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `44df1657aa5b96e135fdb913815fbca9bef487594c0929cd919f27ab1c8f3545`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `49e3262f932e3ca2110e73d3c5698da2682a3efc333b983262655240814a6a48`
- Analysis SHA-256 (canonical T008 classifier output): `18af3cffc22a66d4fcb4e0787147c8f3e862e06a9bb19a518d728ce4db062077`
- Envelope canonical SHA-256: `f64cdab79534715f70a052a7eae6ba03b26b9fb2778502693caa991cb6f41538`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `12b0e3d4c3c133499d9a0d18683fa1ee59a38ce42cc16afa55680e06626aca71`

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
