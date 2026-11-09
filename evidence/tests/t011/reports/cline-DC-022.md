# DualChannel Forensic Report — DC-022 / cline

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `cline-DC-022`
- Client: cline (version 3.0.74)
- Fixture: DC-022 (category structured, expected disposition MODEL_VISIBLE)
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
| score-022 | PRESERVED | $.structuredContent.report.score | $.structuredContent.report.score | 88.5 | [88.5] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.report.score; provider-request.json:$.structuredContent.report.score |
| title-022 | PRESERVED | $.structuredContent.report.title | $.structuredContent.report.title | SYNTHETIC-REPORT-022 | ["SYNTHETIC-REPORT-022"] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.report.title; provider-request.json:$.structuredContent.report.title |

### score-022 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.report.score
- Provider evidence: provider-request.json:$.structuredContent.report.score
- Fixture SHA-256: `7e042be4f6792551e06f174af521654d313f030acd8e1c43dcb045487ed22e73`
- Source trace SHA-256: `f15840b0cc00f523d2bee2d9bf1d4199a600a24efed09233d684510793411194`
- Provider trace SHA-256: `ecbbd7bbb81f19754b4ec0cc19e9891f93a287d4313bfe206b40cbfedea88dfe`

### title-022 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.report.title
- Provider evidence: provider-request.json:$.structuredContent.report.title
- Fixture SHA-256: `7e042be4f6792551e06f174af521654d313f030acd8e1c43dcb045487ed22e73`
- Source trace SHA-256: `f15840b0cc00f523d2bee2d9bf1d4199a600a24efed09233d684510793411194`
- Provider trace SHA-256: `ecbbd7bbb81f19754b4ec0cc19e9891f93a287d4313bfe206b40cbfedea88dfe`

## Hashes

- Fixture SHA-256: `7e042be4f6792551e06f174af521654d313f030acd8e1c43dcb045487ed22e73`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `f15840b0cc00f523d2bee2d9bf1d4199a600a24efed09233d684510793411194`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `ecbbd7bbb81f19754b4ec0cc19e9891f93a287d4313bfe206b40cbfedea88dfe`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `ac17fb8119642e3f9ee510241d3e32763cf52a1e851454dfb1b73ebecbae6e55`
- Analysis SHA-256 (canonical T008 classifier output): `e2224159961f98e4b8526cf1bf2776d8e782ccb7c5a0197ad0372c9bb59e73d9`
- Envelope canonical SHA-256: `4c31baa4b0609b1dd1b84ff28553f8cf69a4f07972712c28287d021e16d48816`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `5901d99232eccdd5d7b870401a78e021a9110412f4566db57ba2de052b863286`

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
