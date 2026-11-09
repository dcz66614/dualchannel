# DualChannel Forensic Report — DC-022 / goose

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `goose-DC-022`
- Client: goose (version 1.57.0)
- Fixture: DC-022 (category structured, expected disposition MODEL_VISIBLE)
- Retention rate: 0.0% (0/2 required facts preserved)
- Prediction agreement: 2/2 (classifier vs fixture expected classification)
- Oracle agreement: 2/2 (independent Python Oracle vs classifier, 2 facts checked)

## Classification counts

| Classification | Count |
| --- | ---: |
| PRESERVED | 0 |
| MISSING | 2 |
| DUPLICATED | 0 |
| REWRITTEN | 0 |
| CONFLICTED | 0 |
| EXPECTED_CLIENT_HANDLED | 0 |
| CAPTURE_INCOMPLETE | 0 |

## Facts

| Fact | Classification | Source paths | Provider paths | Expected value | Observed values | Count (observed / allowed) | Oracle | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| score-022 | MISSING | $.structuredContent.report.score | — | 88.5 | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.report.score; provider-request.json:messages[] role=tool content (inspected; no matching value) |
| title-022 | MISSING | $.structuredContent.report.title | — | SYNTHETIC-REPORT-022 | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.report.title; provider-request.json:messages[] role=tool content (inspected; no matching value) |

### score-022 — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.report.score
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `7e042be4f6792551e06f174af521654d313f030acd8e1c43dcb045487ed22e73`
- Source trace SHA-256: `f15840b0cc00f523d2bee2d9bf1d4199a600a24efed09233d684510793411194`
- Provider trace SHA-256: `955b7bae03bcc472db3b0215427084b9b874b35ce134adb6b0a662458c5280e4`

### title-022 — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.report.title
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `7e042be4f6792551e06f174af521654d313f030acd8e1c43dcb045487ed22e73`
- Source trace SHA-256: `f15840b0cc00f523d2bee2d9bf1d4199a600a24efed09233d684510793411194`
- Provider trace SHA-256: `955b7bae03bcc472db3b0215427084b9b874b35ce134adb6b0a662458c5280e4`

## Hashes

- Fixture SHA-256: `7e042be4f6792551e06f174af521654d313f030acd8e1c43dcb045487ed22e73`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `f15840b0cc00f523d2bee2d9bf1d4199a600a24efed09233d684510793411194`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `955b7bae03bcc472db3b0215427084b9b874b35ce134adb6b0a662458c5280e4`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `d42cb9e92bc1507162e562e11f1fede1437c95ac9ea52d63157b83a0373cc15b`
- Analysis SHA-256 (canonical T008 classifier output): `73fea03987a63f1a3c3328c64a3e93b8ab2266db88af260a21b2f1c0786e2aab`
- Envelope canonical SHA-256: `34fe83bbef813dd91094bce46b789c2e961165120b6824206420c71075eba930`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `80f7a3269501e628d832202d1e26d48398c1eb72d61ea7bf3ec56e5d75c7bfec`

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
