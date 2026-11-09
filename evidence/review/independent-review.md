# P018 DualChannel — T013 独立审查报告

- 审查员：独立审查会话（未参与 T001–T012 任何施工；只读审查，源码未改）
- 审查对象 commit：`d0c512f1fdbcf0d7f0e484dbc8ecc25740c9c4bf`（T012 门禁 PASS + 协调员亲自重跑验收）
- 审查日期：2026-11-08（UTC 约 02:40–03:00）
- 依据：`~/workspace/P018_PROJECT_BOOK.md` v1.0.0、`~/workspace/P018_IMPLEMENTATION_PLAN.md`（§T013、§2、§11、§12）
- 真人参与者：0；用户价值：USER_VALUE_NOT_MEASURED
- 审查范围：代理、捕获边界、客户端适配器、脱敏、离线、安全、许可证、Oracle 独立性、证据覆盖

## 结论

**T013 = NOT PASS（P1 未清零，不得冻结发布）。P0 = 0、P1 = 3、P2 = 13。**

T012 全量门禁数字经审查员亲自重跑仍成立（Oracle 166/166、hash 100/100、离线外网 0、mutation 8/8、fixtures 32/32、Oracle golden tests 45/45），
双边捕获、字段分类、Oracle 独立性三项核心能力没有发现破坏性问题。但 3 项 P1 均为发布门禁项：
P1-01 是 F-T012-01 的残留流程缺口（无任何已提交脚本能防止一次新鲜矩阵重跑悄悄把 Oracle 输出写回成分类器副本）；
P1-02 是系统性脱敏遗漏（假 Key 字面值写进全部 128 份 envelope 的 redaction note，以及 S0 的 32 份未脱敏配置快照）；
P1-03 是许可证与发布文件缺失（LICENSE、THIRD_PARTY_NOTICES.md、README.md 全部不存在）。
修复由另派任务执行；修复后须重跑 T012 全量门禁并由独立会话复审。

`npm run verify:release` 在审查对象 commit 不存在，审查员按任务授权补了一个只读核验 harness
（`scripts/t013/verify-release.mjs` + `package.json` 增加 1 行脚本；见 §7）。该 harness 在当前提交上 **4/9→5/9 项通过、退出码 1**，
失败项与本报告 P1-01 之外的 P1（P1-02、P1-03）及提交前工作树状态一致；其中新增的第 9 项检查（64 组 analysis.json 须为 Oracle 输出）通过，
证明当前已提交证据本身是 Oracle 输出，F-T012-01 在“当前证据”层面已补齐、在“流程”层面未补齐（见 P1-01）。

## 1. 验收命令（审查员亲自运行，退出码与数字照实记录）

| # | 命令 | 退出码 | 关键数字 | 日志 |
|---|---|---:|---|---|
| 1 | `npm run verify:release`（审查时补的 harness，见 §7） | **1** | 9 项检查提交前 5 通过、提交后重跑 **6 通过**；失败：提交前 `git-worktree-clean`（提交前预期，提交后已翻转为 PASS）、`evidence-no-dummy-key-literal`（191 个文件）、`license-present`、`third-party-notices-present`；通过：`git-head`、`source-tree-hash`（提交前 165 个跟踪源码/配置文件）、`build`、`mock-log-authorization-redacted`（224 行）、`matrix-analysis-is-oracle-output`（64/64）。注：提交后该检查计数为 192 个文件，多出的 1 个就是本报告自身（报告正文 4 处提及该字面值以描述问题），底层证据仍为 191 个文件。 | `evidence/review/logs/t013-verify-release2.log`（提交前）、`t013-verify-release-postcommit.log`（提交后） |
| 2 | `npm run verify:oracle-agreement` | **0** | 分类一致 **166/166**、multiplicity 一致 **166/166**、clean golden 一致 **166/166**、canonical body hash 一致 **64/64**、全集 canonical hash `77b309d7dd9288e18b35e9fd8ddda64a42e2fc7adfee06a093d8d3267466ee4b` 与 Oracle 相同；Cline 保留 80/81、Goose 25/81 | `evidence/review/logs/t013-oracle-agreement.log` |
| 3 | `npm run verify:offline` | **0** | externalUrls=0、nonLoopbackRemotes=0、keyHits=0、authLeaks=0（99 个 json-schema.org 方言标识符按既定口径排除） | `evidence/review/logs/t013-offline.log` |
| 4 | `npm run hash:replay -- --runs 100` | **0** | **100/100 一致**，`77b309d7…ee4b` ×100 | `evidence/review/logs/t013-hash-replay.log` |

抽查命令（审查员亲自运行）：

| 命令 | 退出码 | 关键数字 | 日志 |
|---|---|---:|---|
| `npm run test:mutations` | **0** | **8/8 检出**（DROP/DUPLICATE/REWRITE/CONFLICT 各 2/2） | `evidence/review/logs/t013-mutations.log` |
| `npm run fixtures:validate` | **0** | **32/32**（s0 32/32、ajv-schema 32/32、manifest 32/32、hashes 32/32、mutations 8/8） | `evidence/review/logs/t013-fixtures.log` |
| `python3 oracle/python/oracle_tests.py` | **0** | golden tests **45/45** | `evidence/review/logs/t013-oracle-tests.log` |
| `npm run verify:offline:full`（附加抽查，非 T013 必跑） | **0** | 1833 个文件、128 组捕获，外网 0、非 loopback 0、key 特征 0、auth 泄漏 0（195 个方言标识符排除） | `evidence/review/logs/t013-offline-full.log` |

注意：`verify:offline:full` 有写副作用——它重写了已跟踪的 `evidence/offline/offline-report.json`
（本次仅 `dateUtc` 一行变化，审查员已用 `git checkout --` 恢复，工作树恢复干净；见 P2-13）。
其余验收命令运行后 `git status` 无任何非预期修改；`verify:oracle-agreement` 重写 S0 的 `analysis.json` 后内容与提交前完全相同，无 diff。

