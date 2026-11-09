# DualChannel Forensic Report — DC-006 / goose

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `goose-DC-006`
- Client: goose (version 1.57.0)
- Fixture: DC-006 (category text, expected disposition MODEL_VISIBLE)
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
| head-006 | PRESERVED | $.content[0].text | <text> | SYNTHETIC-VALUE-006-HEAD | ["SYNTHETIC-VALUE-006-HEAD"] | 1 / 1 | AGREE | mcp-response.json:$.content[0].text; provider-request.json:messages[] role=tool content (flattened text) |
| tail-006 | PRESERVED | $.content[0].text, $.structuredContent.tail | <text> | SYNTHETIC-VALUE-006-TAIL | ["SYNTHETIC-VALUE-006-TAIL"] | 1 / 1 | AGREE | mcp-response.json:$.content[0].text; mcp-response.json:$.structuredContent.tail; provider-request.json:messages[] role=tool content (flattened text) |

### head-006 — PRESERVED

- Witness: value present in the flattened tool text
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.content[0].text
- Provider evidence: provider-request.json:messages[] role=tool content (flattened text)
- Fixture SHA-256: `dc985c4441cc055a5406679e2015e174bccb4ed58f8744195685c5ca5f78be17`
- Source trace SHA-256: `00d9b968a85fa0200d29c2742f5e36ee8fcbf4cf29107f522d86239533a5ef5e`
- Provider trace SHA-256: `ff4a1d4930d5622cc8027a8a8fc272d27b3bf7d6e71b1d26a4dd51bac8cc9094`

### tail-006 — PRESERVED

- Witness: value present in the flattened tool text
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.content[0].text; mcp-response.json:$.structuredContent.tail
- Provider evidence: provider-request.json:messages[] role=tool content (flattened text)
- Fixture SHA-256: `dc985c4441cc055a5406679e2015e174bccb4ed58f8744195685c5ca5f78be17`
- Source trace SHA-256: `00d9b968a85fa0200d29c2742f5e36ee8fcbf4cf29107f522d86239533a5ef5e`
- Provider trace SHA-256: `ff4a1d4930d5622cc8027a8a8fc272d27b3bf7d6e71b1d26a4dd51bac8cc9094`

## Hashes

- Fixture SHA-256: `dc985c4441cc055a5406679e2015e174bccb4ed58f8744195685c5ca5f78be17`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `00d9b968a85fa0200d29c2742f5e36ee8fcbf4cf29107f522d86239533a5ef5e`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `ff4a1d4930d5622cc8027a8a8fc272d27b3bf7d6e71b1d26a4dd51bac8cc9094`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `09105d2e132c7b44041382f25059d3f99f562d1d9a7bd3300de5d45ce25354e3`
- Analysis SHA-256 (canonical T008 classifier output): `862748ee56bbd4ecee88f730db3db5de572850dec917c81a5ca3cb92560852d2`
- Envelope canonical SHA-256: `b6758563f955e13bb79ff8b3da2e2436f7e2d220d47e1f828840c95ac4d36c44`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `1034dcb745eede2d93d8bbc6ce973fa69f56c21d17307af57f5a65940e405bc7`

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
