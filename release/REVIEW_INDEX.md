# P018 DualChannel — Review Index

Freeze commit: `149a7fe78b24e271db29fc392df88cd20c9d36e7`

覆盖全部源码与配置文件（共 166 个），逐项标明行数、大小、SHA-256、任务归属、测试覆盖与对应 Review Pack。

“已读取”指该文件已按原样完整纳入分批 Review Pack（生成脚本逐字节读取了文件内容并记录 SHA-256）。本索引所列文件全部已读取。

注记：

- 以下文件不是源码，不在本索引内，但全部在源码 ZIP 与 `source-manifest.csv` 中：`evidence/`（2399 个证据/交接文件）、`00_spec/`（3 个规格与构思文件）、`README.md`、`LICENSE`、`THIRD_PARTY_NOTICES.md`、`.gitignore`。
- `scripts/t014/verify-freeze.py`（T014 发布验证脚本，随 T014 发布 commit 入版，不在冻结 commit 内）：SHA-256 `4150932c65f79dcdfd915caf9d08c68111ba5d0dec34cccccea761b4748ed082`，7634 字节，已读取，见 REVIEW_PACK_02.md。
- 任务归属按目录映射（近似）：T001 探测、T002 代理/Mock/MCP fixture、T003 契约与 Oracle、T004–T005 直通与捕获、T006 fixtures、T007 交叉核对、T008 Oracle 对照与变异、T009 客户端矩阵、T010 UI/API、T011 报告导出、T012 全量门禁、T013 发布验证、T014 冻结。