未重跑：`npm run test:client-matrix`（64 组合真实客户端矩阵，T012 已跑 441s；重跑会覆盖 `evidence/clients/captures/` 的 Oracle 输出，
须随后补跑 Oracle `--verify` 才能恢复，正是 P1-01 所述缺口；审查员以抽查 + 日志核对代替重跑，见 §6.8）；
`npm test` 全量（T012 已跑 12/12、201 测试；审查员抽查了其中 3 个关键套件）。

## 2. 逐文件审查清单

审查员逐一读过以下全部源码与关键证据（行数以审查时为准）。结论栏只写该文件自身的问题编号；无问题记“通过”。

### 2.1 代理与捕获（§5.1/§5.3、§9.3）

| 文件 | 行数 | 结论 |
|---|---|---|
| `src/proxy/frame-reader.ts` | 302 | 通过。纯切分器，不改字节；`raw` 含终止符、`content` 去终止符；oversize/partial/无效 UTF-8 均以 capture error 记录、不丢弃；`parseJsonRpc` 对非 2.0/数组/无 method-result-error 一律 `kind:"invalid"` + captureError。边界：oversize 帧按 `maxFrameBytes` 切分后继续扫描（字节级转发仍完整，见 §6.1）。 |
| `src/proxy/stdio-proxy.ts` | 172 | 通过。双向 `write(frame.raw)` 原样转发；诊断只写 stderr；捕获只写 side channel（`mcp-trace.jsonl` + `capture-errors.jsonl`）；空行转发但不捕获（S0 行为，有注释）。无效 UTF-8 以 base64 保全原始字节。 |
| `src/capture/capture-envelope.ts` | 317 | 通过（hash 逻辑）；**P1-02**：`summarizeRedaction` 的 note 字面值写进假 Key（第 69 行），见 §3。另：`buildCaptureEnvelope` 对缺尾换行的文件补 `\n`，`checkEnvelopeHashes` 接受两种拼写——有文档，无静默改 hash（hash 对输入字节算，不对补换行后的文件算）。 |
| `src/capture/capture-store.ts` | 232 | 通过（代码本身）；**P2-07**：`validateRunId` / `validateRelativeName` / `isPathInside` / `CaptureStore` 只被测试 import，生产路径未使用。 |
| `src/capture/correlation.ts` | 294 | 通过。`buildCorrelationKey` / `CorrelationRegistry` / `matchSides` 纯函数；requestId 归一化与缺失/重复处理有测试（`test:correlation` 7/7，T012 回归已跑）。 |
| `src/capture/redact.ts` | 304 | 通过（函数本身）；**P1-02** 的另一半在 `capture-envelope.ts`，不在此文件——本文件的 note 不含字面值，`redactText`/`redactValue`/`redactProviderRequest` 的敏感名规则完整（Authorization、api-key、token、secret、password、cookie 等，大小写不敏感；`redactedFakeKey` 只记布尔值）。`redactValue` 递归深度上限 100。 |
| `src/mcp-fixture/server.ts` | 152 | 通过。只服务合成 fixtures；DC-032 有界 3000ms 延迟后返回 `-32000` 错误（模拟超时，非墙钟超时，已在 T012 §11 记录）；无 `eval`/`exec`/动态代码执行。 |
| `src/mock-llm/server.ts` | 377 | 通过（核心行为）；**P2-05**（无 JSON 深度/数组长度入口 guard，`parseBody` 失败返回 `{}`）、**P2-06**（`redactHeaders` 只脱敏 `authorization`，未复用 `redact.ts` 的敏感名规则）。原始 body 先保存（`logEvent` 在解析前）再解析，符合 §9.3；10MB body 上限；非 loopback 403；固定脚本三态 + 3 次 tool_call 循环 guard。 |

### 2.2 分析（§5.5/§5.6）

| 文件 | 行数 | 结论 |
|---|---|---|
| `src/analysis/path-extractor.ts` | 395 | 通过。JSONPath 子集，`MAX_DEPTH = 100`；`$..*` 递归通配为最小实现、未在 fixture 路径中使用（T007 报告已记录）。 |
| `src/analysis/fact-matcher.ts` | 763 | 通过（行为验证 166/166 + mutation 8/8）；**P2-01**：`decodes()` 会丢弃声明路径上“解析为 JSON 但不再携带期望值”的候选（MUT-CONFLICT-002 的根因，T008 报告 §“缺陷 1”已记录）；**P2-02**：`carriedValue` 对此类叶子返回整串（见 §4）。 |
| `src/analysis/classify.ts` | 629 | 通过（行为验证 166/166 + mutation 8/8）；declared-path audit（步骤 5a）用公开原语 `extract`/`carriedValue` 补偿 P2-01，未改 T007 文件——分工见 P2-01。协议错误分支（DC-029/030/032）正确：不把 `$.error.*` 路径对解包后的 error 对象解析、不把未解析记为缺失证据；来源冲突与客户端冲突分开记录（`conflictOrigin` source/client/both）。 |
| `src/analysis/canonicalize.ts` | 222 | 通过；**P2-10**：规范化是白名单 N1–N6（T012 §11 已披露），新易变字段会使 hash 变化，需审计追加。`VOLATILE_KEYS` 排除 runId/时间戳/端口/pid/绝对路径；`providerBodyCanonicalSha256` 必须用规范化后 body 计算（有文档）。 |
| `src/analysis/adapters/cline.ts` | 221 | 通过。Cline 投影合同冻结（JSON 形式 tool message）；错误渲染 `"MCP error <code>: <message>"`（`json-error` 形式）与实际捕获一致。 |
| `src/analysis/adapters/goose.ts` | 239 | 通过。Goose 投影合同冻结（扁平纯文本 tool message，structuredContent/image 数据丢弃、固定图片占位）；错误渲染 `"The tool call returned the following error:\n<code>: <code>: MCP error <code>: <message>(...)"` 与实际捕获一致。保留率低（25/81）是观测结论，非误判。 |
| `src/analysis/report.ts` + `report-templates.ts` | 673 + 288 | 通过。报告 hash 自洽复算（`verify:report-hashes` 385/385，T012 回归已跑）；报告不含假 Key 字面值与绝对路径（抽查见 §6.5）。 |
| `oracle/python/oracle.py` | — | 通过（独立性见 §6.4）；**P2-03**：与生产分类器的 fact 记录存在 schema 漂移（见 §4）。 |
| `oracle/python/oracle_tests.py` | — | 通过。45/45 golden tests（审查员重跑，退出码 0）。 |

