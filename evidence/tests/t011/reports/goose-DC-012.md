# DualChannel Forensic Report — DC-012 / goose

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `goose-DC-012`
- Client: goose (version 1.57.0)
- Fixture: DC-012 (category nested-json, expected disposition MODEL_VISIBLE)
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
| deep-012 | MISSING | $.structuredContent.a.b.c.d.required_deep | — | SYNTHETIC-VALUE-012-DEEP | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.a.b.c.d.required_deep; provider-request.json:messages[] role=tool content (inspected; no matching value) |
| empty-012 | MISSING | $.structuredContent.empty_val | — | null | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.empty_val; provider-request.json:messages[] role=tool content (inspected; no matching value) |
| present-012 | MISSING | $.structuredContent.present | — | SYNTHETIC-VALUE-012-PRESENT | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.present; provider-request.json:messages[] role=tool content (inspected; no matching value) |

### deep-012 — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.a.b.c.d.required_deep
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `2eef621a6d5e15f71023dddb7413ca8da860e7f9bbcc98b9bce3e2cec3d36c2d`
- Source trace SHA-256: `600e789570a225ba31a3f616be2d9bcfe7e3423f8fb9c436cd8d05747eebba1c`
- Provider trace SHA-256: `5411950658e9306b7d7d4674e593e9c6093d48297387069a696b9a75acbb525b`

### empty-012 — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.empty_val
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `2eef621a6d5e15f71023dddb7413ca8da860e7f9bbcc98b9bce3e2cec3d36c2d`
- Source trace SHA-256: `600e789570a225ba31a3f616be2d9bcfe7e3423f8fb9c436cd8d05747eebba1c`
- Provider trace SHA-256: `5411950658e9306b7d7d4674e593e9c6093d48297387069a696b9a75acbb525b`

### present-012 — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.present
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `2eef621a6d5e15f71023dddb7413ca8da860e7f9bbcc98b9bce3e2cec3d36c2d`
- Source trace SHA-256: `600e789570a225ba31a3f616be2d9bcfe7e3423f8fb9c436cd8d05747eebba1c`
- Provider trace SHA-256: `5411950658e9306b7d7d4674e593e9c6093d48297387069a696b9a75acbb525b`

## Hashes

- Fixture SHA-256: `2eef621a6d5e15f71023dddb7413ca8da860e7f9bbcc98b9bce3e2cec3d36c2d`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `600e789570a225ba31a3f616be2d9bcfe7e3423f8fb9c436cd8d05747eebba1c`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `5411950658e9306b7d7d4674e593e9c6093d48297387069a696b9a75acbb525b`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `1ab7258ba60d1cbfc8d57e56d500de980742548ad081d8c360f8325848d76b32`
- Analysis SHA-256 (canonical T008 classifier output): `60fce11c355749695e6810fb59d5057e0cbebff6d31c15b3e20c9f501b6a5321`
- Envelope canonical SHA-256: `052070ee11bc25f2ac4cfcef98850c7ac06d78088718c61dd33a79950d68daa3`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `085cff9ac6f0ade65e336a36b32e67f2f2979486af9b7fce18e1c3870a4b5ef1`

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