| 相对路径 | 行数 | 大小（字节） | SHA-256 | 任务 | 测试覆盖 | Review Pack |
|---|---|---|---|---|---|---|
| `fixtures/DC-001.json` | 73 | 1766 | `63314a21342fa83b0ba75b7cc27a63a33d9322b78000844c5a4b888a7534ab4b` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/DC-002.json` | 111 | 2775 | `5a99b30c222c18f596b998061302436bb3606866b2346189c6faa8a1eeea0fd7` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/DC-003.json` | 88 | 2221 | `9514865de878557d7407338b15d2b4d51b8852ffe3da7f570215c71fec68ba84` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/DC-004.json` | 97 | 2359 | `e61d5493fe3a0205a6253ca6216292a177d8f07dd9f257b04882ad6586484315` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/DC-005.json` | 96 | 2460 | `8e7fe2196d9ef6874127e73d7e26a90b811eb30422cb890c0dbfc13bebaa9cc5` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/DC-006.json` | 95 | 4349 | `5625e1336bdd028dbd92dbaada66f13340ba96cad86809c87d9bf98c60760f5a` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/DC-007.json` | 110 | 2751 | `d8be9494086e28c63d575c0cd509e6f7ead961f045ff7252d7af3bf846a461bc` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/DC-008.json` | 121 | 2879 | `4ca38996aae6926dcdadfe11e183757945b5df5618155d72e7c4a4b5410ae7c2` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/DC-009.json` | 97 | 2444 | `47844cf8500eb46b79781cfc4b2dd6bbb331aa351b4b7dc016e4fa3b2860ad1e` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/DC-010.json` | 120 | 2897 | `21385cb154ceca5f1e10001843590e716b36514133be1eb4067f80084cf79b27` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/DC-011.json` | 107 | 2578 | `b4069b80b6ee053c76026fbf268859c99e95f54646cb6ad6af9defbe3aa344d3` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/DC-012.json` | 113 | 2749 | `0262144464b5f8de35742b5e857a16577223c61c352928c1a8bc0df2f61559bb` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/DC-013.json` | 95 | 2487 | `479b27884e6cd87a9a595a5303d9193bdfc9741b858ab3349206f85f59f9a38f` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/DC-014.json` | 132 | 3408 | `46ff15bf82045fb420186257a3788d3b06801f839009c751ebd9ff7af04ada76` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/DC-015.json` | 117 | 2927 | `0e74eefa0316556196ee52af38616905ea53fdc1a912b4ccb724acdd77744885` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/DC-016.json` | 112 | 3603 | `68f20af45893463145e281a79105fc2d945a0a5ba2daba9e642d58b7376a99eb` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/DC-017.json` | 113 | 2959 | `2d32851c264977efd758a2ccca1bc99d0735e5c34f80718eb71a69ad5b7aecd9` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/DC-018.json` | 111 | 2745 | `96374dd88e06b39d983743134dfb8c2023a35ef19250b4c3c7f0c7dbf9549560` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/DC-019.json` | 141 | 3408 | `4f09379601cb5a3c5abe36f469d72b76e9cba9f646f960be67aa7d0056e6d31f` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/DC-020.json` | 111 | 2578 | `4ff60d37aa8cd63a35b5df89a5994057f6af3bc32a6cf12cdb286298e36fc85b` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/DC-021.json` | 97 | 2363 | `1a18a758e13d057af375c61fb65b8549d1fec03769836a416cd89bd3a8f9289c` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/DC-022.json` | 115 | 2651 | `91a06c15caf4ccfea6b0587d07e22b0dc2d8a59ee07c91ae3f25e942c060607a` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/DC-023.json` | 104 | 2615 | `91cc287194a3e3c3c1faa04ed2ba933d2fdebd78e44a7dd414ad04b6d28fdbec` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/DC-024.json` | 127 | 2893 | `1713849286ff31f2cf220139634d18fe2da7f08b3b98f2fa9e07c4ae72fa379f` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/DC-025.json` | 93 | 2423 | `3db5a559ae795cf34c3282a8e35c2f4d0b36f7f7a3c47fa1c13e993986c08ab0` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/DC-026.json` | 112 | 2835 | `c89e035971fe4e8b491280f3b1a0137b696e6a2990d57edb835cb1cc94eafcfc` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/DC-027.json` | 73 | 1826 | `03123b2afc04ac14028f95d6771b44a31294661ee2f09d1211deb125e4e00a64` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/DC-028.json` | 92 | 2212 | `4e0cae473dbdf38bbc6eaf66d5028f98b10153a4948707d28923cd583700e54d` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/DC-029.json` | 87 | 2593 | `5e0c825397db674229ed49e459eb3cb3d6a03d4cff9819b30e971a350d4bfab9` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/DC-030.json` | 87 | 2299 | `c1e037dcdc543d6521368efa547e882484dfdb51d2152cabc1c5959905b5eee0` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/DC-031.json` | 101 | 2526 | `01e188c6421cda6c54d3e2425c8d52de0c23c7fc1da9f11f984fab9209a8fd04` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/DC-032.json` | 87 | 2401 | `dedd352b2cc08abe08323fc5c17e9712a46cb3ebaa30cb33b6c3ba83d7443b29` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/SHA256SUMS.txt` | 32 | 2496 | `73d985adf4bb8d46d4d7a4afa54163c789bf345c716ffa11a9e402b25817dcf3` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/manifest.json` | 612 | 17750 | `4104bd8e8566f34e4b5b3316dfcff65392190556b5c387fecca91cbe17389d6f` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/MUT-CONFLICT-001/analysis.json` | 63 | 2088 | `afece8e499f4bbd3ee34f65c51ba932b119cfcc5fdea856e3e9e79a520ac5a02` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/MUT-CONFLICT-001/envelope.json` | 46 | 1442 | `8892619fe0f4c4061db9bc129e9ede58067a3e1350cb8556921737d1f4c6a060` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/MUT-CONFLICT-001/mcp-response.json` | 1 | 292 | `263053042b1d9acc629f621c6f87433c6dd5ab1594ba9f792f1858d5d690f734` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/MUT-CONFLICT-001/mutation.json` | 12 | 516 | `8586bef5b4ff7fed91b7f67cb157695c6ce5ffa80afdbcd52761688253d2e347` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/MUT-CONFLICT-001/provider-request.json` | 1 | 14561 | `69129d7d19a1cebb819ee3d07dc7de1aa64ef1e3038352c15b3cc4ba2d91b3bf` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/MUT-CONFLICT-002/analysis.json` | 63 | 2029 | `1fbc07f6e6f82ed27ce708beaf6d77988c81aeaa675aa4f9995c183cd8d0b2d0` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/MUT-CONFLICT-002/envelope.json` | 46 | 1442 | `ddeb9d7c3dc8bd372f897b8e80751185af106e0528d7cb79b012e09ade2746f7` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/MUT-CONFLICT-002/mcp-response.json` | 1 | 204 | `579782ef249172562bf481c0d02ac3f7b4c6061fa26f81843ee4f67750fe56be` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/MUT-CONFLICT-002/mutation.json` | 12 | 515 | `ca4d5fa35fade1face78c407681d1a79c3ea2575027a25202c724b4a9d2619bf` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/MUT-CONFLICT-002/provider-request.json` | 1 | 14490 | `1b01bdbbd7626a2120c6c22c3dd0d7143bc521fb5212b1b2015a7f4ee35d1031` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/MUT-DROP-001/analysis.json` | 108 | 3216 | `32e8168b5cc19d382c8a6ed42c25551aae63e62fb7945880e34b3c25537a9f7d` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/MUT-DROP-001/envelope.json` | 46 | 1438 | `bfea47fb250eff06bc1da1bd479941fc3ea894a17a644695cc28a3b9d4445d08` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/MUT-DROP-001/mcp-response.json` | 1 | 254 | `08db1c4ba304d9fee8c91dcc080d2234a0f2e6b406d2d18fc9023c6e8f421d16` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/MUT-DROP-001/mutation.json` | 12 | 469 | `a71cd644de34d08b1bb9be71429c6a93ec16a1a0288b5a6bfb6cd0b9489f02a8` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/MUT-DROP-001/provider-request.json` | 1 | 14493 | `d196bfd484b947b3bf13930314955881f3a9dbe8d1a6332dcbc60af02d554d9c` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/MUT-DROP-002/analysis.json` | 74 | 2352 | `73dd6647743e6997d11170c46788d43428729aa0a452da2432f27dc7810677ff` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/MUT-DROP-002/envelope.json` | 42 | 1332 | `c82b4b95b918b1dcb06d8f39788e05fdfce43c61ca5bb0762d3375d178db2634` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/MUT-DROP-002/mcp-response.json` | 1 | 285 | `2dc247e6a9e29c194416d3c7d5f50229425e424a829377ca0070ba19b52985bd` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/MUT-DROP-002/mutation.json` | 12 | 473 | `d19cc153395a9e5d70be7574a9a1449909990a689f50b74e2ee01b80fadce987` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/MUT-DROP-002/provider-request.json` | 1 | 3938 | `e9de8209cda7f9700780f373cf85ca9b824971afbda65556f93c8624fedc1254` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/MUT-DUP-001/analysis.json` | 113 | 3343 | `301947d815e6697b0c5819c177e459098d143e1c4280d9bc413c38bef202a9c0` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/MUT-DUP-001/envelope.json` | 46 | 1437 | `d5705776abc6fc7fa0454566f6c1c984a03ad78f78f5f63a58aec3160118103a` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/MUT-DUP-001/mcp-response.json` | 1 | 254 | `08db1c4ba304d9fee8c91dcc080d2234a0f2e6b406d2d18fc9023c6e8f421d16` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/MUT-DUP-001/mutation.json` | 12 | 476 | `c6f3343379127262f5dc4aa058f8efc416285e70bb29eb6fceb69435891411b6` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/MUT-DUP-001/provider-request.json` | 1 | 14555 | `18193ea49734a3eec78f987a636f59b06c2c19b95f14fe1b71696c03ef977aba` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/MUT-DUP-002/analysis.json` | 78 | 2454 | `51bb2cb7a8b5c4bb97a3d0618a918ac3e53c5eea34cbc89a167190f186e5d4b6` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/MUT-DUP-002/envelope.json` | 42 | 1331 | `ea3f353991302be45dbec178be2c2592b0f6c73849ec74b08dc84c4343488ae6` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/MUT-DUP-002/mcp-response.json` | 1 | 285 | `2dc247e6a9e29c194416d3c7d5f50229425e424a829377ca0070ba19b52985bd` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/MUT-DUP-002/mutation.json` | 12 | 483 | `7bce96aa7716e0cfa424f92c6cde5cb477605320ff03983539fd18cb392ae5a9` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/MUT-DUP-002/provider-request.json` | 1 | 4037 | `5bfaad0b3d94374aec351de9726ab3619e08fd0eb98b55b271481a6c44273e85` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/MUT-REWRITE-001/analysis.json` | 95 | 2746 | `b7a39ef6019733b5ac8e945ab42513689e2e0a94e0457a2c08be28ce13367b07` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/MUT-REWRITE-001/envelope.json` | 46 | 1441 | `b0568d5da35fa579672c51b15189eb56c821cf9ae0faece0af5f978564992535` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/MUT-REWRITE-001/mcp-response.json` | 1 | 199 | `99ebd185797880caddfb6810f1ed1641fb2c2c9b18410bdac2eea174bf8e07f5` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/MUT-REWRITE-001/mutation.json` | 12 | 480 | `b82e353b21be6fba22d34a34882ffba7d46f42ed60226587032f2a1cfca6b1dd` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/MUT-REWRITE-001/provider-request.json` | 1 | 14461 | `8e09b32d69c92ba773d6928f8f0dd9b0bbd9ddc7c77ea6a7cfb2a09b9ea5c64c` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/MUT-REWRITE-002/analysis.json` | 76 | 2477 | `20bb1a84341e8ce39889521e77fc519bc8a7635e1564499554d76199702337ff` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/MUT-REWRITE-002/envelope.json` | 42 | 1335 | `cd63888a6df178868d5aff839cb277f7b473fcbdb8497adbfda96e31e7a6da42` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/MUT-REWRITE-002/mcp-response.json` | 1 | 285 | `2dc247e6a9e29c194416d3c7d5f50229425e424a829377ca0070ba19b52985bd` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/MUT-REWRITE-002/mutation.json` | 12 | 541 | `9c87f725bdc3c49945efa8a81e970d2d73c3638808f523b20976cde6eec47cad` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/MUT-REWRITE-002/provider-request.json` | 1 | 3997 | `0afad3f9bc4a8de803179e1983af00413009f6be2342a0b446e3022ae00478df` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/mutations/index.json` | 109 | 4752 | `d1d373e8289dd6317ab6370305c92ab71918c67afa458671573b033f292af9b1` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `fixtures/schema/fixture.schema.json` | 1 | 5069 | `4c39d9242249174c8ecda090e4cd88936f9b75f6b22cdbbc3252310316f8d9f6` | T003/T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `oracle/python/oracle.py` | 858 | 41364 | `980ba68c75792edf220bf86c7870c0e1d19121ea07af91c41b3b6537447fd073` | T003 | `npm run oracle:test` | REVIEW_PACK_01.md |
| `oracle/python/oracle_tests.py` | 396 | 21698 | `102032241881103c99aeacdd50cd9bf24a6255eb07428429d8978424cc94de29` | T003 | `npm run oracle:test` | REVIEW_PACK_01.md |
| `package-lock.json` | 3461 | 118440 | `33fcc28a0a31804ec44f0853072060abb2e6ba829bf36de991088fa89698a6c6` | 构建配置 | `npm run build` | REVIEW_PACK_01.md |
| `package.json` | 72 | 3905 | `420a10810861b7f8055d2f580793dcc53be078856a4f47ab1d2ec3752e63e558` | 构建配置 | `npm run build` | REVIEW_PACK_01.md |
| `playwright.config.ts` | 48 | 1724 | `af180b0755d86e2c85c55b69211df6d96556ed9d4cff85badb8d76aecee48fa4` | 构建配置 | `npm run build` | REVIEW_PACK_01.md |
| `scripts/probe/mcp-stub.mjs` | 83 | 2932 | `aeb0314d9c79d6f957c1c0ecdf985ef51d2891ae297485d35a09f63e47707ba5` | T001 | `npm run probe:clients` | REVIEW_PACK_01.md |
| `scripts/probe/mock-llm.mjs` | 222 | 7440 | `80402dbab5b4b0c3ecaa7f072411a1619809f302bd83a6808370c4c09cd40f8e` | T001 | `npm run probe:clients` | REVIEW_PACK_01.md |
| `scripts/probe/probe-clients.mjs` | 384 | 14887 | `a7f97af3e79aea3dceff861c93a084fe8ce4b323d57fc2fd3d751bcc7537ab4b` | T001 | `npm run probe:clients` | REVIEW_PACK_01.md |
| `scripts/s0/build-fixtures.py` | 747 | 34476 | `d463a53dcfea22831f1288e9c6a44d5a700c9459a11d95e11c30f2bfbc46e938` | T003/S0 | `npm run test:s0:matrix` | REVIEW_PACK_01.md |
| `scripts/s0/build-mutations.py` | 223 | 9961 | `2abf66e4cb46bebe4cd1d64cde32d292ba0e8d6a915ecc775e4693f5f200b820` | T003/S0 | `npm run test:s0:matrix` | REVIEW_PACK_01.md |
| `scripts/s0/check-mutations.py` | 86 | 3858 | `1eb9f5ab6f1829ad368c6e6196711d0efd39c3d608a8272c96065264fe8be6cc` | T003/S0 | `npm run test:s0:matrix` | REVIEW_PACK_01.md |
| `scripts/s0/common.mjs` | 348 | 11864 | `2f0cb356cb77cebc8d3fc3f604660de1e14dde7943c3c094229c2a7c7aedc05c` | T003/S0 | `npm run test:s0:matrix` | REVIEW_PACK_01.md |
| `scripts/s0/hash-replay.mjs` | 63 | 2407 | `33b41ccea40a503924842081873418d9e43eff2998da8a65fb9bd8f6aefebbf3` | T003/S0 | `npm run test:s0:matrix` | REVIEW_PACK_01.md |
| `scripts/s0/run-cline.mjs` | 157 | 6923 | `f9637291a1b984d292a5616e52f5ef58323a9074b99fd1c21b5d676a5a488e71` | T003/S0 | `npm run test:s0:matrix` | REVIEW_PACK_01.md |
| `scripts/s0/run-goose.mjs` | 153 | 5951 | `8eed1beb9fa30439ff903cbe621b77a384da0753aa5668efb77e65ba53608e6e` | T003/S0 | `npm run test:s0:matrix` | REVIEW_PACK_01.md |
| `scripts/s0/run-matrix.mjs` | 404 | 15864 | `0de99665085ca7811ca448b6b21ea34b444cc11e8dc43409ab55c1c13170eb15` | T003/S0 | `npm run test:s0:matrix` | REVIEW_PACK_01.md |
| `scripts/s0/validate-fixtures.mjs` | 172 | 7816 | `a515ac37654a8c27df800024f1d188ded9b2f96af8fa2db9fec48295f6960bee` | T003/S0 | `npm run test:s0:matrix` | REVIEW_PACK_01.md |
| `scripts/s0/verify-loopback.mjs` | 204 | 8263 | `181590f7716e098aeb529a7d922be0bd4b30583320f40818a97c6842b717c043` | T003/S0 | `npm run test:s0:matrix` | REVIEW_PACK_01.md |
| `scripts/s0/verify-offline.mjs` | 167 | 6651 | `286a3340059918a77c726ddc2fe94d4f26bf68c0f4948931955a318762a5fbb5` | T003/S0 | `npm run test:s0:matrix` | REVIEW_PACK_01.md |
| `scripts/t004/verify-pass-through.mjs` | 479 | 21283 | `cec89044dde4411e00b84f84553d807b14bbcf86f9274fd263b7f942171c077e` | T004 | `npm run verify:pass-through` | REVIEW_PACK_01.md |
| `scripts/t006/build-manifest.mjs` | 127 | 4929 | `6d578278f0c1b6f0366d8368621c3fdcce555f27da1c816312d10cb2c3b4c291` | T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `scripts/t006/common.mjs` | 71 | 2555 | `da3d6967efefc88fbc46f1c4242a3c8c05db56724caa58d14cdfab30e3e7c580` | T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `scripts/t006/coverage.mjs` | 80 | 3708 | `ba645d5a09dd30c0bfa6bbbecab5c6730e69862b616a345fb012dfae77185a25` | T006 | `npm run fixtures:validate` | REVIEW_PACK_01.md |
| `scripts/t006/hash.mjs` | 54 | 1997 | `203386912c5cf4c954e4009968c1f4bfb12db540f6721e34eaf116fb78007f5b` | T006 | `npm run fixtures:validate` | REVIEW_PACK_02.md |
| `scripts/t006/validate.mjs` | 220 | 9292 | `b3a863aed4512db71208da934b2d057d73c21d98cdd81550e4d3437ff507a0ef` | T006 | `npm run fixtures:validate` | REVIEW_PACK_02.md |
| `scripts/t007/cross-check.mjs` | 138 | 6233 | `4b1ab6af01075f329fbaf13fcc87fba88df0d9cb5d19be1330a404ce352da42d` | T007 | `npm run t007:cross-check` | REVIEW_PACK_02.md |
| `scripts/t008/test-mutations.mjs` | 120 | 6135 | `9602d924dbfd6b5443783a78edf2378f261a84963825993cd621964da4787fc0` | T008 | `npm run verify:oracle-agreement` | REVIEW_PACK_02.md |
| `scripts/t008/verify-oracle-agreement.mjs` | 246 | 11232 | `13b358ebedfdc439ec15d62429450faf4c42b3ca644531d2b8fb7e1f1eb4104b` | T008 | `npm run verify:oracle-agreement` | REVIEW_PACK_02.md |
| `scripts/t009/run-client.mjs` | 125 | 5935 | `d2cd7ffd2a0d81ed7364a88a4dec8387ddd39b93380f92ba1b74f37f1062fb60` | T009 | `npm run test:client-matrix` | REVIEW_PACK_02.md |
| `scripts/t009/run-matrix.mjs` | 159 | 7471 | `4b8d23d7bb67d69786f3ed51cb084109aa5da7968f825b2828e7b9216dce13fb` | T009 | `npm run test:client-matrix` | REVIEW_PACK_02.md |
| `scripts/t009/verify-offline.mjs` | 176 | 7172 | `7fce9cb3b6bf151ac43469e13cccce86190829780ca9b1e4e2e4d7cd2d673844` | T009 | `npm run test:client-matrix` | REVIEW_PACK_02.md |
| `scripts/t011/export.mjs` | 178 | 7662 | `8c4080f8c7568843986d8e8c8f58bc6b9e99bba03875c4c4b31a3b920c39fd92` | T011 | `npm run test:export` | REVIEW_PACK_02.md |
| `scripts/t011/verify-report-hashes.mjs` | 161 | 7922 | `5dc1cc609fa2f2f3abbcc89f61ca8f191cb4399f98e0b00af3590d3eb5ee4601` | T011 | `npm run test:export` | REVIEW_PACK_02.md |
| `scripts/t012/benchmark.mjs` | 208 | 9541 | `cb2d609af5099b90c52b5a07386d1abdb6c7298570e5b23696ba5ef5f8147e3c` | T012 | `npm run test` | REVIEW_PACK_02.md |
| `scripts/t012/runner.mjs` | 53 | 1666 | `b9f7901103d46d25e71b80a2188ed31588d16610f7605fe0cf8ce67e2c287495` | T012 | `npm run test` | REVIEW_PACK_02.md |
| `scripts/t012/test-e2e.mjs` | 31 | 1471 | `b7bcd32ccf272fc6c4dfdb1fc8e72914641132a55e2e2be6d9302ab142ecc312` | T012 | `npm run test` | REVIEW_PACK_02.md |
| `scripts/t012/test.mjs` | 73 | 3614 | `8b8cee7ee47a406a99376c80b43f6609e9d4e88871dedb522e9ae2ee3962baed` | T012 | `npm run test` | REVIEW_PACK_02.md |
| `scripts/t012/verify-offline-full.mjs` | 171 | 7219 | `7ad612b07a60bfa6140e83f212e195cad306316d578685ad64ac8267628bd6d3` | T012 | `npm run test` | REVIEW_PACK_02.md |
| `scripts/t013/verify-release.mjs` | 182 | 8459 | `72f747a17690f40c261d7f89c96eb1047d8df26e5eec35d275117d292ceb9c9b` | T013 | `npm run verify:release` | REVIEW_PACK_02.md |
| `src/adapters/cline/index.ts` | 232 | 8634 | `ce68b525a4cdb2108aa94248a1caa0c5e801e6c024361bb92bfa0150727576c7` | T009 | `npm run test:client-matrix` | REVIEW_PACK_02.md |
| `src/adapters/common.ts` | 398 | 13085 | `ba97b47835d661ab0de47bc24ed57f69431cd29f9182a44e732869f3da6ed175` | T009 | `npm run test:client-matrix` | REVIEW_PACK_02.md |
| `src/adapters/goose/index.ts` | 216 | 7327 | `78e809aceaf0c2609ae248ce2ba260dddfb194495b2dd03c70707a1fcf78b3b3` | T009 | `npm run test:client-matrix` | REVIEW_PACK_02.md |
| `src/adapters/run-combo.ts` | 381 | 16090 | `b9a64b36a7c30c228fb6250a0aa08b7390f175d3c4ff725a3406276aec0b96a5` | T009 | `npm run test:client-matrix` | REVIEW_PACK_02.md |
| `src/analysis/adapters/cline.ts` | 221 | 9424 | `2e0dfe1bfeb4ab2820585fee7d5f4f2f08b4d0164ec04f268c6b0187ec02f658` | T008 | `npm run test:classify` | REVIEW_PACK_02.md |
| `src/analysis/adapters/goose.ts` | 239 | 10605 | `475f9e496f0da2abf325914b2be1d7ef8a66eb1f3b16fadee42f3a952418c046` | T008 | `npm run test:classify` | REVIEW_PACK_02.md |
| `src/analysis/canonicalize.ts` | 222 | 8958 | `692eb3c3ac679d3fe684f6e22329b06504ff7413d753d763ac159b75f502c6bd` | T008 | `npm run test:classify` | REVIEW_PACK_02.md |
| `src/analysis/classify.ts` | 629 | 25235 | `3d056a80db0c93850baea606cca0eb28dac114610a6d057ee8f69fe0c5e3ca41` | T008 | `npm run test:classify` | REVIEW_PACK_02.md |
| `src/analysis/fact-matcher.ts` | 763 | 29965 | `b404729dbe718b925b792b41dec06cfd05215278d5c010f2a0b5c973f8dbc71b` | T008 | `npm run test:classify` | REVIEW_PACK_02.md |
| `src/analysis/path-extractor.ts` | 395 | 14840 | `03bc5be9546c7c679ce16867f5906f01b28e26a69676119cefc03c23d725560f` | T008 | `npm run test:classify` | REVIEW_PACK_02.md |
| `src/analysis/report-templates.ts` | 288 | 14988 | `1ccfff9c7079c0aca8073281944dc64aa8ccff859bd8342e4e0eda74adcf1c77` | T011 | `npm run test:report` | REVIEW_PACK_02.md |
| `src/analysis/report.ts` | 673 | 28028 | `a4404669b9e04a69cd0b08418008c3b9b9f394c19b4e614a829276516e01741a` | T011 | `npm run test:report` | REVIEW_PACK_02.md |
| `src/api/data.ts` | 302 | 9728 | `4608dc678b5faab298fc36a1f89db86cfb787e215b0250075b27b20f2f82c10a` | T010 | `npm run test:ui` | REVIEW_PACK_02.md |
| `src/api/main.ts` | 22 | 748 | `9eb7b39288efcbd66aefe078b9daf6eab377af1470b8be744171a286d71a5e7f` | T010 | `npm run test:ui` | REVIEW_PACK_02.md |
| `src/api/report.ts` | 142 | 5824 | `07b0c26379849cee75038ae113b290a58db6400c134f25ebb41341422d4861d0` | T010 | `npm run test:ui` | REVIEW_PACK_02.md |
| `src/api/runs.ts` | 71 | 2785 | `38d2916eecf84968d23a2b55eda940d024bf52c531f6193a2423e7899b2a02d2` | T010 | `npm run test:ui` | REVIEW_PACK_02.md |
| `src/api/server.ts` | 330 | 13829 | `70f7df04c9e49a216c078f02b153a28c6310593aa9bd78e1c656d03041f21f91` | T010 | `npm run test:ui` | REVIEW_PACK_02.md |
| `src/capture/capture-envelope.ts` | 317 | 12762 | `47858e4386d36e059f923694fc44d7dc77b2fccac3eb155ad15ff3a3a9c80ba6` | T004–T005 | `npm run test:capture` | REVIEW_PACK_02.md |
| `src/capture/capture-store.ts` | 232 | 8679 | `9bddc3b0f2448b019f6b5fa5958e032e8b7d99fc4b2d0b1e6ff930e790facfc2` | T004–T005 | `npm run test:capture` | REVIEW_PACK_02.md |
| `src/capture/correlation.ts` | 294 | 10904 | `5aa4411f2aa43d57700b2bf1e0c72f29ad661664f5cb5bcca4b540b35aa6830e` | T004–T005 | `npm run test:capture` | REVIEW_PACK_02.md |
| `src/capture/redact.ts` | 304 | 12085 | `35ac1fcf41fe63c2ca1555dd02e0c17529fe6796e2bfc74a679ab2ef78eab21c` | T004–T005 | `npm run test:capture` | REVIEW_PACK_02.md |
| `src/mcp-fixture/server.ts` | 152 | 5282 | `4406e54844791e2e393326cd88a49e21152845d31d484cc9ba26e7ad5f30f658` | T002 | `npm run test:proxy` | REVIEW_PACK_02.md |
| `src/mock-llm/server.ts` | 377 | 13190 | `aff11de2746b69949dce04e1feac0f72fa55cd8f028bed9e12413d5b7558c781` | T002 | `npm run test:proxy` | REVIEW_PACK_02.md |
| `src/proxy/frame-reader.ts` | 302 | 9813 | `eb3138cc5661fe5cd6cba3703afd61e5946278add350bd2a937df2c2276663ac` | T002 | `npm run test:proxy` | REVIEW_PACK_02.md |
| `src/proxy/stdio-proxy.ts` | 172 | 6655 | `ab54eff6e191d1c4a4ccc74440251a563a205555abd4496956ee7f7780f3fea1` | T002 | `npm run test:proxy` | REVIEW_PACK_02.md |
| `src/ui/App.tsx` | 188 | 6098 | `cff93f47d4236ef6d3ef7bc25ee22aef7369d5cc21dbb5cea35e0f72495e0d0b` | T010 | `npm run test:ui` | REVIEW_PACK_02.md |
| `src/ui/api.ts` | 162 | 4535 | `6c906391af4fb6103ed76760455274fdfb4f939f3fb78295c2f5d145b7acd35a` | T010 | `npm run test:ui` | REVIEW_PACK_02.md |
| `src/ui/index.html` | 13 | 416 | `f27853c5f99882d92a4856295e5f88e1d2f08e03d95066e938a25b3de6152401` | T010 | `npm run test:ui` | REVIEW_PACK_02.md |
| `src/ui/labels.ts` | 77 | 2404 | `634b13901dfbc392e53f1a48325212e3e530adbc8eda4d31d49ccbc3629fd977` | T010 | `npm run test:ui` | REVIEW_PACK_02.md |
| `src/ui/main.tsx` | 12 | 306 | `953c80546219b071f31d68631195250af96c080544a1d0b0852318eca82bf533` | T010 | `npm run test:ui` | REVIEW_PACK_02.md |
| `src/ui/styles.css` | 138 | 5185 | `4acf8813698ff5c9c0d1c2c7d865e0f873d1f07f7e3917c00030202d95544b99` | T010 | `npm run test:ui` | REVIEW_PACK_02.md |
| `src/ui/views.tsx` | 438 | 15929 | `57701fc1cf9c08501f1871b01ff82d8c82d49e72f118ea15e9cb57b9ea1bb839` | T010 | `npm run test:ui` | REVIEW_PACK_02.md |
| `src/ui/vite-env.d.ts` | 1 | 38 | `65996936fbb042915f7b74a200fcdde7e410f32a669b1ab9597cfaa4b0faddb5` | T010 | `npm run test:ui` | REVIEW_PACK_02.md |
| `tests/analysis/canonicalize.test.mjs` | 127 | 5653 | `3e9c45855aa2df4251e28c8d77259cd367bb360787df18677bfb6a7173b7cee4` | T008/T011 | `npm test` | REVIEW_PACK_02.md |
| `tests/analysis/classify.test.mjs` | 405 | 18686 | `7c0fadedcdae822ff1955c5bffc509f921d4d7659a106454feb5caf1ab4e08ef` | T008/T011 | `npm test` | REVIEW_PACK_02.md |
| `tests/analysis/path-extractor.test.mjs` | 197 | 9467 | `daa904638c4bbfc89e82fed88d6f6aedcf23820938566f7b0bca011cf5a46728` | T008/T011 | `npm test` | REVIEW_PACK_02.md |
| `tests/analysis/projection.test.mjs` | 239 | 12038 | `ae37fff0e8f561c1f51c1ca45252987b0cb0f1bdc2193b76fc944b6563f4271f` | T008/T011 | `npm test` | REVIEW_PACK_02.md |
| `tests/analysis/report.test.mjs` | 437 | 19184 | `0fd3cc72cddd45f07a25f273047c5d12955b912e170faacb6423c911a1670250` | T008/T011 | `npm test` | REVIEW_PACK_02.md |
| `tests/analysis/representations.test.mjs` | 228 | 16016 | `a35b96186cacf6311385eb1020fb42391980c7b6a88996d6f0e3fc27ffd9235e` | T008/T011 | `npm test` | REVIEW_PACK_02.md |
| `tests/capture/capture-envelope.test.mjs` | 194 | 8238 | `4e0d0408ecbce36acf5cf80c02f6e7b6cfd1f1c943bec95a91be260c4ebf3c52` | T004–T005 | `npm test` | REVIEW_PACK_02.md |
| `tests/capture/correlation.test.mjs` | 217 | 7820 | `fdd1024ebf5d74b440074f802ea674f5af9d16c9203f79276e2bfd647833412d` | T004–T005 | `npm test` | REVIEW_PACK_02.md |
| `tests/capture/redaction.test.mjs` | 196 | 7865 | `20294a716eba776b3e4e542815d0d6282b722d23dbdadd9f44ce04df54ef51c4` | T004–T005 | `npm test` | REVIEW_PACK_02.md |
| `tests/capture/retention.test.mjs` | 180 | 7471 | `6dbc2815224058e4289ef9a9d955e9ce1360563187269760cd335cfabb456392` | T004–T005 | `npm test` | REVIEW_PACK_02.md |
| `tests/e2e/dashboard.spec.ts` | 114 | 5557 | `12a5eebba0649d63c9109442bdb942ebca81567ec6f0b0db166644f55c36c4a1` | T010/T012 | `npm test` | REVIEW_PACK_02.md |
| `tests/proxy/frame-reader.test.mjs` | 157 | 6758 | `d5a92f80540275c42e7a2e0db8a179a64660462f3389fb597faf1718d138ef8e` | T002 | `npm test` | REVIEW_PACK_02.md |
| `tests/proxy/stdio-proxy.test.mjs` | 180 | 8979 | `701ac4483c22c158a713d433e1592087c00f7db7d6f26a6c0f2447e312d7a634` | T002 | `npm test` | REVIEW_PACK_02.md |
| `tests/ui/api.test.ts` | 195 | 8403 | `07edd1b5ced9a41dcbcb51fd98b7e7477d7c2aee358f02b97907582afb83cce1` | T010 | `npm test` | REVIEW_PACK_02.md |
| `tests/ui/render.test.tsx` | 106 | 4107 | `65e8d62cfea145d6b791f314b5d4f1b8f86a0212f3903a566e1f5a5e7fe33f82` | T010 | `npm test` | REVIEW_PACK_02.md |
| `tsconfig.json` | 1 | 295 | `2acfcaed8772541b48fec85dd12ecd2bac30e705b8c002b0ecc638d9186bdd1a` | 构建配置 | `npm run build` | REVIEW_PACK_02.md |
| `tsconfig.ui.json` | 1 | 204 | `81def43f6f3f9d51f6801eb111bd51c64cf73b221585009aea326b3d021fbf20` | 构建配置 | `npm run build` | REVIEW_PACK_02.md |
| `vite.config.ts` | 17 | 488 | `1a9a3177a894d4272977edd742465d77660aca87f159a447c0aff1441029dc37` | 构建配置 | `npm run build` | REVIEW_PACK_02.md |