### 2.3 适配器与 API/UI

| 文件 | 行数 | 结论 |
|---|---|---|
| `src/adapters/common.ts` | 398 | 通过（核心行为）；**P2-08**（`killHubDaemon` 用 `pkill -f 'cline-hub-daemon'`）、**P2-09**（`envBase` 继承全部父进程环境变量）。隔离：快照 4 条 home 路径、只删运行中新文件；`startMock` 起 loopback Mock；`runWithTimeout` 256KB tail 上限 + 硬超时。 |
| `src/adapters/cline/index.ts` | 232 | 通过。真实驱动 Cline CLI（绝对路径 `~/.npm-global/bin/cline`，版本冻结 3.0.74，`verifyClineVersion` 强校验）：`auth --provider openai-compatible`（假 Key + `http://127.0.0.1:<port>/v1`）、`mcp add` 注册本地代理、`--yolo --json` 固定 prompt；以 `run_result` 行判定完成；配置快照已脱敏（`cline-providers.redacted.json` 0 处假 Key 字面值）。 |
| `src/adapters/goose/index.ts` | 216 | 通过。真实驱动 Goose CLI（绝对路径 `~/.local/bin/goose`，版本冻结 1.57.0，强校验）：`GOOSE_PROVIDER=openai` + `OPENAI_HOST=http://127.0.0.1:<port>`（无 `/v1` 后缀，T001 结论）、`--with-extension "dualchannel-mock:node <proxy> …"`、`--max-turns 5`；env 快照为手工构造的脱敏 JSON。 |
| `src/adapters/run-combo.ts` | 368 | 通过（组合逻辑）；**P1-01** 的根源文件：`analysis.json` 先写分类器副本、注释写明“overwritten later by the Oracle's --verify run”，但没有任何已提交脚本执行该后置步骤（见 §3）。另：`analysis-classifier.json` 持久化分类器输出（FIX-T009），使分类器证据可由 `test:client-matrix` 单独复现。 |
| `src/api/server.ts` | 330 | 通过。只绑 127.0.0.1（`main.ts` 硬编码）；POST body 64KB 上限；`POST /api/runs` 只接受恰好 `{client, fixtureId}`、禁 `url/providerUrl/mcpUrl/endpoint/apiKey/key/token/baseUrl` 字段；静态文件有 `resolve` + `startsWith(uiDir + sep)` 防穿越；trace 端点显式剥离 envelope 的 `clientOutcome`（含绝对路径）后再服务。 |
| `src/api/data.ts` | 302 | 通过。`getFixture` 只接受 `^DC-\d{3}$`（fixture ID allowlist）；`readCaptureJson` 的文件名参数只由内部固定调用传入；矩阵聚合只重读已存 T009 证据，不重新计算分类。 |
| `src/api/runs.ts` | 71 | 通过。`POST /api/runs` 不启动客户端、不联系任何服务，只为已有 T009 捕获建本地查看记录（状态恒 `complete`）；run id 只接受 `[A-Za-z0-9._-]+`，`join(dir, id + ".json")` 无穿越（`/` 不在允许字符内）。T010 报告 §10.1 明文记录此语义。 |
| `src/api/report.ts` / `main.ts` | 142 / 22 | 通过。`main.ts` 硬编码 `127.0.0.1`、端口校验 1–65535。 |
| `src/ui/*`（App.tsx、views.tsx、api.ts、labels.ts、styles.css、index.html 等） | — | 通过。`index.html` 注释明示无远程资源；`styles.css` 用系统字体，无 CDN/web 字体/第三方脚本；UI 不实现分类算法（只展示已存分析）。E2E 断言外部请求 0（T012 已跑 2/2）。 |

### 2.4 脚本与测试

| 范围 | 结论 |
|---|---|
| `scripts/s0/*`（run-cline/run-goose/run-matrix、hash-replay、verify-offline、verify-loopback） | 通过。矩阵运行器真实启动两客户端；`hash:replay` 审查员重跑 100/100。 |
| `scripts/t004/verify-pass-through.mjs` | 通过。direct-vs-proxy golden 字节相同（directSha256 = proxySha256 = `31f9b07d…`，3 帧 668 字节）；4/4 linkable、32/32 检查通过（`evidence/tests/t004/verify-pass-through.log`）。 |
| `scripts/t006/*`、`scripts/t007/cross-check.mjs`、`scripts/t008/*` | 通过。`verify-oracle-agreement.mjs` 的步骤 1 明确只对 `evidence/s0/captures/` 跑 Oracle `--verify`——这是 P1-01 的一半（见 §3）。 |
| `scripts/t009/*` | 通过（真实矩阵）；**P1-01**：`run-matrix.mjs` / `run-client.mjs` 均不调用 Oracle `--verify`。 |
| `scripts/t011/*`、`scripts/t012/*` | 通过；**P2-11**（`test-e2e.mjs` 未使用的 `extMatch` 检查 + `void` 标注，T012 §7 已披露）、**P2-13**（`verify-offline-full.mjs` 重写已跟踪的 `offline-report.json`）。 |
| `scripts/t013/verify-release.mjs`（本次新增） | 见 §7。只读核验 harness。 |
| `tests/*`（proxy/capture/analysis/ui/e2e） | 通过。T012 回归 19 项全部退出码 0（审查员抽查其中 mutations / fixtures / oracle tests 三项，全部 0）。 |
| `fixtures/DC-001.json`–`DC-032.json` + `manifest.json` + `SHA256SUMS.txt` + `mutations/` | 通过。32/32 校验（审查员重跑 `fixtures:validate`）；8 组 mutation 全部检出（审查员重跑 `test:mutations` 8/8）。 |
| `package.json` / `package-lock.json` | 通过（锁定版本一致：11 个直接依赖，见 §6.7）；**P1-03**：无 LICENSE / THIRD_PARTY_NOTICES.md / README.md 与之配套。 |

