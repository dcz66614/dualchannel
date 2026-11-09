# DualChannel Forensic Report — DC-019 / goose

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `goose-DC-019`
- Client: goose (version 1.57.0)
- Fixture: DC-019 (category structured, expected disposition MODEL_VISIBLE)
- Retention rate: 0.0% (0/5 required facts preserved)
- Prediction agreement: 5/5 (classifier vs fixture expected classification)
- Oracle agreement: 5/5 (independent Python Oracle vs classifier, 5 facts checked)

## Classification counts

| Classification | Count |
| --- | ---: |
| PRESERVED | 0 |
| MISSING | 5 |
| DUPLICATED | 0 |
| REWRITTEN | 0 |
| CONFLICTED | 0 |
| EXPECTED_CLIENT_HANDLED | 0 |
| CAPTURE_INCOMPLETE | 0 |

## Facts

| Fact | Classification | Source paths | Provider paths | Expected value | Observed values | Count (observed / allowed) | Oracle | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| count-019 | MISSING | $.structuredContent.count | — | 2 | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.count; provider-request.json:messages[] role=tool content (inspected; no matching value) |
| id-019-a | MISSING | $.structuredContent.items[0].id | — | DCF-019-A | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.items[0].id; provider-request.json:messages[] role=tool content (inspected; no matching value) |
| id-019-b | MISSING | $.structuredContent.items[1].id | — | DCF-019-B | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.items[1].id; provider-request.json:messages[] role=tool content (inspected; no matching value) |
| value-019-a | MISSING | $.structuredContent.items[0].value | — | SYNTHETIC-VALUE-A | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.items[0].value; provider-request.json:messages[] role=tool content (inspected; no matching value) |
| value-019-b | MISSING | $.structuredContent.items[1].value | — | SYNTHETIC-VALUE-B | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.items[1].value; provider-request.json:messages[] role=tool content (inspected; no matching value) |

### count-019 — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.count
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `6f01ec40b09fd29effaa3f564470d6909baa27a0d64792a9cee614dab9cece7f`
- Source trace SHA-256: `563797ea23255a7b6ab160067a466deb86adfa469d3ada189d18938a04b8b042`
- Provider trace SHA-256: `79899077fba56bff425fae3b63d13334e5be7096b5e45e526b5d390fbb7ae049`

### id-019-a — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.items[0].id
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `6f01ec40b09fd29effaa3f564470d6909baa27a0d64792a9cee614dab9cece7f`
- Source trace SHA-256: `563797ea23255a7b6ab160067a466deb86adfa469d3ada189d18938a04b8b042`
- Provider trace SHA-256: `79899077fba56bff425fae3b63d13334e5be7096b5e45e526b5d390fbb7ae049`

### id-019-b — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.items[1].id
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `6f01ec40b09fd29effaa3f564470d6909baa27a0d64792a9cee614dab9cece7f`
- Source trace SHA-256: `563797ea23255a7b6ab160067a466deb86adfa469d3ada189d18938a04b8b042`
- Provider trace SHA-256: `79899077fba56bff425fae3b63d13334e5be7096b5e45e526b5d390fbb7ae049`

### value-019-a — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.items[0].value
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `6f01ec40b09fd29effaa3f564470d6909baa27a0d64792a9cee614dab9cece7f`
- Source trace SHA-256: `563797ea23255a7b6ab160067a466deb86adfa469d3ada189d18938a04b8b042`
- Provider trace SHA-256: `79899077fba56bff425fae3b63d13334e5be7096b5e45e526b5d390fbb7ae049`

### value-019-b — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.items[1].value
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `6f01ec40b09fd29effaa3f564470d6909baa27a0d64792a9cee614dab9cece7f`
- Source trace SHA-256: `563797ea23255a7b6ab160067a466deb86adfa469d3ada189d18938a04b8b042`
- Provider trace SHA-256: `79899077fba56bff425fae3b63d13334e5be7096b5e45e526b5d390fbb7ae049`

## Hashes

- Fixture SHA-256: `6f01ec40b09fd29effaa3f564470d6909baa27a0d64792a9cee614dab9cece7f`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `563797ea23255a7b6ab160067a466deb86adfa469d3ada189d18938a04b8b042`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `79899077fba56bff425fae3b63d13334e5be7096b5e45e526b5d390fbb7ae049`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `32d07797a54ffb16c7f8e1c8cd7fe2cfe08133ed8438b1bf6cf10167051cd096`
- Analysis SHA-256 (canonical T008 classifier output): `d48a076e61ab27c06b61c52ce08c9c86bd47651c9cecd5bdf46b140c7c4b5784`
- Envelope canonical SHA-256: `c6e313ae7d79761df47334b07870a727fb0811fb4235c46129c04920dd474e90`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `fd97d82de652bfad205d8bdabce511ac81f01013fb5794af71092ee12c8b5fc9`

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
