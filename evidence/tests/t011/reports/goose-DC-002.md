# DualChannel Forensic Report — DC-002 / goose

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `goose-DC-002`
- Client: goose (version 1.57.0)
- Fixture: DC-002 (category text, expected disposition MODEL_VISIBLE)
- Retention rate: 100.0% (3/3 required facts preserved)
- Prediction agreement: 3/3 (classifier vs fixture expected classification)
- Oracle agreement: 3/3 (independent Python Oracle vs classifier, 3 facts checked)

## Classification counts

| Classification | Count |
| --- | ---: |
| PRESERVED | 3 |
| MISSING | 0 |
| DUPLICATED | 0 |
| REWRITTEN | 0 |
| CONFLICTED | 0 |
| EXPECTED_CLIENT_HANDLED | 0 |
| CAPTURE_INCOMPLETE | 0 |

## Facts

| Fact | Classification | Source paths | Provider paths | Expected value | Observed values | Count (observed / allowed) | Oracle | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| line-002-first | PRESERVED | $.content[0].text | <text> | First synthetic line SYNTHETIC-VALUE-002-FIRST. | ["First synthetic line SYNTHETIC-VALUE-002-FIRST."] | 1 / 1 | AGREE | mcp-response.json:$.content[0].text; provider-request.json:messages[] role=tool content (flattened text) |
| line-002-second | PRESERVED | $.content[1].text | <text> | Second synthetic line SYNTHETIC-VALUE-002-SECOND. | ["Second synthetic line SYNTHETIC-VALUE-002-SECOND."] | 1 / 1 | AGREE | mcp-response.json:$.content[1].text; provider-request.json:messages[] role=tool content (flattened text) |
| line-002-third | PRESERVED | $.content[2].text | <text> | Third synthetic line SYNTHETIC-VALUE-002-THIRD. | ["Third synthetic line SYNTHETIC-VALUE-002-THIRD."] | 1 / 1 | AGREE | mcp-response.json:$.content[2].text; provider-request.json:messages[] role=tool content (flattened text) |

### line-002-first — PRESERVED

- Witness: value present in the flattened tool text
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.content[0].text
- Provider evidence: provider-request.json:messages[] role=tool content (flattened text)
- Fixture SHA-256: `84955501c4bc765802984a79c141f0b857ff17f5bc14b7ec44a19894abd55829`
- Source trace SHA-256: `75d442eac5351f0459b65c72c72e964865acd198d071af22c89ae2743c05b6ca`
- Provider trace SHA-256: `ababbc0024923e9fd70022eeff12e473afabd36db1e76a39b90aa06e4b51a492`

### line-002-second — PRESERVED

- Witness: value present in the flattened tool text
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.content[1].text
- Provider evidence: provider-request.json:messages[] role=tool content (flattened text)
- Fixture SHA-256: `84955501c4bc765802984a79c141f0b857ff17f5bc14b7ec44a19894abd55829`
- Source trace SHA-256: `75d442eac5351f0459b65c72c72e964865acd198d071af22c89ae2743c05b6ca`
- Provider trace SHA-256: `ababbc0024923e9fd70022eeff12e473afabd36db1e76a39b90aa06e4b51a492`

### line-002-third — PRESERVED

- Witness: value present in the flattened tool text
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.content[2].text
- Provider evidence: provider-request.json:messages[] role=tool content (flattened text)
- Fixture SHA-256: `84955501c4bc765802984a79c141f0b857ff17f5bc14b7ec44a19894abd55829`
- Source trace SHA-256: `75d442eac5351f0459b65c72c72e964865acd198d071af22c89ae2743c05b6ca`
- Provider trace SHA-256: `ababbc0024923e9fd70022eeff12e473afabd36db1e76a39b90aa06e4b51a492`

## Hashes

- Fixture SHA-256: `84955501c4bc765802984a79c141f0b857ff17f5bc14b7ec44a19894abd55829`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `75d442eac5351f0459b65c72c72e964865acd198d071af22c89ae2743c05b6ca`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `ababbc0024923e9fd70022eeff12e473afabd36db1e76a39b90aa06e4b51a492`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `20cc459efaf2a166a55af8047e6c6e0a0c3d5ac1f125b34fc22ac9859ee1d2ab`
- Analysis SHA-256 (canonical T008 classifier output): `a9e33ee8ff973c9ef9635bb80782ee2dd2e31bf758b231958ad4e26994f2fc95`
- Envelope canonical SHA-256: `30a1789d207966e604b38663ad70bf33478b7c5bad9c21b32d95cc89e789924d`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `e85687054d4c4bd168843ad66408997e38637bdb866ebc4ff3c7d8826c524bda`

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
