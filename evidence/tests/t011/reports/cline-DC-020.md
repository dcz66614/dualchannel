# DualChannel Forensic Report — DC-020 / cline

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `cline-DC-020`
- Client: cline (version 3.0.74)
- Fixture: DC-020 (category structured, expected disposition MODEL_VISIBLE)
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
| currency-020 | PRESERVED | $.structuredContent.currency | $.structuredContent.currency | SYNTHETIC-CUR-020 | ["SYNTHETIC-CUR-020"] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.currency; provider-request.json:$.structuredContent.currency |
| order-020 | PRESERVED | $.structuredContent.order_id | $.structuredContent.order_id | DCF-020-ORDER | ["DCF-020-ORDER"] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.order_id; provider-request.json:$.structuredContent.order_id |
| total-020 | PRESERVED | $.structuredContent.total | $.structuredContent.total | 99.5 | [99.5] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.total; provider-request.json:$.structuredContent.total |

### currency-020 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.currency
- Provider evidence: provider-request.json:$.structuredContent.currency
- Fixture SHA-256: `a2678363f5ff2c72f194762e33a32f267619524a221b13f2436dea22a1fe3ac8`
- Source trace SHA-256: `80c737fd40ac43a79d476b21813a36a0a4b3ab7641701e252f781863ba85cec7`
- Provider trace SHA-256: `b26cf2ff1abcd985e11fa5dc462bc1a9123b3de5b145fcab98dc99219d17c839`

### order-020 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.order_id
- Provider evidence: provider-request.json:$.structuredContent.order_id
- Fixture SHA-256: `a2678363f5ff2c72f194762e33a32f267619524a221b13f2436dea22a1fe3ac8`
- Source trace SHA-256: `80c737fd40ac43a79d476b21813a36a0a4b3ab7641701e252f781863ba85cec7`
- Provider trace SHA-256: `b26cf2ff1abcd985e11fa5dc462bc1a9123b3de5b145fcab98dc99219d17c839`

### total-020 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.total
- Provider evidence: provider-request.json:$.structuredContent.total
- Fixture SHA-256: `a2678363f5ff2c72f194762e33a32f267619524a221b13f2436dea22a1fe3ac8`
- Source trace SHA-256: `80c737fd40ac43a79d476b21813a36a0a4b3ab7641701e252f781863ba85cec7`
- Provider trace SHA-256: `b26cf2ff1abcd985e11fa5dc462bc1a9123b3de5b145fcab98dc99219d17c839`

## Hashes

- Fixture SHA-256: `a2678363f5ff2c72f194762e33a32f267619524a221b13f2436dea22a1fe3ac8`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `80c737fd40ac43a79d476b21813a36a0a4b3ab7641701e252f781863ba85cec7`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `b26cf2ff1abcd985e11fa5dc462bc1a9123b3de5b145fcab98dc99219d17c839`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `4b880f4b17e6b0b6befbb2044ed559017516783effcb3eaab661dee4683c8ddb`
- Analysis SHA-256 (canonical T008 classifier output): `6b0b6745ac99977b8c9b97ade70b4c970cf825d40cae0490493376fb4e982845`
- Envelope canonical SHA-256: `54a69858b9044825a0d9f46941a28a66085e81366fddb14bd37d35084e218da7`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `5e5aca03d73efe79bfaae6f820132358466ee7316b1e646bc35dfdd9ed95efc4`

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