## 3. P1（阻断发布，须修复后重跑 T012 全量门禁 + 独立复审）

### P1-01 — F-T012-01 的流程缺口未在代码层面补齐：新鲜矩阵重跑后没有任何已提交步骤保证 Oracle 输出覆盖 analysis.json

- **位置**：`src/adapters/run-combo.ts`（第 23、311 行注释）、`scripts/t009/run-matrix.mjs`、`scripts/t008/verify-oracle-agreement.mjs`、`scripts/t011/export.mjs`
- **严重度**：P1（证据无法关联——IMPLEMENTATION_PLAN §11：P1 含“证据无法关联”；`verify:report-hashes` 只复算报告自洽性，不能发现该缺口）
- **复现步骤**：
  1. 在当前提交上跑 `npm run test:client-matrix`（会重写 64 组 `evidence/clients/captures/*/analysis.json` 为分类器副本）；
  2. 不跑 Oracle `--verify`，直接跑 `npm run test:export`；
  3. 观察：64 组报告的 `providerBodyCanonicalSha256` 为 `null`，`reportHash` 与 T011 值不同——与 T012 报告 §6 记录的首次失败完全相同；
  4. 再跑 `npm run verify:report-hashes`：仍 385/385 通过（它只验证报告自洽，不补 Oracle 字段）。
- **证据**：
  - 当前已提交证据本身是好的：审查员抽查 64/64 组 `analysis.json` 均含 `providerBodyCanonicalSha256`（`verify:release` 第 9 项检查通过），分类分布 PRESERVED 108 / MISSING 56 / CONFLICTED 2 与 T012 基线一致；
  - 但缺口仍在：`scripts/t009/run-matrix.mjs` 与 `run-client.mjs` 全文无 `oracle` 调用；`verify-oracle-agreement.mjs` 第 1 步只对 `evidence/s0/captures/` 跑 Oracle（S0 集），不对 `evidence/clients/captures/`（新鲜矩阵集）跑；T012 报告 §6 承认当时是“按 T009 既有做法补跑”——即人工补跑，无脚本化；
  - `run-combo.ts` 的注释只写“overwritten later by the Oracle's --verify run”，没有说明由谁、在哪一步执行。
- **修复建议**：三选一（推荐第一种）：（a）矩阵运行器（`scripts/t009/run-matrix.mjs`）在 64 组合完成后自动跑 `python3 oracle/python/oracle.py --verify fixtures/ evidence/clients/captures/`，失败即矩阵失败；或（b）`verify:oracle-agreement` 增加 `--captures evidence/clients/captures` 模式并列入 T012/T013 验收清单；或（c）`export.mjs` 在 `providerBodyCanonicalSha256` 为 `null` 时直接失败而非静默出报告。任一修复后重跑 `test:client-matrix` → Oracle → `test:export` → `verify:report-hashes` 全链路验证。
- **诚实说明**：当前提交的证据不受此缺口污染；这是一个潜伏的流程缺口，不是当前证据错误。审查员未重跑完整矩阵正是为避免在无防护的情况下覆盖好证据。

### P1-02 — 脱敏遗漏：假 Key 字面值 `<REDACTED>` 写进全部 envelope 的 redaction note，以及 S0 的未脱敏配置快照

- **位置**：`src/capture/capture-envelope.ts` 第 69 行（`summarizeRedaction` 的 note）；证据：`evidence/clients/captures/*/envelope.json`（64 份）、`evidence/s0/captures/*/envelope.json`（64 份）、`evidence/s0/captures/*/cline-providers.json`（32 份，未脱敏原始配置）
- **严重度**：P1（脱敏遗漏——IMPLEMENTATION_PLAN §11；`src/capture/redact.ts` 开头合同原文：“The fixed dummy key <REDACTED> is redacted wherever it appears in text, headers or bodies — it must never reach a log or a report in the clear.”）
- **复现步骤**：`grep -r <REDACTED> evidence/` → 191 个文件、194 处（审查对象 commit 时的计数；提交本报告后为 192 个文件，多出的 1 个是本报告自身正文提及该字面值）；其中当前矩阵证据 64 处全部位于 `envelope.json` 的 `redaction.note`（`"…the only key used is the fixed dummy <REDACTED>;…"`）；`python3` 计数确认。
- **证据**：
  - 写入点就是脱敏模块自身：`capture-envelope.ts` 的 `summarizeRedaction` 返回的 note 字面值包含该 Key；每个 envelope 的 `redaction.authorization` 字段本身是正确的 `"<REDACTED>"`，但同一对象的 `note` 又把值写了回去；
  - 对照：`redact.ts` 的 `redactProviderRequest` / `summarizeRedaction` 的 note 不含字面值（只写 "the fixed dummy key"）；`cline-providers.redacted.json`（新鲜矩阵）0 处字面值——说明 T009 的脱敏快照是对的，漏的是 envelope note 与 S0 旧快照；
  - Mock 日志本身干净：审查员检查 224 条 mock-log 记录，Authorization 值全为 `"<REDACTED>"`；T011/T012 报告 0 处字面值；无真实密钥（该 Key 是固定假值、仅本地使用），实际危害有限——但违反的是白纸黑字的脱敏合同，且是系统性（每份 envelope 一处），不是偶发。
- **修复建议**：把 `capture-envelope.ts` 第 69 行 note 中的字面值改为 "the fixed dummy key"（与 `redact.ts` 的写法一致）；重新生成或原地清洗 128 份 envelope 的 note（须说明重生成方式并复核 hash 不变——note 不进 canonical hash，见 `canonicalEnvelopeHash` 的输入清单）；删除或脱敏 S0 的 32 份 `cline-providers.json` 原始快照（改为与新鲜矩阵一致的 `.redacted.json` 形式，或从证据中移除）；随后把 `verify:release` 的 `evidence-no-dummy-key-literal` 检查作为门禁保留。

### P1-03 — 许可证与发布文件缺失：无 LICENSE、无 THIRD_PARTY_NOTICES.md、无 README.md

