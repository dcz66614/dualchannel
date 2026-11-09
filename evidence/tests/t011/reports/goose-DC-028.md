# DualChannel Forensic Report — DC-028 / goose

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `goose-DC-028`
- Client: goose (version 1.57.0)
- Fixture: DC-028 (category error, expected disposition MODEL_VISIBLE)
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
| code-028 | MISSING | $.structuredContent.error.code | — | SYNTHETIC-ERR-028 | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.error.code; provider-request.json:messages[] role=tool content (inspected; no matching value) |
| message-028 | MISSING | $.structuredContent.error.message | — | SYNTHETIC-ERROR-028 | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.error.message; provider-request.json:messages[] role=tool content (inspected; no matching value) |

### code-028 — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.error.code
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `e43f35bbffc37ee5687c829f55ed47bfc627cfc048ff5dc136c8027161f211fe`
- Source trace SHA-256: `ec459b5844db16fe15c1ac5f782f6a091e622246e20da55b82244313e370e4d3`
- Provider trace SHA-256: `ecbe51786db8ad5dce89a82cfa7599bebbf5696478ba879fcb32130502b55a9a`

### message-028 — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.error.message
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `e43f35bbffc37ee5687c829f55ed47bfc627cfc048ff5dc136c8027161f211fe`
- Source trace SHA-256: `ec459b5844db16fe15c1ac5f782f6a091e622246e20da55b82244313e370e4d3`
- Provider trace SHA-256: `ecbe51786db8ad5dce89a82cfa7599bebbf5696478ba879fcb32130502b55a9a`

## Hashes

- Fixture SHA-256: `e43f35bbffc37ee5687c829f55ed47bfc627cfc048ff5dc136c8027161f211fe`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `ec459b5844db16fe15c1ac5f782f6a091e622246e20da55b82244313e370e4d3`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `ecbe51786db8ad5dce89a82cfa7599bebbf5696478ba879fcb32130502b55a9a`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `1fca682157ef67ea048152be5d66ac9b09db52d0b24ffb19476ab3ba6e3b1f98`
- Analysis SHA-256 (canonical T008 classifier output): `a68791d76b09fc0451392dd77b7e460886cc43ec18f1ec46178e7fcd919abec3`
- Envelope canonical SHA-256: `8282889f50efbf0f3496e4344af4a1cec5204425d3b9a9965296ae3716be92cd`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `e54f0ae032d85598af692d723c7e2afacc0aad38ba7d2b5220e588bd27a663ab`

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
