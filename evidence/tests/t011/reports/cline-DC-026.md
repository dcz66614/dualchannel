# DualChannel Forensic Report — DC-026 / cline

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `cline-DC-026`
- Client: cline (version 3.0.74)
- Fixture: DC-026 (category structured, expected disposition MODEL_VISIBLE)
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
| id-026 | PRESERVED | $.content[0].text, $.structuredContent.id | $.content[0].text, $.structuredContent.id | DCF-026-A | ["DCF-026-A"] | 2 / 2 | AGREE | mcp-response.json:$.content[0].text; mcp-response.json:$.structuredContent.id; provider-request.json:$.content[0].text; provider-request.json:$.structuredContent.id |
| mirror-count-026 | PRESERVED | $.structuredContent.mirror_count | $.structuredContent.mirror_count | 2 | [2] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.mirror_count; provider-request.json:$.structuredContent.mirror_count |
| value-026 | PRESERVED | $.content[0].text, $.structuredContent.value | $.content[0].text, $.structuredContent.value | SYNTHETIC-VALUE-026-A | ["SYNTHETIC-VALUE-026-A"] | 2 / 2 | AGREE | mcp-response.json:$.content[0].text; mcp-response.json:$.structuredContent.value; provider-request.json:$.content[0].text; provider-request.json:$.structuredContent.value |

### id-026 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 2)
- Source evidence: mcp-response.json:$.content[0].text; mcp-response.json:$.structuredContent.id
- Provider evidence: provider-request.json:$.content[0].text; provider-request.json:$.structuredContent.id
- Fixture SHA-256: `bcb3fa6f4cb3972da8811e7ec8da036536f16d3f4b4596e9fc11ee3b1afeb5cf`
- Source trace SHA-256: `791e6cd657da0274df3ac8ebd20c43f96c8896faa13bbeb86b704a169efe0bdc`
- Provider trace SHA-256: `08e3c8bc998b6f789288b2fde50333ccb66b7413870db3dc0d97ef59ff297bd2`

### mirror-count-026 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.mirror_count
- Provider evidence: provider-request.json:$.structuredContent.mirror_count
- Fixture SHA-256: `bcb3fa6f4cb3972da8811e7ec8da036536f16d3f4b4596e9fc11ee3b1afeb5cf`
- Source trace SHA-256: `791e6cd657da0274df3ac8ebd20c43f96c8896faa13bbeb86b704a169efe0bdc`
- Provider trace SHA-256: `08e3c8bc998b6f789288b2fde50333ccb66b7413870db3dc0d97ef59ff297bd2`

### value-026 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: text; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 2)
- Source evidence: mcp-response.json:$.content[0].text; mcp-response.json:$.structuredContent.value
- Provider evidence: provider-request.json:$.content[0].text; provider-request.json:$.structuredContent.value
- Fixture SHA-256: `bcb3fa6f4cb3972da8811e7ec8da036536f16d3f4b4596e9fc11ee3b1afeb5cf`
- Source trace SHA-256: `791e6cd657da0274df3ac8ebd20c43f96c8896faa13bbeb86b704a169efe0bdc`
- Provider trace SHA-256: `08e3c8bc998b6f789288b2fde50333ccb66b7413870db3dc0d97ef59ff297bd2`

## Hashes

- Fixture SHA-256: `bcb3fa6f4cb3972da8811e7ec8da036536f16d3f4b4596e9fc11ee3b1afeb5cf`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `791e6cd657da0274df3ac8ebd20c43f96c8896faa13bbeb86b704a169efe0bdc`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `08e3c8bc998b6f789288b2fde50333ccb66b7413870db3dc0d97ef59ff297bd2`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `0e6c4f5c6c719013a0eb82b0a2d8de13b288adbaa11643a450c51b0422d106a4`
- Analysis SHA-256 (canonical T008 classifier output): `7c9f03edb38fb47e6bb8bfb371aca51af5ea160406969edbe4952e40482f4d24`
- Envelope canonical SHA-256: `f65844cc94f4d56bc9aaff16c2fb06826c81310fb393f053bc6086510f2258c4`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `66c4db85ffa5015294c254a4583ad709602a9095df3083ddede9bdfd3562ad63`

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
