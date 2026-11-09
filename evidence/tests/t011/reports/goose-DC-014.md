# DualChannel Forensic Report — DC-014 / goose

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `goose-DC-014`
- Client: goose (version 1.57.0)
- Fixture: DC-014 (category image, expected disposition MODEL_VISIBLE)
- Retention rate: 0.0% (0/4 required facts preserved)
- Prediction agreement: 4/4 (classifier vs fixture expected classification)
- Oracle agreement: 4/4 (independent Python Oracle vs classifier, 4 facts checked)

## Classification counts

| Classification | Count |
| --- | ---: |
| PRESERVED | 0 |
| MISSING | 4 |
| DUPLICATED | 0 |
| REWRITTEN | 0 |
| CONFLICTED | 0 |
| EXPECTED_CLIENT_HANDLED | 0 |
| CAPTURE_INCOMPLETE | 0 |

## Facts

| Fact | Classification | Source paths | Provider paths | Expected value | Observed values | Count (observed / allowed) | Oracle | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| image-014-a | MISSING | $.content[0].data | — | 4ff6ab670a58c14270e034e2090d9a432caa263a14e0a25785386b0c12f880b5 | [] | 0 / 1 | AGREE | mcp-response.json:$.content[0].data; provider-request.json:messages[] role=tool content (inspected; no matching value) |
| image-014-b | MISSING | $.content[1].data | — | 6a34118ba2e0bf5da5ab14cb63b121e2e8b2987a876668a9b2f9c30e1357470b | [] | 0 / 1 | AGREE | mcp-response.json:$.content[1].data; provider-request.json:messages[] role=tool content (inspected; no matching value) |
| image-id-014-a | MISSING | $.structuredContent.image_ids[0] | — | IMG-DC-014-A | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.image_ids[0]; provider-request.json:messages[] role=tool content (inspected; no matching value) |
| image-id-014-b | MISSING | $.structuredContent.image_ids[1] | — | IMG-DC-014-B | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.image_ids[1]; provider-request.json:messages[] role=tool content (inspected; no matching value) |

### image-014-a — MISSING

- Witness: no image block carries the expected data
- Representation: image-data; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.content[0].data
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `7cf81b1c5c3402b4287d778fada4aa87bbd2b7422c17000a0833c05ff9274804`
- Source trace SHA-256: `645129cf63815f2c44585fac12a7dabaad18dfd78224b7433642699b7ddfb488`
- Provider trace SHA-256: `12ee7772929fe128cc129dd4ca8bad29791f46094bb47d94ac369dbb3513afdf`

### image-014-b — MISSING

- Witness: no image block carries the expected data
- Representation: image-data; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.content[1].data
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `7cf81b1c5c3402b4287d778fada4aa87bbd2b7422c17000a0833c05ff9274804`
- Source trace SHA-256: `645129cf63815f2c44585fac12a7dabaad18dfd78224b7433642699b7ddfb488`
- Provider trace SHA-256: `12ee7772929fe128cc129dd4ca8bad29791f46094bb47d94ac369dbb3513afdf`

### image-id-014-a — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.image_ids[0]
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `7cf81b1c5c3402b4287d778fada4aa87bbd2b7422c17000a0833c05ff9274804`
- Source trace SHA-256: `645129cf63815f2c44585fac12a7dabaad18dfd78224b7433642699b7ddfb488`
- Provider trace SHA-256: `12ee7772929fe128cc129dd4ca8bad29791f46094bb47d94ac369dbb3513afdf`

### image-id-014-b — MISSING

- Witness: expected value absent from the provider request
- Representation: none; conflict origin: none
- Expected classification: MISSING; agrees with expected: true
- Oracle: AGREE (oracle classification MISSING, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.image_ids[1]
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `7cf81b1c5c3402b4287d778fada4aa87bbd2b7422c17000a0833c05ff9274804`
- Source trace SHA-256: `645129cf63815f2c44585fac12a7dabaad18dfd78224b7433642699b7ddfb488`
- Provider trace SHA-256: `12ee7772929fe128cc129dd4ca8bad29791f46094bb47d94ac369dbb3513afdf`

## Hashes

- Fixture SHA-256: `7cf81b1c5c3402b4287d778fada4aa87bbd2b7422c17000a0833c05ff9274804`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `645129cf63815f2c44585fac12a7dabaad18dfd78224b7433642699b7ddfb488`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `12ee7772929fe128cc129dd4ca8bad29791f46094bb47d94ac369dbb3513afdf`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `80de309f91f288f6ff87943b9c06f2d1cc4f6097e772ac11747b4e9c4bd1958e`
- Analysis SHA-256 (canonical T008 classifier output): `16f1ca04434bd3764ada4d77a136d40ac6b512f37648d7329d64979b921294e6`
- Envelope canonical SHA-256: `d7155c7caf17733b3abd95c2f8578ba4002c1e925a967479bb4e4d90827e9550`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `1a45c5f3f92ef8fdda9e3cdcce7a56cd0095fa24044f01f1ec9a9049e4c43abf`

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