- **位置**：仓库根目录（`find` 排除 `node_modules` 后无任何 `*license*` / `THIRD_PARTY*` / `NOTICE*` / `README*`）
- **严重度**：P1（发布阻断——PROJECT_BOOK §9.2 要求工作区含 `LICENSE` 与 `THIRD_PARTY_NOTICES.md`；§11.3 要求“T001 建立依赖许可证清单，T013 独立复核”，项目自身建议 Apache-2.0；IMPLEMENTATION_PLAN §13 发布清单要求 README、运行指南与依赖许可证清单）
- **复现步骤**：`ls LICENSE THIRD_PARTY_NOTICES.md README.md` → 全部不存在；`git ls-files | grep -i "license\|readme\|third"` → 0 行。
- **证据**：`package.json` 锁定 11 个直接依赖（`@modelcontextprotocol/sdk 1.32.2`、react/react-dom `19.3.1`、`@playwright/test 1.65.0`、`@types/node 24.10.1`、`@types/react 19.3.0`、`@types/react-dom 19.3.0`、`@vitejs/plugin-react 5.2.0`、`typescript 5.9.3`、`vite 7.3.7`、`vitest 4.1.12`），`npm ci` 可从 lockfile 复现 193 个包（T012 记录），但没有任何文件列出这些依赖的许可证与锁定版本对应关系；项目自身许可证未声明。
- **修复建议**：新增 `LICENSE`（Apache-2.0，按 PROJECT_BOOK §11.3 建议）；新增 `THIRD_PARTY_NOTICES.md`，逐项列出 11 个直接依赖 + 传递依赖的许可证与锁定版本（以 `package-lock.json` 为准，不得仅按上游 main README 推断）；新增 `README.md`（运行指南）；随后 `verify:release` 的两项许可证检查即通过。

## 4. P2（非阻断，登记处理，不得改变产品边界）

### P2-01 — T007 `fact-matcher.ts` 的 `decodes()` 仍会丢弃声明路径候选，正确性依赖 T008 分类器的 declared-path audit 补偿

- **位置**：`src/analysis/fact-matcher.ts`（`matchFact` 内 `decodes()`，约第 570–595 行）、`src/analysis/classify.ts`（步骤 5a declared-path audit）
- **复现**：MUT-CONFLICT-002（父 DC-021，Cline）：变异把 JSON 镜像里 `order_id` 换成 `SYNTHETIC-CONFLICT-MUT-CONFLICT-002`；`decodes()` 因镜像串解析为 JSON 但不再携带期望值而丢弃该候选，matcher 单独看会报 PRESERVED；分类器 audit 补回 CONFLICTED。T008 报告已登记为“T007 已知局限”，并明确请 T013 复核分工。
- **审查员结论**：补偿有效（mutation 8/8、clean 166/166、Oracle 对照 166/166），不构成误判；但分层是脆弱的——提取层静默丢弃信号，正确性依赖分类器用公开原语重算一次；未来若有第二个分类消费者，会重蹈覆辙。建议修复 T007 本身（让 `decodes()` 保留声明路径候选，至少标记为“声明路径持有不同值”而非丢弃），分类器 audit 保留作纵深防御。

### P2-02 — MUT-CONFLICT-002 的 `observedValues` 携带整条 JSON 镜像串，而非被替换的具体值

- **位置**：`src/analysis/fact-matcher.ts` `carriedValue()`（第 191–206 行：JSON 解析后未找到期望值时返回整个叶子串）；证据 `fixtures/mutations/MUT-CONFLICT-002/analysis.json`（`order-021` 的 `observedValues[1]` 为整条 `'{"order_id": "SYNTHETIC-CONFLICT-…", "total": 55.25}'`）
- **影响**：分类正确（CONFLICTED），但证据粒度粗——读者须自行解析镜像串才能看到被替换的值。建议 `carriedValue` 在 JSON-text 叶子未携带期望值时，返回叶子内与期望值同路径/同键的值（或保留整串的同时附加解析出的差异值）。

### P2-03 — Oracle 的 `analysis.json` 与生产分类器的 fact 记录存在 schema 漂移

- **位置**：`evidence/clients/captures/cline-DC-001/analysis.json` vs `analysis-classifier.json`（逐字段比对，审查员实测）
- **证据**：同一事实（DC-001）上，Oracle 记录缺 `evidence`、`conflictOrigin`、`sourceConflict`、`sourcePaths` 四个字段（分类器有）；`representation` 词汇不同（Oracle `"json"` vs 分类器 `"text"`）；分类、multiplicity、`observedValues` 一致。`verify:oracle-agreement` 只比对分类 + multiplicity，不比对这些字段，所以门禁不受影响；可追溯性靠 `analysis-classifier.json` + `envelope.json` 保留。
- **修复建议**：统一两份输出的 fact schema（至少让 Oracle 输出也含 `evidence` 位置与 `conflictOrigin`），或在 `oracle.py` / `report.ts` 文档中明确“Oracle 输出是分类子集，完整证据见 analysis-classifier.json”。

### P2-04 — 原始证据保留绝对路径（512 处 / 320 个文件）

- **位置**：`evidence/clients/captures/*`（`provider-request.json` 64 处——客户端注入的 working directory；`envelope.json` 64 处——`clientOutcome.configSnapshot` 里的 `cline-mcp-settings.json` 含代理绝对路径；`mock-requests-*.jsonl`、`mcp-trace.jsonl`、`summary.json` 等）
- **证据**：审查员计数：`/home/hatch` 在当前矩阵证据中 512 处；T011/T012 报告 JSON/MD 中 0 处（仅测试日志有 4–6 处 cwd 路径）；API 的 trace 端点显式剥离 `clientOutcome` 后再服务；canonical hash 按 N2/N4/N6 排除路径，全集 hash 两次运行相同。
- **影响**：原始捕获含路径是取证的固有代价，报告与 API 已脱敏；与 T005“不记录用户路径”的字面要求有差距。建议在 T014 归档说明中明确“原始证据保留本地绝对路径、报告与 API 已剥离”，或对 `clientOutcome.configSnapshot` 做路径占位化（`<WORKDIR>`）后再写入 envelope。

