# DualChannel Forensic Report — DC-002 / cline

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `cline-DC-002`
- Client: cline (version 3.0.74)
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
| line-002-first | PRESERVED | $.content[0].text | $.content[0].text | First synthetic line SYNTHETIC-VALUE-002-FIRST. | ["First synthetic line SYNTHETIC-VALUE-002-FIRST."] | 1 / 1 | AGREE | mcp-response.json:$.content[0].text; provider-request.json:$.content[0].text |
| line-002-second | PRESERVED | $.content[1].text | $.content[1].text | Second synthetic line SYNTHETIC-VALUE-002-SECOND. | ["Second synthetic line SYNTHETIC-VALUE-002-SECOND."] | 1 / 1 | AGREE | mcp-response.json:$.content[1].text; provider-request.json:$.content[1].text |
| line-002-third | PRESERVED | $.content[2].text | $.content[2].text | Third synthetic line SYNTHETIC-VALUE-002-THIRD. | ["Third synthetic line SYNTHETIC-VALUE-002-THIRD."] | 1 / 1 | AGREE | mcp-response.json:$.content[2].text; provider-request.json:$.content[2].text |

### line-002-first — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.content[0].text
- Provider evidence: provider-request.json:$.content[0].text
- Fixture SHA-256: `84955501c4bc765802984a79c141f0b857ff17f5bc14b7ec44a19894abd55829`
- Source trace SHA-256: `75d442eac5351f0459b65c72c72e964865acd198d071af22c89ae2743c05b6ca`
- Provider trace SHA-256: `560e6e80102fbe10cf46b513ab774df9aff684bff4dc71e7c7af4e65bcf6f79d`

### line-002-second — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.content[1].text
- Provider evidence: provider-request.json:$.content[1].text
- Fixture SHA-256: `84955501c4bc765802984a79c141f0b857ff17f5bc14b7ec44a19894abd55829`
- Source trace SHA-256: `75d442eac5351f0459b65c72c72e964865acd198d071af22c89ae2743c05b6ca`
- Provider trace SHA-256: `560e6e80102fbe10cf46b513ab774df9aff684bff4dc71e7c7af4e65bcf6f79d`

### line-002-third — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.content[2].text
- Provider evidence: provider-request.json:$.content[2].text
- Fixture SHA-256: `84955501c4bc765802984a79c141f0b857ff17f5bc14b7ec44a19894abd55829`
- Source trace SHA-256: `75d442eac5351f0459b65c72c72e964865acd198d071af22c89ae2743c05b6ca`
- Provider trace SHA-256: `560e6e80102fbe10cf46b513ab774df9aff684bff4dc71e7c7af4e65bcf6f79d`

## Hashes

- Fixture SHA-256: `84955501c4bc765802984a79c141f0b857ff17f5bc14b7ec44a19894abd55829`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `75d442eac5351f0459b65c72c72e964865acd198d071af22c89ae2743c05b6ca`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `560e6e80102fbe10cf46b513ab774df9aff684bff4dc71e7c7af4e65bcf6f79d`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `c36640452126caeff7f2063fd6a5ed17e70d30c25c1730359e91f04346384cb2`
- Analysis SHA-256 (canonical T008 classifier output): `9cd3b99589b46098e95307aa0f7f58d3ad9b269687c8177dc214d1e648197227`
- Envelope canonical SHA-256: `a737b41323fbc8846b948a3676d36d9efcead10a69b13adea0600ecf581854ec`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `0c4156668bccf43edc6cc66e2da2a51110df455ea1e46f33737335318e910aa3`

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
