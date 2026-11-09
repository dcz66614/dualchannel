# DualChannel Forensic Report — DC-014 / cline

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `cline-DC-014`
- Client: cline (version 3.0.74)
- Fixture: DC-014 (category image, expected disposition MODEL_VISIBLE)
- Retention rate: 100.0% (4/4 required facts preserved)
- Prediction agreement: 4/4 (classifier vs fixture expected classification)
- Oracle agreement: 4/4 (independent Python Oracle vs classifier, 4 facts checked)

## Classification counts

| Classification | Count |
| --- | ---: |
| PRESERVED | 4 |
| MISSING | 0 |
| DUPLICATED | 0 |
| REWRITTEN | 0 |
| CONFLICTED | 0 |
| EXPECTED_CLIENT_HANDLED | 0 |
| CAPTURE_INCOMPLETE | 0 |

## Facts

| Fact | Classification | Source paths | Provider paths | Expected value | Observed values | Count (observed / allowed) | Oracle | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| image-014-a | PRESERVED | $.content[0].data | <image-block> | 4ff6ab670a58c14270e034e2090d9a432caa263a14e0a25785386b0c12f880b5 | ["4ff6ab670a58c14270e034e2090d9a432caa263a14e0a25785386b0c12f880b5"] | 1 / 1 | AGREE | mcp-response.json:$.content[0].data; provider-request.json:messages[] role=tool content (image block) |
| image-014-b | PRESERVED | $.content[1].data | <image-block> | 6a34118ba2e0bf5da5ab14cb63b121e2e8b2987a876668a9b2f9c30e1357470b | ["6a34118ba2e0bf5da5ab14cb63b121e2e8b2987a876668a9b2f9c30e1357470b"] | 1 / 1 | AGREE | mcp-response.json:$.content[1].data; provider-request.json:messages[] role=tool content (image block) |
| image-id-014-a | PRESERVED | $.structuredContent.image_ids[0] | $.structuredContent.image_ids[0] | IMG-DC-014-A | ["IMG-DC-014-A"] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.image_ids[0]; provider-request.json:$.structuredContent.image_ids[0] |
| image-id-014-b | PRESERVED | $.structuredContent.image_ids[1] | $.structuredContent.image_ids[1] | IMG-DC-014-B | ["IMG-DC-014-B"] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.image_ids[1]; provider-request.json:$.structuredContent.image_ids[1] |

### image-014-a — PRESERVED

- Witness: image block data SHA-256 matches the fixture
- Representation: image-data; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.content[0].data
- Provider evidence: provider-request.json:messages[] role=tool content (image block)
- Fixture SHA-256: `7cf81b1c5c3402b4287d778fada4aa87bbd2b7422c17000a0833c05ff9274804`
- Source trace SHA-256: `645129cf63815f2c44585fac12a7dabaad18dfd78224b7433642699b7ddfb488`
- Provider trace SHA-256: `8b2ab17d9de4efacfcfdf4d46cde5a3b78599fea124fe08ae0f5eea321e143c8`

### image-014-b — PRESERVED

- Witness: image block data SHA-256 matches the fixture
- Representation: image-data; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.content[1].data
- Provider evidence: provider-request.json:messages[] role=tool content (image block)
- Fixture SHA-256: `7cf81b1c5c3402b4287d778fada4aa87bbd2b7422c17000a0833c05ff9274804`
- Source trace SHA-256: `645129cf63815f2c44585fac12a7dabaad18dfd78224b7433642699b7ddfb488`
- Provider trace SHA-256: `8b2ab17d9de4efacfcfdf4d46cde5a3b78599fea124fe08ae0f5eea321e143c8`

### image-id-014-a — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.image_ids[0]
- Provider evidence: provider-request.json:$.structuredContent.image_ids[0]
- Fixture SHA-256: `7cf81b1c5c3402b4287d778fada4aa87bbd2b7422c17000a0833c05ff9274804`
- Source trace SHA-256: `645129cf63815f2c44585fac12a7dabaad18dfd78224b7433642699b7ddfb488`
- Provider trace SHA-256: `8b2ab17d9de4efacfcfdf4d46cde5a3b78599fea124fe08ae0f5eea321e143c8`

### image-id-014-b — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.image_ids[1]
- Provider evidence: provider-request.json:$.structuredContent.image_ids[1]
- Fixture SHA-256: `7cf81b1c5c3402b4287d778fada4aa87bbd2b7422c17000a0833c05ff9274804`
- Source trace SHA-256: `645129cf63815f2c44585fac12a7dabaad18dfd78224b7433642699b7ddfb488`
- Provider trace SHA-256: `8b2ab17d9de4efacfcfdf4d46cde5a3b78599fea124fe08ae0f5eea321e143c8`

## Hashes

- Fixture SHA-256: `7cf81b1c5c3402b4287d778fada4aa87bbd2b7422c17000a0833c05ff9274804`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `645129cf63815f2c44585fac12a7dabaad18dfd78224b7433642699b7ddfb488`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `8b2ab17d9de4efacfcfdf4d46cde5a3b78599fea124fe08ae0f5eea321e143c8`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `8f94e46de41a87a069e73ea41ec210f2b7b98d27c47fc709e852d55847e05a2f`
- Analysis SHA-256 (canonical T008 classifier output): `2395d2b1e0c9c2d691b0928e06621d8ec06cd4038641c5bffeb354e4aaca5aa8`
- Envelope canonical SHA-256: `5313835ca3faac82b4e80452d3f9008942a09f65875a5a2716c7bdca1acd1537`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `114aaa8e8ae882c6192748685c9a51a37c7157d031896e0609658d69cbe65af9`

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