### P2-05 — HTTP 入口无显式 JSON 深度 / 数组长度 guard；Mock 对不可解析 body 静默按空处理

- **位置**：`src/mock-llm/server.ts`（`MAX_BODY_BYTES = 10MB` 只有大小上限；`parseBody` 失败返回 `{}`，随后仍按三态脚本返回 tool_call）、`src/api/server.ts`（64KB 上限，无深度 guard）
- **证据**：`src/` 内深度上限只存在于 `path-extractor.ts`（`MAX_DEPTH = 100`）与 `redact.ts`（`maxDepth = 100`），均在解析之后；各处的 `JSON.parse` 失败都被 `try/catch` 接住，不会崩溃——Mock 的处理是把不可解析 body 当空对象继续走脚本。
- **影响**：服务只绑 loopback、只接固定客户端，实际风险低。建议：Mock 在 body 不可解析时返回 400 而不是继续发 tool_call；API 与 Mock 的入口文档注明深度/长度策略（或加一层解析前深度检查）。

### P2-06 — `mock-llm` 的 `redactHeaders` 只脱敏 `authorization`，未复用 `redact.ts` 的敏感名规则

- **位置**：`src/mock-llm/server.ts`（`redactHeaders`，仅 `k.toLowerCase() === "authorization"`）
- **证据**：实测无泄漏——224 条 mock-log 记录的 Authorization 值全为 `"<REDACTED>"`，且两客户端只发 Authorization 头；但若某客户端改发 `x-api-key`，该函数会原样记录。建议复用 `redact.ts` 的 `redactHeaders`（敏感名集合一致）。

### P2-07 — `CaptureStore`（含路径穿越校验）只被测试使用，生产路径未使用

- **位置**：`src/capture/capture-store.ts`（`validateRunId` / `validateRelativeName` / `isPathInside` / `CaptureStore`）；`grep` 全仓库：生产代码无 import，仅 `tests/capture/retention.test.mjs` 引用
- **影响**：穿越防护本身没缺——生产路径靠 `src/api/data.ts` 的 `^DC-\d{3}$` allowlist 与 `src/api/server.ts` 的 `resolve` + `startsWith(uiDir + sep)` 检查；但 `capture-store.ts` 的校验属于死代码。建议删除或接入生产写入路径，二选一并说明。

### P2-08 — Cline 适配器用 `pkill -f 'cline-hub-daemon'` 清理 hub 守护进程

- **位置**：`src/adapters/common.ts`（`killHubDaemon`）
- **影响**：模式匹配是宽泛的进程名匹配，理论上可误杀同名无关进程；实际只在 Cline 运行后调用，且 T009/T012 矩阵均正常。建议改用记录子进程 PID 后定点 kill，或在注释中说明该模式的唯一性假设。

### P2-09 — `envBase` 把父进程的全部环境变量继承给客户端子进程

- **位置**：`src/adapters/common.ts`（`envBase = { ...process.env, PATH: … }`）
- **证据**：证据中无泄漏——Goose env 快照是手工构造的脱敏 JSON，Cline 配置快照只含假 Key（已脱敏）；但若审查员/运行者的 ambient 环境含真实凭证，子进程（Cline/Goose CLI）将可见。建议白名单化传给客户端的环境变量（或显式剔除已知凭证变量），并在适配器文档中说明。

### P2-10 — Canonical 规范化是白名单 N1–N6，客户端未来版本注入新易变字段会使 hash 变化

- **位置**：`src/analysis/canonicalize.ts`、`oracle/python/oracle.py`（N1–N6，两边各自独立实现，规则一致）
- **证据**：T012 报告 §11 已披露；本次新鲜矩阵全集 hash 与 S0 完全相同（`77b309d7…ee4b`），说明本次运行无漂移。建议保留为已知边界：客户端版本升级后须先跑一次 hash 对照再冻结（已有“更新客户端版本必须重新运行 32×2 矩阵”的规则，hash 漂移时按此处理）。

### P2-11 — `test-e2e.mjs` 残留未使用的 `extMatch` 检查

- **位置**：`scripts/t012/test-e2e.mjs` 第 24、27 行（`const extMatch = …; void extMatch;`）
- **证据**：T012 报告 §7 已披露；E2E 的外部请求 0 由 Playwright spec 自身断言，不依赖该变量。建议删除或改为真正的断言。

### P2-12 — goose-DC-023 与 goose-DC-031 共用一个 config hash

- **位置**：`evidence/clients/matrix-summary.json`（`configHashNote` 字段已有说明：两次运行分到同一个临时 Mock LLM 端口 37797，脱敏 env 快照字节相同）
- **影响**：无——该 hash 只覆盖脱敏快照，不是运行身份标识；审查员确认说明与事实一致。建议保留说明即可。

### P2-13 — `verify:offline:full` 会重写已跟踪的 `evidence/offline/offline-report.json`

- **位置**：`scripts/t012/verify-offline-full.mjs`
- **证据**：审查员重跑后 `git status` 出现 `M evidence/offline/offline-report.json`，diff 仅 `dateUtc` 一行变化；已用 `git checkout --` 恢复。
- **影响**：一个名为 verify 的命令带有写副作用，会污染“只执行测试”的门禁工作树。建议改为只在显式 `--write-report` 时写文件，或把报告写到 gitignored 的临时位置。

## 5. P0 检查（0 项；以下 P0 领域逐项核对均未发现破坏）

| P0 领域（IMPLEMENTATION_PLAN §11） | 核对结果 |
|---|---|
| 破坏双边捕获 | 未发现。64/64 组合 linkable；MCP `tools/call` 与响应 64/64 捕获；每组合 3 次 chat completions（T012 记录）；审查员抽查 4 组 envelope 的原始 hash 全部可从文件重算（见 §6.2）。 |
| 真实服务/模型依赖 | 未发现。Mock LLM 只绑 127.0.0.1；客户端只指向本地 Mock（Cline `baseUrl http://127.0.0.1:<port>/v1`、Goose `OPENAI_HOST http://127.0.0.1:<port>`）；`verify:offline` 外网 0；无真实 key（只用 `<REDACTED>`）。 |
| 零真人/离线约束 | 未发现。全部证据来自合成 fixtures 与自动化运行；T012 报告真人参与者 0。 |
| 原始 pass-through | 未发现。direct-vs-proxy golden 字节相同；未知帧/无效 JSON-RPC 均记录为 capture error 且仍原样转发（T004 测试 14/14，含 INVALID_JSON、NOT_JSONRPC、INVALID_UTF8、PARTIAL_FRAME 双向 10 条记录）。 |
| Oracle 独立性 | 未发现。`oracle.py` 只 import Python 标准库（`base64/hashlib/json/re/sys/pathlib`）；生产分类器不 import Oracle，Oracle 不 import 生产代码、不调用生产 HTTP API、不共享 canonicalize/path-extractor/fact-matcher/classify；两边对同一 64 组证据独立得出同一结论（166/166）。 |

