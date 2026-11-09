# DualChannel Forensic Report — 64-combination matrix (Cline × Goose × 32 fixtures)

Standalone report. Readable without the Dashboard. Each row links one client–fixture combination to its per-combo report hash; every per-combo report carries the fact-level evidence locations and hashes needed to re-check it.

- Report ID: `matrix-64`
- Matrix hash (SHA-256 of the canonical matrix JSON without `matrixHash`): `6c0b23f084ecac8f1695133faf3af2d9bc98d3d686ce486995a66c58b264803c`
- Total combinations: 64; facts total: 166
- Oracle agreement: 166/166 (166 facts checked)
- cline 3.0.74: 32 captures, 32 linkable, retention 98.8% (80/81 required facts preserved)
- goose 1.57.0: 32 captures, 32 linkable, retention 30.9% (25/81 required facts preserved)

## Classification counts (all combinations)

| Classification | Count |
| --- | ---: |
| PRESERVED | 108 |
| MISSING | 56 |
| DUPLICATED | 0 |
| REWRITTEN | 0 |
| CONFLICTED | 2 |
| EXPECTED_CLIENT_HANDLED | 0 |
| CAPTURE_INCOMPLETE | 0 |

## Combinations

| Client | Fixture | Report hash | Fixture SHA-256 | Source trace SHA-256 | Provider trace SHA-256 | Retention | Prediction | Oracle |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| cline | DC-001 | `1d0772c4710d4c3a…` | `292c25664db2664a…` | `3974d35fc33da7c0…` | `8d2fe05cdac06b65…` | 100.0% | 1/1 | 1/1 |
| cline | DC-002 | `0c4156668bccf43e…` | `84955501c4bc7658…` | `75d442eac5351f04…` | `560e6e80102fbe10…` | 100.0% | 3/3 | 3/3 |
| cline | DC-003 | `a7be8c6bf7db6c77…` | `15fc494d223525a7…` | `692e02c6abcbaeca…` | `d64d906ed0366708…` | 100.0% | 2/2 | 2/2 |
| cline | DC-004 | `5b8152e12269e07c…` | `3efcf679fb4f2bc4…` | `121a053aedd8a3a4…` | `b689c4bce055c744…` | 100.0% | 2/2 | 2/2 |
| cline | DC-005 | `4246115d52ea560f…` | `0b7507ae1b2ce2ff…` | `c73e59fdb354b669…` | `612e32efb331b148…` | 100.0% | 2/2 | 2/2 |
| cline | DC-006 | `c8ea4c0a0bdc2953…` | `dc985c4441cc055a…` | `00d9b968a85fa020…` | `ec02f2f97d94228c…` | 100.0% | 2/2 | 2/2 |
| cline | DC-007 | `87392e03bcd00614…` | `008ed356b12f188a…` | `9035a855fdd3c8a3…` | `08bce00f2e50933b…` | 100.0% | 3/3 | 3/3 |
| cline | DC-008 | `797c3c6a9374acd9…` | `0a253495b672fc77…` | `5595ee93e1cf7a6c…` | `02aee013bcc13e4c…` | 100.0% | 3/3 | 3/3 |
| cline | DC-009 | `10e4f3407d8b42b3…` | `ec6b47660c6999fa…` | `027d6b30eb5bcf13…` | `21a8076548f9be15…` | 100.0% | 2/2 | 2/2 |
| cline | DC-010 | `40afcdd4f10f9f92…` | `4b3b07df03f0e99c…` | `44aacfb21c16b87e…` | `f2a057d29314f765…` | 100.0% | 4/4 | 4/4 |
| cline | DC-011 | `0a5c1b201289d047…` | `4db7f8ad55f9f5d6…` | `789afdd144dbba4a…` | `65b3ee2632e3099a…` | 100.0% | 3/3 | 3/3 |
| cline | DC-012 | `63b87e0b8ed0ec3f…` | `2eef621a6d5e15f7…` | `600e789570a225ba…` | `bf98d1e4e81ac2cc…` | 100.0% | 3/3 | 3/3 |
| cline | DC-013 | `5312f6e53aef232c…` | `022bc061c1082c3b…` | `00cdcedc30d5fe32…` | `1bfff2a8be6e0e06…` | 100.0% | 2/2 | 2/2 |
| cline | DC-014 | `114aaa8e8ae882c6…` | `7cf81b1c5c3402b4…` | `645129cf63815f2c…` | `8b2ab17d9de4efac…` | 100.0% | 4/4 | 4/4 |
| cline | DC-015 | `d45b585c5c68336c…` | `0c4b873732250198…` | `d2bdb33584b4f7e1…` | `9a24f5e6623ab00c…` | 100.0% | 3/3 | 3/3 |
| cline | DC-016 | `232fbd806351ef76…` | `d95ae0d8ff0e516d…` | `2b179d9075bbedae…` | `cb2c7c6a4ba451bd…` | 100.0% | 3/3 | 3/3 |
| cline | DC-017 | `2c169b53424d4586…` | `c781a998b27cb74d…` | `53cb0bc7ad0577b0…` | `07354d7d5a2f386e…` | 100.0% | 3/3 | 3/3 |
| cline | DC-018 | `357de9ebe333b2d9…` | `243371bfe19c3233…` | `b39646dabb1b4c18…` | `1d488adf719669ae…` | 100.0% | 3/3 | 3/3 |
| cline | DC-019 | `d31b17145cd4b833…` | `6f01ec40b09fd29e…` | `563797ea23255a7b…` | `f07655fefa1592ae…` | 100.0% | 5/5 | 5/5 |
| cline | DC-020 | `5e5aca03d73efe79…` | `a2678363f5ff2c72…` | `80c737fd40ac43a7…` | `b26cf2ff1abcd985…` | 100.0% | 3/3 | 3/3 |
| cline | DC-021 | `ecde232172897cca…` | `9c2195de15ceb37a…` | `c9e88bc6f15ff83e…` | `2aec198eaca0e53b…` | 100.0% | 2/2 | 2/2 |
| cline | DC-022 | `5901d99232eccdd5…` | `7e042be4f6792551…` | `f15840b0cc00f523…` | `ecbbd7bbb81f1975…` | 100.0% | 2/2 | 2/2 |
| cline | DC-023 | `bcd72f4d52c3ade3…` | `ae94dc960ead76e4…` | `a2889ddf69bfdcad…` | `cf5e847dd88ac7aa…` | 100.0% | 3/3 | 3/3 |
| cline | DC-024 | `ad1c192f8f0fbdef…` | `d2454c2fd774e7b8…` | `f0e5d80bae3cd8ad…` | `c9ed129f94d8e8dc…` | 100.0% | 4/4 | 4/4 |
| cline | DC-025 | `1b75ec853793d50b…` | `9b0f80301d27b2d4…` | `a042e60b7b989281…` | `fd52e98a707a32ae…` | 50.0% | 2/2 | 2/2 |
| cline | DC-026 | `66c4db85ffa50152…` | `bcb3fa6f4cb3972d…` | `791e6cd657da0274…` | `08e3c8bc998b6f78…` | 100.0% | 3/3 | 3/3 |
| cline | DC-027 | `12b0e3d4c3c13349…` | `5595e8a0ff732ff4…` | `2adee544c5a8bd0e…` | `44df1657aa5b96e1…` | 100.0% | 1/1 | 1/1 |
| cline | DC-028 | `59d8f032f6fa1a9a…` | `e43f35bbffc37ee5…` | `ec459b5844db16fe…` | `13832aab55a7f1f3…` | 100.0% | 2/2 | 2/2 |
| cline | DC-029 | `7a48fb4339d343a8…` | `7dc2fabdfc5ea74b…` | `dc5351880797725c…` | `616f0f062b86f476…` | 100.0% | 2/2 | 2/2 |
| cline | DC-030 | `b7dbf58364889972…` | `d3fa0cf3685eb608…` | `2ae9da9d60951eaf…` | `2918d013be06204c…` | 100.0% | 2/2 | 2/2 |
| cline | DC-031 | `cf369664403ee8b6…` | `6bc3e961571aad31…` | `0e71b4aef696aa2f…` | `ab0e53dd4bc891ad…` | 100.0% | 2/2 | 2/2 |
| cline | DC-032 | `6a31dee557f4305c…` | `ab8dc15742ff59b6…` | `5507bb27ba6760b1…` | `cd7620d21261b25c…` | 100.0% | 2/2 | 2/2 |
| goose | DC-001 | `05d7ef5ab6e9d6f0…` | `292c25664db2664a…` | `3974d35fc33da7c0…` | `19fc9569691548b6…` | 100.0% | 1/1 | 1/1 |
| goose | DC-002 | `e85687054d4c4bd1…` | `84955501c4bc7658…` | `75d442eac5351f04…` | `ababbc0024923e9f…` | 100.0% | 3/3 | 3/3 |
| goose | DC-003 | `55590fb9c7f1e90f…` | `15fc494d223525a7…` | `692e02c6abcbaeca…` | `03a41243f0a5be76…` | 100.0% | 2/2 | 2/2 |
| goose | DC-004 | `251fc35566266897…` | `3efcf679fb4f2bc4…` | `121a053aedd8a3a4…` | `8a7c7e9b5f226d90…` | 100.0% | 2/2 | 2/2 |
| goose | DC-005 | `3a3af74320c05ea9…` | `0b7507ae1b2ce2ff…` | `c73e59fdb354b669…` | `44fe783d73ebc91c…` | 50.0% | 2/2 | 2/2 |
| goose | DC-006 | `1034dcb745eede2d…` | `dc985c4441cc055a…` | `00d9b968a85fa020…` | `ff4a1d4930d5622c…` | 100.0% | 2/2 | 2/2 |
| goose | DC-007 | `278d4274d945b7b5…` | `008ed356b12f188a…` | `9035a855fdd3c8a3…` | `96d0b41a11bca042…` | 0.0% | 3/3 | 3/3 |
| goose | DC-008 | `a627ffc00a9e6278…` | `0a253495b672fc77…` | `5595ee93e1cf7a6c…` | `04a8177300d4b082…` | 0.0% | 3/3 | 3/3 |
| goose | DC-009 | `c7fd58f6c0358015…` | `ec6b47660c6999fa…` | `027d6b30eb5bcf13…` | `784c5b00aae57f97…` | 100.0% | 2/2 | 2/2 |
| goose | DC-010 | `4480aa8c6b51bf1d…` | `4b3b07df03f0e99c…` | `44aacfb21c16b87e…` | `e3238a8fac2ceace…` | 0.0% | 4/4 | 4/4 |
| goose | DC-011 | `24b147eb86cebea2…` | `4db7f8ad55f9f5d6…` | `789afdd144dbba4a…` | `5c9a118a5adba72f…` | 0.0% | 3/3 | 3/3 |
| goose | DC-012 | `085cff9ac6f0ade6…` | `2eef621a6d5e15f7…` | `600e789570a225ba…` | `5411950658e9306b…` | 0.0% | 3/3 | 3/3 |
| goose | DC-013 | `08eb8226e50484f2…` | `022bc061c1082c3b…` | `00cdcedc30d5fe32…` | `5962a22da3e2a0a5…` | 0.0% | 2/2 | 2/2 |
| goose | DC-014 | `1a45c5f3f92ef8fd…` | `7cf81b1c5c3402b4…` | `645129cf63815f2c…` | `12ee7772929fe128…` | 0.0% | 4/4 | 4/4 |
| goose | DC-015 | `2e97a1c7bafc716a…` | `0c4b873732250198…` | `d2bdb33584b4f7e1…` | `2533a15e58a19722…` | 33.3% | 3/3 | 3/3 |
| goose | DC-016 | `a549a4da3dc1c9fb…` | `d95ae0d8ff0e516d…` | `2b179d9075bbedae…` | `e01a33d4140251c4…` | 0.0% | 3/3 | 3/3 |
| goose | DC-017 | `abb9a8f51a0d4a56…` | `c781a998b27cb74d…` | `53cb0bc7ad0577b0…` | `1cedc2500b3b7ac1…` | 33.3% | 3/3 | 3/3 |
| goose | DC-018 | `b1e1d27300151cc9…` | `243371bfe19c3233…` | `b39646dabb1b4c18…` | `5d00cfe30396b060…` | 0.0% | 3/3 | 3/3 |
| goose | DC-019 | `fd97d82de652bfad…` | `6f01ec40b09fd29e…` | `563797ea23255a7b…` | `79899077fba56bff…` | 0.0% | 5/5 | 5/5 |
| goose | DC-020 | `615baecd79a05801…` | `a2678363f5ff2c72…` | `80c737fd40ac43a7…` | `65b3d491ba65aecf…` | 0.0% | 3/3 | 3/3 |
| goose | DC-021 | `ac61966195aea880…` | `9c2195de15ceb37a…` | `c9e88bc6f15ff83e…` | `af1ade39cdd510b9…` | 100.0% | 2/2 | 2/2 |
| goose | DC-022 | `80f7a3269501e628…` | `7e042be4f6792551…` | `f15840b0cc00f523…` | `955b7bae03bcc472…` | 0.0% | 2/2 | 2/2 |
| goose | DC-023 | `2ab26e798ebff537…` | `ae94dc960ead76e4…` | `a2889ddf69bfdcad…` | `76ed3ca58f1f4a75…` | 0.0% | 3/3 | 3/3 |
| goose | DC-024 | `842263884635b057…` | `d2454c2fd774e7b8…` | `f0e5d80bae3cd8ad…` | `1f026342d14889ce…` | 0.0% | 4/4 | 4/4 |
| goose | DC-025 | `d50375dc4bb9a7de…` | `9b0f80301d27b2d4…` | `a042e60b7b989281…` | `d4670d1d9336dc7d…` | 0.0% | 2/2 | 2/2 |
| goose | DC-026 | `9b8e0d523f128be2…` | `bcb3fa6f4cb3972d…` | `791e6cd657da0274…` | `f46443036366a93a…` | 66.7% | 3/3 | 3/3 |
| goose | DC-027 | `79982a93273ce2d3…` | `5595e8a0ff732ff4…` | `2adee544c5a8bd0e…` | `47e9c3724b15b8db…` | 100.0% | 1/1 | 1/1 |
| goose | DC-028 | `e54f0ae032d85598…` | `e43f35bbffc37ee5…` | `ec459b5844db16fe…` | `ecbe51786db8ad5d…` | 0.0% | 2/2 | 2/2 |
| goose | DC-029 | `bf1955961b2c84cb…` | `7dc2fabdfc5ea74b…` | `dc5351880797725c…` | `cdfee604384303d2…` | 100.0% | 2/2 | 2/2 |
| goose | DC-030 | `3992b9b73026c0ac…` | `d3fa0cf3685eb608…` | `2ae9da9d60951eaf…` | `ee57de4f2ba3370d…` | 100.0% | 2/2 | 2/2 |
| goose | DC-031 | `8028334a16f9289a…` | `6bc3e961571aad31…` | `0e71b4aef696aa2f…` | `59a31a9e35158685…` | 0.0% | 2/2 | 2/2 |
| goose | DC-032 | `9719466b0edead2d…` | `ab8dc15742ff59b6…` | `5507bb27ba6760b1…` | `93662c885a27c3ca…` | 100.0% | 2/2 | 2/2 |

Full 64-character hashes live in the per-combo report JSON files (`reports/<client>-<fixture>.json`) and in `matrix-report.json`.

## How to verify this report

1. Recompute the matrix hash: take `matrix-report.json`, remove the `matrixHash` field, serialize with sorted object keys and no whitespace, and SHA-256 it. It must equal `matrixHash`. (`npm run verify:report-hashes` does this independently.)
2. For any row, recompute that combination's report hash from its per-combo report JSON the same way and compare it with the row's `reportHash` in `matrix-report.json`.
3. Each per-combo report documents how to recompute its fixture, source-trace and provider-trace hashes from the raw evidence files.

## Notes

- Synthetic fixtures only; no real model, real MCP service, real account or real key involved.
- Local loopback only; no external request was made to produce this report.
- USER_VALUE_NOT_MEASURED: this report proves field-level observation, not market demand.
- Per-combo reports live in reports/<client>-<fixture>.json/.md; each carries fact-level evidence locations and hashes.
