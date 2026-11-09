# DualChannel Forensic Report — DC-020 / goose

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `goose-DC-020`
- Client: goose (version 1.57.0)
- Fixture: DC-020 (category structured, expected disposition MODEL_VISIBLE)
- Retention rate: 0.0% (0/3 required facts preserved)
- Prediction agreement: 3/3 (classifier vs fixture expected classification)
- Oracle agreement: 3/3 (independent Python Oracle vs classifier, 3 facts checked)

## Classification counts

| Classification | Count |
| --- | ---: |
| PRESERVED | 0 |
| MISSING | 3 |
| DUPLICATED | 0 |
| REWRITTEN | 0 |
| CONFLICTED | 0 |
| EXPECTED_CLIENT_HANDLED | 0 |
| CAPTURE_INCOMPLETE | 0 |

## Facts

| Fact | Classification | Source paths | Provider paths | Expected value | Observed values | Count (observed / allowed) | Oracle | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| currency-020 | MISSING | $.structuredContent.currency | — | SYNTHETIC-CUR-020 | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.currency; provider-request.json:messages[] role=tool content (inspected; no matching value) |
| order-020 | MISSING | $.structuredContent.order_id | — | DCF-020-ORDER | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.order_id; provider-request.json:messages[] role=tool content (inspected; no matching value) |
| total-020 | MISSING | $.structuredContent.total | — | 99.5 | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.total; provider-request.json:messages[] role=tool content (inspected; no matching value) |

### currency-020 — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.currency
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `a2678363f5ff2c72f194762e33a32f267619524a221b13f2436dea22a1fe3ac8`
- Source trace SHA-256: `80c737fd40ac43a79d476b21813a36a0a4b3ab7641701e252f781863ba85cec7`
- Provider trace SHA-256: `65b3d491ba65aecf10c9b5a5c2656079f88b85fd59607fca4da906ba889378e5`

### order-020 — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.order_id
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `a2678363f5ff2c72f194762e33a32f267619524a221b13f2436dea22a1fe3ac8`
- Source trace SHA-256: `80c737fd40ac43a79d476b21813a36a0a4b3ab7641701e252f781863ba85cec7`
- Provider trace SHA-256: `65b3d491ba65aecf10c9b5a5c2656079f88b85fd59607fca4da906ba889378e5`

### total-020 — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.total
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `a2678363f5ff2c72f194762e33a32f267619524a221b13f2436dea22a1fe3ac8`
- Source trace SHA-256: `80c737fd40ac43a79d476b21813a36a0a4b3ab7641701e252f781863ba85cec7`
- Provider trace SHA-256: `65b3d491ba65aecf10c9b5a5c2656079f88b85fd59607fca4da906ba889378e5`

## Hashes

- Fixture SHA-256: `a2678363f5ff2c72f194762e33a32f267619524a221b13f2436dea22a1fe3ac8`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `80c737fd40ac43a79d476b21813a36a0a4b3ab7641701e252f781863ba85cec7`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `65b3d491ba65aecf10c9b5a5c2656079f88b85fd59607fca4da906ba889378e5`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `d0719935f5425e6c9272f25f40c6eecb67a38ab4c1af7703f6ffd45c8c02cac9`
- Analysis SHA-256 (canonical T008 classifier output): `9ddd554f15d7ba8a5e8bdfd64dc2b6fe82a026f74c57904bc462f233234f004c`
- Envelope canonical SHA-256: `707cb62f5ea6c4778050f12f2461bb23815bf6fb7ebdd511810ba8fa9dad93d3`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `615baecd79a058015e5c74c84c3e1472a0fdb45f8fca447318b7f16af9145cb6`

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