## 6. 审查范围九项逐项结论

### 6.1 代理 pass-through

**通过。** `frame-reader.ts` + `stdio-proxy.ts` 逐字节转发（`write(frame.raw)`），T004 golden 证据为 direct-vs-proxy 字节相同
（`31f9b07d…`，3 帧 668 字节，`evidence/tests/t004/verify-pass-through.log`）；未知帧/无效 JSON-RPC（INVALID_JSON、NOT_JSONRPC、INVALID_UTF8、PARTIAL_FRAME、OVERSIZE_FRAME）
均以 `capture_error` 记录在 trace 与 `capture-errors.jsonl`，帧仍原样转发。边界说明：超过 16MB 的单帧会被切分为多帧转发（字节流本身不变，trace 记两条 oversize 记录）——
该行为有文档，32 组 fixtures 均未触发（最大 provider body 16KB）。

### 6.2 捕获边界

**通过。** Envelope 的 hash 是对调用方已保存的原始字节算的，不做规范化；审查员对 4 组样本
（cline-DC-001、goose-DC-025、cline-DC-029、goose-DC-032）的 mcp-request / mcp-response / provider-request 三个文件逐一重算，
12/12 与 envelope 记录一致（含尾换行拼写规则）。Mock LLM 在解析前先记原始 body（`logEvent` 在 `parseBody` 之前），符合 §9.3“Provider 原始 body 先保存再解析”。
Canonical hash 输入排除时间戳、runId、临时端口、pid、绝对路径（`VOLATILE_KEYS` + N1–N6）；100 次重放 100/100（审查员重跑）。
残留：P2-04（绝对路径仍存于原始证据）、P2-10（N1–N6 白名单）。

### 6.3 客户端适配器

**通过。** 两适配器真实驱动客户端，无模拟冒充：
- Cline：`cline auth` + `cline mcp add` + `cline --yolo --json`，版本强校验 3.0.74；审查员抽查 4 组原始文件
  （cline-DC-001、cline-DC-025、cline-DC-029、goose-DC-013）：`cline-run.stdout` 含真实 `run_result` 行与工具调用记录，
  `proxy/mcp-trace.jsonl` 含双向帧，`mock-requests-cline.jsonl` 含 3 次 chat completions；
- Goose：`goose run --no-session --no-profile --with-extension … --max-turns 5`，版本强校验 1.57.0；抽查 goose-DC-025/goose-DC-032 的
  `goose-run.stdout` 与 mock 日志一致，退出码 0。
- 隔离：Cline 用临时 `--config`/`--data-dir`，Goose 用临时 XDG 三目录；home guard 快照 4 条客户端 home 路径、只删运行中新文件；
  矩阵摘要记录 `tempConfigRootsDeleted: true`、`homeFilesRemovedTotal: 0`、`userDailyConfigReadOrWritten: false`。
  残留：P2-08、P2-09。

### 6.4 字段提取与分类

**通过。** 抽查结论与 fixture 预期逐项一致：
- DC-025 来源冲突：Cline 与 Goose 的 `value-025` 均为 CONFLICTED（来源 `content[0].text` 与 `structuredContent.value` 持不同值），`note-025` Cline PRESERVED / Goose MISSING（Goose 扁平化丢 structuredContent，符合其投影合同）；
- DC-029/030/032 协议错误：两客户端 6 个事实全部 PRESERVED——客户端把协议错误渲染为 tool message 文本
  （Cline `{"error": "MCP error <code>: <message>"}`、Goose `"The tool call returned the following error:\n<code>: <code>: MCP error <code>: …"`），
  分类器走 error-rendering 分支，不把 `$.error.*` 路径误当作解包后对象的缺失证据；
- MUT-CONFLICT-002：分类器报 CONFLICTED（与 Oracle 一致），但根因是 T007 `decodes()` 丢弃候选、由分类器 declared-path audit 补偿——见 P2-01、P2-02；
- DC-032 是模拟超时（有界 3000ms 延迟后返回 `-32000` 错误），不是墙钟超时——T012 §11 已记录，审查员在 `src/mcp-fixture/server.ts` 核实；
- 独立性：Oracle 只用 Python 标准库；生产代码无任何 `import … oracle`；Oracle 无任何生产代码 import；两边 canonical 规则 N1–N6 各自独立实现、结果一致（64/64 body hash 一致，全集 hash 相同）。
- 分类分布与 T012 基线一致：PRESERVED 108 / MISSING 56 / CONFLICTED 2 / 其余 0（166 事实）。

### 6.5 脱敏与隐私

**不通过（P1-02），其余部分通过。** 通过的部分：Mock 日志 224 条记录的 Authorization 值全为 `"<REDACTED>"`；
`cline-providers.redacted.json` 0 处假 Key 字面值；T011/T012 报告 0 处字面值；`redact.ts` 的敏感名规则完整；
`verify:offline` 的 auth 泄漏计数 0。不通过的部分见 P1-02（envelope note 128 处 + S0 未脱敏快照 32 处）。
绝对路径残留见 P2-04。无真实密钥、无环境变量值出现在报告中（抽查 `evidence/tests/t011` 的 JSON/MD 报告：假 Key 0 处、`/home/hatch` 0 处）。

### 6.6 离线与安全

