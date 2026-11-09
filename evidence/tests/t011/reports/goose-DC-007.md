# DualChannel Forensic Report — DC-007 / goose

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `goose-DC-007`
- Client: goose (version 1.57.0)
- Fixture: DC-007 (category nested-json, expected disposition MODEL_VISIBLE)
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
| city-007 | MISSING | $.structuredContent.user.contact.city | — | SYNTHETIC-CITY-007 | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.user.contact.city; provider-request.json:messages[] role=tool content (inspected; no matching value) |
| email-007 | MISSING | $.structuredContent.user.contact.email | — | synthetic-007@example.local | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.user.contact.email; provider-request.json:messages[] role=tool content (inspected; no matching value) |
| name-007 | MISSING | $.structuredContent.user.name | — | SYNTHETIC-USER-007 | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.user.name; provider-request.json:messages[] role=tool content (inspected; no matching value) |

### city-007 — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.user.contact.city
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `008ed356b12f188a7d7e1f404db18e392ad4ffe49e74879d780f628bbc101b40`
- Source trace SHA-256: `9035a855fdd3c8a3cbd53d0a416fd9608024db26f48d735f872e1b119eb31839`
- Provider trace SHA-256: `96d0b41a11bca0429bcec000f0847ee5b32016a6f6125417118d8a7eeaf47a15`

### email-007 — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.user.contact.email
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `008ed356b12f188a7d7e1f404db18e392ad4ffe49e74879d780f628bbc101b40`
- Source trace SHA-256: `9035a855fdd3c8a3cbd53d0a416fd9608024db26f48d735f872e1b119eb31839`
- Provider trace SHA-256: `96d0b41a11bca0429bcec000f0847ee5b32016a6f6125417118d8a7eeaf47a15`

### name-007 — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.user.name
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `008ed356b12f188a7d7e1f404db18e392ad4ffe49e74879d780f628bbc101b40`
- Source trace SHA-256: `9035a855fdd3c8a3cbd53d0a416fd9608024db26f48d735f872e1b119eb31839`
- Provider trace SHA-256: `96d0b41a11bca0429bcec000f0847ee5b32016a6f6125417118d8a7eeaf47a15`

## Hashes

- Fixture SHA-256: `008ed356b12f188a7d7e1f404db18e392ad4ffe49e74879d780f628bbc101b40`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `9035a855fdd3c8a3cbd53d0a416fd9608024db26f48d735f872e1b119eb31839`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `96d0b41a11bca0429bcec000f0847ee5b32016a6f6125417118d8a7eeaf47a15`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `7071e24263a82fed4bd5c3838f3c37c5e8522306e72c3367a2e320610a8dd8ca`
- Analysis SHA-256 (canonical T008 classifier output): `032de6a53cd2d321be5c6adda2cc9db23387050679b137ae55720057ccfd0788`
- Envelope canonical SHA-256: `dc43449b105e8a9f5b1b90f2381f0e56cfc3565c62ebf11c6bc36ec80f2bba51`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `278d4274d945b7b59c4c0b189c204312331e60a522c4ab8d8c5ed53fb8d0c48e`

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
