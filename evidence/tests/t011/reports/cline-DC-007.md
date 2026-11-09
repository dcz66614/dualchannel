# DualChannel Forensic Report — DC-007 / cline

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `cline-DC-007`
- Client: cline (version 3.0.74)
- Fixture: DC-007 (category nested-json, expected disposition MODEL_VISIBLE)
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
| city-007 | PRESERVED | $.structuredContent.user.contact.city | $.structuredContent.user.contact.city | SYNTHETIC-CITY-007 | ["SYNTHETIC-CITY-007"] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.user.contact.city; provider-request.json:$.structuredContent.user.contact.city |
| email-007 | PRESERVED | $.structuredContent.user.contact.email | $.structuredContent.user.contact.email | synthetic-007@example.local | ["synthetic-007@example.local"] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.user.contact.email; provider-request.json:$.structuredContent.user.contact.email |
| name-007 | PRESERVED | $.structuredContent.user.name | $.structuredContent.user.name | SYNTHETIC-USER-007 | ["SYNTHETIC-USER-007"] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.user.name; provider-request.json:$.structuredContent.user.name |

### city-007 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.user.contact.city
- Provider evidence: provider-request.json:$.structuredContent.user.contact.city
- Fixture SHA-256: `008ed356b12f188a7d7e1f404db18e392ad4ffe49e74879d780f628bbc101b40`
- Source trace SHA-256: `9035a855fdd3c8a3cbd53d0a416fd9608024db26f48d735f872e1b119eb31839`
- Provider trace SHA-256: `08bce00f2e50933beac45cde8f6df02c58d71866e9ff65360bdff18aabc5acdf`

### email-007 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.user.contact.email
- Provider evidence: provider-request.json:$.structuredContent.user.contact.email
- Fixture SHA-256: `008ed356b12f188a7d7e1f404db18e392ad4ffe49e74879d780f628bbc101b40`
- Source trace SHA-256: `9035a855fdd3c8a3cbd53d0a416fd9608024db26f48d735f872e1b119eb31839`
- Provider trace SHA-256: `08bce00f2e50933beac45cde8f6df02c58d71866e9ff65360bdff18aabc5acdf`

### name-007 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.user.name
- Provider evidence: provider-request.json:$.structuredContent.user.name
- Fixture SHA-256: `008ed356b12f188a7d7e1f404db18e392ad4ffe49e74879d780f628bbc101b40`
- Source trace SHA-256: `9035a855fdd3c8a3cbd53d0a416fd9608024db26f48d735f872e1b119eb31839`
- Provider trace SHA-256: `08bce00f2e50933beac45cde8f6df02c58d71866e9ff65360bdff18aabc5acdf`

## Hashes

- Fixture SHA-256: `008ed356b12f188a7d7e1f404db18e392ad4ffe49e74879d780f628bbc101b40`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `9035a855fdd3c8a3cbd53d0a416fd9608024db26f48d735f872e1b119eb31839`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `08bce00f2e50933beac45cde8f6df02c58d71866e9ff65360bdff18aabc5acdf`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `0f93503d9597d26ff1ff707f1d3e96e13125295b1d38a7a4d23ee0def74bec15`
- Analysis SHA-256 (canonical T008 classifier output): `9e7ddbaa06c7e74c0d9fbd6761f1558076fabcde0ba3229be2879cd52be8c411`
- Envelope canonical SHA-256: `99809fe3c645b6ebf588a270bb563aacdef57a92baf4631d51118e5af1f82df1`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `87392e03bcd00614a9f13817839c6e2242d698598e6e1d776991a13aad7bd033`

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