**通过，附 3 项 P2。** Mock LLM、API、UI 均只绑 127.0.0.1（`server.listen(port, "127.0.0.1")`、`createApiServer({host: "127.0.0.1"})`、Mock `server.listen(portArg, "127.0.0.1")`）；
Mock 对非 loopback 返回 403 并计数；大小上限：Mock body 10MB、API body 64KB、代理单帧 16MB；fixture ID allowlist `^DC-\d{3}$`；
静态文件防穿越（`resolve` + 前缀检查）；run id 字符白名单。`verify:offline` 与 `verify:offline:full` 均退出码 0（外网 0）。
残留：P2-05（无 JSON 深度/数组长度入口 guard）、P2-06（Mock 只脱敏 Authorization）、P2-07（`CaptureStore` 的校验未接入生产路径）。

### 6.7 许可证

**不通过（P1-03）。** LICENSE、THIRD_PARTY_NOTICES.md、README.md 全部缺失；11 个锁定直接依赖无任何许可证清单。
`package-lock.json` 本身完整（`npm ci` 193 个包可复现，T012 记录），但许可证核对无从做起。

### 6.8 证据覆盖

**基本通过，附 P1-01。** T012 的 10 项验收命令在 `evidence/tests/t012/` 均有日志（10 项验收 + 19 项回归 + Oracle 新鲜矩阵对照）；
审查员重跑其中 4 项 T013 验收命令与 3 项抽查，数字与 T012 报告一致（hash `77b309d7…ee4b` 逐字符相同）。
F-T012-01 在当前提交状态下已补齐：64/64 组 `analysis.json` 均为 Oracle 输出（含 `providerBodyCanonicalSha256` 字段），
`analysis-classifier.json` 同步保留分类器输出；但流程缺口未在代码层面补齐，见 P1-01。
`POST /api/runs` 不重跑客户端：`src/api/runs.ts` 注释与 T010 报告 §10.1 均明文记录，审查员核实 `runs.create` 只查已有捕获是否存在，不启动任何进程。

### 6.9 已知未测边界是否如实记录

**通过。** 以下边界在 T007 报告 §82、T008 报告 §90–91、T012 报告 §11 均有明文记录，审查员核实与代码/证据一致：
- 数组形式 content parts 与 `image_url` 数据 URL 在 64 组捕获中未出现——适配器分支已实现但无真实样本覆盖；
- `EXPECTED_CLIENT_HANDLED` 在干净 32 组中无真实样本（仅 Oracle golden tests 与合成用例覆盖；DC-029/030/032 的 disposition 均为 MODEL_VISIBLE，因两客户端实际把协议错误转发给了模型）；
- Windows/macOS 未测；跨机器复现未测；真实网络隔离下的代理行为未测（本地 loopback + 证据扫描口径）；
- DC-032 模拟超时、DC-025 来源冲突、DC-031 `count: "two"` 故意 schema 不符，均已记录为设计事实；
- Canonical 规范化为白名单 N1–N6（见 P2-10）。

## 7. `verify:release` harness 说明（审查时补的唯一代码）

- **原因**：IMPLEMENTATION_PLAN §T013 / §T014 把 `npm run verify:release` 列为验收命令，但审查对象 commit 不存在该脚本（`package.json` 无此项）。
- **新增文件**：`scripts/t013/verify-release.mjs`（只读核验；唯一写操作是子进程 `npm run build` 产生的 gitignored `dist/`），
  `package.json` 增加 1 行脚本。
- **检查项（9 项）**：git HEAD、worktree 干净、跟踪源码树 hash（165 个文件）、`npm run build`、证据中假 Key 字面值扫描、
  mock-log Authorization 脱敏、LICENSE、THIRD_PARTY_NOTICES.md、新鲜矩阵 64 组 `analysis.json` 须为 Oracle 输出（F-T012-01 回归 guard）。
- **本次运行结果**：提交前 5/9 通过、退出码 1（失败 4 项：worktree-clean 为提交前预期状态；其余 3 项对应 P1-02、P1-03）。
  提交后重跑结果见 §8（`git-worktree-clean` 应翻转为通过，其余失败项不变，直至修复任务落地）。
- **未改动**：`src/`、`fixtures/`、`oracle/`、`scripts/s0/`、`scripts/t009/`、`scripts/t011/`、`scripts/t012/`、规格文件、MEMORY.md；
  未碰 GitHub、Drive，未给 Sam 发消息。

## 8. 提交与复核记录

- 本次审查的改动文件（应只有以下三类）：
  - `evidence/review/independent-review.md`（本报告）
  - `evidence/review/logs/t013-*.log`（9 份验收/抽查日志）
  - `scripts/t013/verify-release.mjs` + `package.json`（1 行脚本；审查时补的只读 harness）
- 提交消息：`T013: independent review (P0 0 / P1 3 / P2 13)`（见 git log）。
- 提交后重跑 `npm run verify:release`：退出码 1，9 项检查 6 通过；`git-worktree-clean` 已翻转为 PASS，
  仍失败的 3 项为 `evidence-no-dummy-key-literal`（192 个文件，其中 1 个是本报告自身，底层证据仍为 191 个）、
  `license-present`、`third-party-notices-present`，直至 P1-02/P1-03 修复。日志见 `evidence/review/logs/t013-verify-release-postcommit.log`。

## 9. 诚实说明

- 审查员没有重跑 64 组合完整客户端矩阵（原因见 §1 与 P1-01：无防护的重跑会覆盖好证据）；矩阵结论采信 T012 日志 + 审查员对 64 组 `analysis.json`、
  4 组 envelope hash、4 组原始捕获文件的抽查复核。
- 审查员没有运行 `npm test` 全量（T012 已跑 12/12、201 测试）；抽查的 3 个关键套件全部通过。
- 审查员没有访问任何外部模型服务；全部工作在 VM 本地完成（读代码 + 跑本地命令）。
- P1-02 的实际危害有限（假 Key 是固定值、仅本地使用、无真实凭证），但它是白纸黑字的合同违反且系统性出现，故定 P1 而非 P2；
  若修复任务认为应降级，须由该任务说明理由并经独立复审确认，不得静默降级。
- 本报告未压下任何发现的问题；修复由另派任务执行。
