# DualChannel Forensic Report — DC-028 / cline

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `cline-DC-028`
- Client: cline (version 3.0.74)
- Fixture: DC-028 (category error, expected disposition MODEL_VISIBLE)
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
| code-028 | PRESERVED | $.structuredContent.error.code | $.structuredContent.error.code | SYNTHETIC-ERR-028 | ["SYNTHETIC-ERR-028"] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.error.code; provider-request.json:$.structuredContent.error.code |
| message-028 | PRESERVED | $.structuredContent.error.message | $.structuredContent.error.message | SYNTHETIC-ERROR-028 | ["SYNTHETIC-ERROR-028"] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.error.message; provider-request.json:$.structuredContent.error.message |

### code-028 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.error.code
- Provider evidence: provider-request.json:$.structuredContent.error.code
- Fixture SHA-256: `e43f35bbffc37ee5687c829f55ed47bfc627cfc048ff5dc136c8027161f211fe`
- Source trace SHA-256: `ec459b5844db16fe15c1ac5f782f6a091e622246e20da55b82244313e370e4d3`
- Provider trace SHA-256: `13832aab55a7f1f3073917c6acd040d3c2bce17db1a528cb88707001374f9365`

### message-028 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.error.message
- Provider evidence: provider-request.json:$.structuredContent.error.message
- Fixture SHA-256: `e43f35bbffc37ee5687c829f55ed47bfc627cfc048ff5dc136c8027161f211fe`
- Source trace SHA-256: `ec459b5844db16fe15c1ac5f782f6a091e622246e20da55b82244313e370e4d3`
- Provider trace SHA-256: `13832aab55a7f1f3073917c6acd040d3c2bce17db1a528cb88707001374f9365`

## Hashes

- Fixture SHA-256: `e43f35bbffc37ee5687c829f55ed47bfc627cfc048ff5dc136c8027161f211fe`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `ec459b5844db16fe15c1ac5f782f6a091e622246e20da55b82244313e370e4d3`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `13832aab55a7f1f3073917c6acd040d3c2bce17db1a528cb88707001374f9365`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `a89e8a59c86bc977dc71e5ef29a89f83f7e1cb351c84e4213557d9f80036937f`
- Analysis SHA-256 (canonical T008 classifier output): `d068dd0c95ac019d1441bbd0b69b40d39f21b92981f5cd0d63589d9a5a355270`
- Envelope canonical SHA-256: `ca6f8b35e7e8fbb4ee72228df48cfeef537802fa1073a06b7ee99fe95330ab56`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `59d8f032f6fa1a9a45bbc22a354e0d963d618f21cd6e0d96c6a0fbcbe5e4efad`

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
