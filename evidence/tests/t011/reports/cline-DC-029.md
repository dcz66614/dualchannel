# DualChannel Forensic Report — DC-029 / cline

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `cline-DC-029`
- Client: cline (version 3.0.74)
- Fixture: DC-029 (category error, expected disposition MODEL_VISIBLE)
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
| code-029 | PRESERVED | $.error.code | <text> | -32602 | [-32602] | 1 / 1 | AGREE | mcp-response.json:$.error.code; provider-request.json:messages[] role=tool content (flattened text) |
| message-029 | PRESERVED | $.error.message | <text> | Invalid params | ["Invalid params"] | 1 / 1 | AGREE | mcp-response.json:$.error.message; provider-request.json:messages[] role=tool content (flattened text) |

### code-029 — PRESERVED

- Witness: value present in the flattened tool text
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.error.code
- Provider evidence: provider-request.json:messages[] role=tool content (flattened text)
- Fixture SHA-256: `7dc2fabdfc5ea74bfb60b962e3b17b88a50c78a74907082e9282b033572353f8`
- Source trace SHA-256: `dc5351880797725c2a7716126f126fc7649a242ff671b12ea5c6e4cbee30f4ff`
- Provider trace SHA-256: `616f0f062b86f47698257c4afed51e749b2f21f8034ca101f2bb9361dd90effd`

### message-029 — PRESERVED

- Witness: value present in the flattened tool text
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.error.message
- Provider evidence: provider-request.json:messages[] role=tool content (flattened text)
- Fixture SHA-256: `7dc2fabdfc5ea74bfb60b962e3b17b88a50c78a74907082e9282b033572353f8`
- Source trace SHA-256: `dc5351880797725c2a7716126f126fc7649a242ff671b12ea5c6e4cbee30f4ff`
- Provider trace SHA-256: `616f0f062b86f47698257c4afed51e749b2f21f8034ca101f2bb9361dd90effd`

## Hashes

- Fixture SHA-256: `7dc2fabdfc5ea74bfb60b962e3b17b88a50c78a74907082e9282b033572353f8`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `dc5351880797725c2a7716126f126fc7649a242ff671b12ea5c6e4cbee30f4ff`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `616f0f062b86f47698257c4afed51e749b2f21f8034ca101f2bb9361dd90effd`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `d727e15eebb40e75a03e373cb73618e62fa0ca883d56e6aa683461c68ba6ee43`
- Analysis SHA-256 (canonical T008 classifier output): `c6715a4f6d448861bcbd9ce429f06db5f6ade88b2592ca5a38bbd4e28ba1fb51`
- Envelope canonical SHA-256: `2d083139d9a3f6723341eae486ea8ada58351f453c55f6bd349f5b92e182682a`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `7a48fb4339d343a8a6211ab3a1912066f0c09141ec8a7c2ecdf9720b5b4a5b98`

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
