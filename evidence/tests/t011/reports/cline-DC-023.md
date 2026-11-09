# DualChannel Forensic Report — DC-023 / cline

Standalone report. Readable without the Dashboard: every conclusion below carries its fact id, classification, values and the original evidence location (`mcp-response.json:<path>` / `provider-request.json:<path>`).

- Report ID: `cline-DC-023`
- Client: cline (version 3.0.74)
- Fixture: DC-023 (category structured, expected disposition MODEL_VISIBLE)
- Retention rate: 100.0% (2/2 required facts preserved)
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
| absent-023 | PRESERVED | $.structuredContent.absent_key | — | null | [] | 0 / 1 | AGREE | mcp-response.json:$.structuredContent.absent_key; provider-request.json:messages[] role=tool content (inspected; no matching value) |
| null-023 | PRESERVED | $.structuredContent.explicit_null | $.structuredContent.explicit_null | null | [null] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.explicit_null; provider-request.json:$.structuredContent.explicit_null |
| present-023 | PRESERVED | $.structuredContent.present | $.structuredContent.present | SYNTHETIC-VALUE-023-PRESENT | ["SYNTHETIC-VALUE-023-PRESENT"] | 1 / 1 | AGREE | mcp-response.json:$.structuredContent.present; provider-request.json:$.structuredContent.present |

### absent-023 — PRESERVED

- Witness: optional fact absent in the source and consistently absent in the Provider request
- Representation: none; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 0)
- Source evidence: mcp-response.json:$.structuredContent.absent_key
- Provider evidence: provider-request.json:messages[] role=tool content (inspected; no matching value)
- Fixture SHA-256: `ae94dc960ead76e4acac329474ac4a76c421807d1d1dffcb9b83956ec2751b4e`
- Source trace SHA-256: `a2889ddf69bfdcad6a7f2057af07ed4e0b207b964dc4ea4f6cb560b4c675a535`
- Provider trace SHA-256: `cf5e847dd88ac7aaedcffbca0971d1c296928a17e86cfaff3690885a31581556`

### null-023 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.explicit_null
- Provider evidence: provider-request.json:$.structuredContent.explicit_null
- Fixture SHA-256: `ae94dc960ead76e4acac329474ac4a76c421807d1d1dffcb9b83956ec2751b4e`
- Source trace SHA-256: `a2889ddf69bfdcad6a7f2057af07ed4e0b207b964dc4ea4f6cb560b4c675a535`
- Provider trace SHA-256: `cf5e847dd88ac7aaedcffbca0971d1c296928a17e86cfaff3690885a31581556`

### present-023 — PRESERVED

- Witness: expected value present at a declared path with matching type
- Representation: json; conflict origin: none
- Expected classification: PRESERVED; agrees with expected: true
- Oracle: AGREE (oracle classification PRESERVED, multiplicity 1)
- Source evidence: mcp-response.json:$.structuredContent.present
- Provider evidence: provider-request.json:$.structuredContent.present
- Fixture SHA-256: `ae94dc960ead76e4acac329474ac4a76c421807d1d1dffcb9b83956ec2751b4e`
- Source trace SHA-256: `a2889ddf69bfdcad6a7f2057af07ed4e0b207b964dc4ea4f6cb560b4c675a535`
- Provider trace SHA-256: `cf5e847dd88ac7aaedcffbca0971d1c296928a17e86cfaff3690885a31581556`

## Hashes

- Fixture SHA-256: `ae94dc960ead76e4acac329474ac4a76c421807d1d1dffcb9b83956ec2751b4e`
- Source trace SHA-256 (raw `mcp-response.json` bytes): `a2889ddf69bfdcad6a7f2057af07ed4e0b207b964dc4ea4f6cb560b4c675a535`
- Provider trace SHA-256 (raw `provider-request.json` bytes): `cf5e847dd88ac7aaedcffbca0971d1c296928a17e86cfaff3690885a31581556`
- Provider body canonical SHA-256 (normalized, rules N1–N6): `809643a0dbb8922124b3dba761551fd54e8bacb5d39d24c7a5f7094e725bd105`
- Analysis SHA-256 (canonical T008 classifier output): `704b53e5ed3006e8474431837d4aa066ac06a2ecc09d23dfdc94bbb4feb688de`
- Envelope canonical SHA-256: `1bfbf3ff7ce8388494ff1a926a8516970a1b6673ccd0b5c9a3700a542c804d7c`
- Report hash (SHA-256 of the canonical report JSON without `reportHash` and without `sourceRunId`): `bcd72f4d52c3ade3e13bc57d9daf02408def805da46ec9df611f83873167eb14`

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
