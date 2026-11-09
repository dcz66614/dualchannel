# T004 verify:pass-through — report

- stamp: 2026-11-08_03-35-07-872
- combinations: 4/4 linkable
- per-combination checks: 32/32 passed
- golden (direct vs proxy, DC-019): PASS — directSha256=31f9b07dee7b6b8b37b0614e8ba57ddeffe161dd790364d3d19a7217411cf2d1 proxySha256=31f9b07dee7b6b8b37b0614e8ba57ddeffe161dd790364d3d19a7217411cf2d1 frames=3 bytes=668
- overall: PASS

## Per-combination results

### cline DC-001 — LINKABLE

- runId: T004-cline-DC-001-2026-11-08_03-35-07-872
- mcpRequestId: 3; providerRequestIndex: 2; containsToolResult: true
- mcpResponseSha256: 3974d35fc33da7c02a41192b219bbc3af9f521ae41b4b064c1500ea7bfd4aab5
- providerBodySha256: 8d2fe05cdac06b6542662ec71679d6119aadcc98b8bc308b917ccf0a66fd866a
- canonicalSha256: 3389208fe7e85567e32e2d90aea3539860e0c52678fe46a85a84c51ddb2ab2ca
- captureErrors: 0
- checks: 8/8 passed

### goose DC-001 — LINKABLE

- runId: T004-goose-DC-001-2026-11-08_03-35-07-872
- mcpRequestId: 3; providerRequestIndex: 3; containsToolResult: true
- mcpResponseSha256: 3974d35fc33da7c02a41192b219bbc3af9f521ae41b4b064c1500ea7bfd4aab5
- providerBodySha256: 02ea0e6508ed568cfc6adfedadd30e99be32d0014e0ed01e46529179d0ff3619
- canonicalSha256: d2f4f3c279cae2324e1452a1ba9cebc8e8fc448b072f7b557b8554d70d2c26c5
- captureErrors: 0
- checks: 8/8 passed

### cline DC-019 — LINKABLE

- runId: T004-cline-DC-019-2026-11-08_03-35-07-872
- mcpRequestId: 3; providerRequestIndex: 2; containsToolResult: true
- mcpResponseSha256: 563797ea23255a7b6ab160067a466deb86adfa469d3ada189d18938a04b8b042
- providerBodySha256: f07655fefa1592aecec34331aba5426a1c6220de868f5c318e9abea737645417
- canonicalSha256: f40731c1a8b3547a7d2eadf9d93c16d14d2e50736b2c3bdd4f79b463000e5795
- captureErrors: 0
- checks: 8/8 passed

### goose DC-019 — LINKABLE

- runId: T004-goose-DC-019-2026-11-08_03-35-07-872
- mcpRequestId: 3; providerRequestIndex: 3; containsToolResult: true
- mcpResponseSha256: 563797ea23255a7b6ab160067a466deb86adfa469d3ada189d18938a04b8b042
- providerBodySha256: 32cace4d8cadcb554bf905cb1a2582f2e8bc4d6362db95da675c08d2f658eac9
- canonicalSha256: b858020545777a594964f2bc380803a825f3bc6f9d7f6a5791e0e371d16fe280
- captureErrors: 0
- checks: 8/8 passed

## Notes

- Envelopes in this run were built with the T004 src/capture/capture-envelope module (dualchannel.capture.v1).
- Raw hashes are over the exact bytes saved in mcp-request.json / mcp-response.json / provider-request.json; checkEnvelopeHashes recomputes them from those files.
- Canonical hashes exclude runId, timestamps, temporary ports, process ids and absolute paths (IMPLEMENTATION_PLAN §7.2/§8.2).
- S0 evidence under evidence/s0/ was not touched by this script.
