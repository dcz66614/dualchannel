# P018 T012 — 全量门禁报告（S4 总门禁）

- 任务：T012（S4 全量自动化、离线、隐私与性能门禁）
- Base commit：`7d433bf`（T011 通过 + 协调员亲自重跑验收，工作树干净）
- 日期：2026-11-08（UTC 约 02:05–02:30）。真人参与者：0。用户价值：USER_VALUE_NOT_MEASURED。
- 结论：**T012 = PASS。十项验收命令全部退出码 0；全部回归命令全部退出码 0；P0/P1 = 0。**
- 施工方式：门禁任务只执行测试，未修改任何产品逻辑。唯一新增代码是门禁 harness（见 §1），以及一次 harness 自身解析 bug 的修正（见 §7）。发现的一项流程缺口见 §6（F-T012-01），已按 T009 既有步骤在门禁内补齐，未改产品代码。

## 1. 门禁 harness（本次新增，任务明确授权补齐缺失脚本）

`npm test`、`npm run test:e2e`、`npm run benchmark` 在 base commit 不存在，按任务要求补齐为只做“跑测试、汇总结果”的 harness 脚本；另加 `verify:offline:full`（把 S0 离线规则扩展到本次新鲜矩阵证据）。

| 文件 | 说明 |
|---|---|
| `scripts/t012/runner.mjs`（新增） | 共享运行器：子进程执行、退出码/耗时捕获、百分位/汇总统计 |
| `scripts/t012/test.mjs`（新增） | `npm test`：依次跑 11 个 `test:*` 套件 + Oracle golden tests，汇总退出码与通过数；任一套件非 0 即 FAIL |
| `scripts/t012/test-e2e.mjs`（新增） | `npm run test:e2e`：跑既有 `test:e2e:dashboard`（Playwright Dashboard 键盘 E2E），退出码直传 |
| `scripts/t012/benchmark.mjs`（新增） | `npm run benchmark`：32 fixtures 离线分析 P95 与单次捕获文件解析 P95，按 PROJECT_BOOK §10.1 目标判定；输出 `evidence/performance/benchmark.csv` + `benchmark-report.md` |
| `scripts/t012/verify-offline-full.mjs`（新增） | `npm run verify:offline:full`：与 `scripts/s0/verify-offline.mjs` 相同规则，扫描 S0 捕获 + 新鲜矩阵捕获 + mutations（含每捕获 `mock-requests-<client>.jsonl` 的 remote/authorization、cline baseUrl、goose OPENAI_HOST 结构检查） |
| `package.json`（修改，仅加 4 行脚本） | `test`、`test:e2e`、`benchmark`、`verify:offline:full`；零新依赖，未改动 lockfile |

未改动：`src/`、`fixtures/`、`oracle/python/`、`scripts/s0/`、`scripts/t009/`、`scripts/t011/`、规格文件。`npm ci` 从 lockfile 重装：193 个包，与 T010 记录一致。

## 2. 十项验收命令（全部退出码 0）

| # | 命令 | 退出码 | 关键数字 | 日志 |
|---|---|---:|---|---|
| 1 | `npm ci` | 0 | 193 packages，可从 lockfile 复现 | `npm-ci.log` |
| 2 | `npm run typecheck` | 0 | tsc（含 UI 配置）通过 | `typecheck.log` |
| 3 | `npm run build` | 0 | tsc + Vite 构建通过 | `build.log` |
| 4 | `npm test` | 0 | **12/12 套件，201 个测试全部通过**（见 §3） | `npm-test.log`、`npm-test-summary.json` |
| 5 | `npm run test:client-matrix` | 0 | **64/64 达 fixture 预期，64/64 linkable**，166 事实，耗时 441s（真实完整矩阵，无抽查、无模拟） | `client-matrix.log` |
| 6 | `npm run test:e2e` | 0 | Playwright Dashboard E2E **2/2 通过**，外部请求 0（spec 内断言 `external == []`） | `test-e2e.log` |
| 7 | `npm run verify:oracle-agreement` | 0 | 分类一致 **166/166**，multiplicity 一致 **166/166**，clean golden 一致 **166/166**，canonical body hash 一致 **64/64**，全集 canonical hash 与 Oracle 相同 `77b309d7…ee4b` | `verify-oracle-agreement.log` |
| 8 | `npm run verify:offline` | 0 | 外网 URL **0**、非 loopback Mock 远程 **0**、真实 key 特征 **0**、Authorization 泄漏 **0**（S0 集；99 个 json-schema.org 方言标识符按既定口径排除） | `verify-offline.log` |
| 8b | `npm run verify:offline:full`（T012 扩展） | 0 | 扫描 **1833 个文件、128 组捕获**（S0 64 + 新鲜矩阵 64），外网 URL **0**、非 loopback 远程 **0**、key 特征 **0**、auth 泄漏 **0**（195 个 json-schema.org 方言标识符排除并注明原因） | `evidence/offline/verify-offline-full.log`、`evidence/offline/offline-report.json` |
| 9 | `npm run hash:replay -- --runs 100` | 0 | **100/100 一致**，`77b309d7dd9288e18b35e9fd8ddda64a42e2fc7adfee06a093d8d3267466ee4b` ×100 | `hash-replay.log` |
| 10 | `npm run benchmark` | 0 | 32 fixtures 离线分析 **P95 1.637 ms**（≤500），单次捕获解析 **P95 0.055 ms**（≤100） | `benchmark.log`、`evidence/performance/benchmark-report.md` |

## 3. `npm test` 明细（12/12 套件，201 测试）

| 套件 | 通过数 |
|---|---:|
| test:proxy | 14 |
| test:capture | 33 |
| test:correlation | 7 |
| test:redaction | 10 |
| test:retention | 7 |
| test:path-extractor | 10 |
| test:projection | 11 |
| test:representations | 14 |
| test:classify | 27 |
| test:report | 12 |
| test:ui（Vitest） | 11 |
| oracle_tests.py | 45 |
| **合计** | **201** |

## 4. 64 组合矩阵（本次新鲜运行，Cline 3.0.74 / Goose 1.57.0）

- 64/64 达 fixture 预期；64/64 linkable；每组合 3 次 chat completions，全矩阵 192 次；MCP `tools/call` 与响应 64/64 捕获；无一组合超时。
- 166 个事实分类分布：PRESERVED **108**、MISSING **56**、CONFLICTED **2**（均为 DC-025 来源冲突）、DUPLICATED 0、REWRITTEN 0、EXPECTED_CLIENT_HANDLED 0、CAPTURE_INCOMPLETE 0。
- 字段保留率（观测指标，非通过标准）：Cline **80/81**（98.8%，唯一非保留为 DC-025 来源冲突），Goose **25/81**（30.9%）。与 S0/T009 数字完全一致。
- 独立 Oracle 对新鲜矩阵捕获集（`oracle.py --verify fixtures/ evidence/clients/captures/`，见 §6）：64 捕获、166 事实、预测一致 **166/166**；保留率 Cline 80/81、Goose 25/81；`CANONICAL_SHA256=77b309d7…ee4b`，与 S0 基线逐字符相同。日志：`oracle-verify-clients.log`。
- 矩阵摘要：`evidence/clients/matrix-summary.json` 与 `evidence/tests/t009/matrix-summary.json`（本次运行刷新：stamp/runId/wallMs 更新，结论数字不变）。

## 5. 性能（PROJECT_BOOK §10.1，目标数字未改）

捕获集：本次新鲜矩阵 `evidence/clients/captures/`；Node v24.22.1；不含客户端启动与工具执行（分析/解析 only）。

| 指标 | n | 均值 | p50 | **P95** | 最大 | 目标 | 结果 |
|---|---:|---:|---:|---:|---:|---:|---|
| 32 fixtures 离线分析（读盘 + 双客户端分类，每 fixture） | 160 | 0.756 ms | 0.533 ms | **1.637 ms** | 13.893 ms | ≤ 500 ms | PASS |
| 单次捕获文件解析（JSON.parse provider-request.json） | 640 | 0.027 ms | 0.029 ms | **0.055 ms** | 1.345 ms | ≤ 100 ms | PASS |

诊断子指标（不门禁）：纯分类（文件预加载）P95 0.493 ms；读盘+解析 P95 0.092 ms。Provider-request 文件 3770–16216 字节，64 个。原始逐样本数据：`evidence/performance/benchmark.csv`（1152 行 + 表头）。

## 6. 门禁中发现并记录的问题

### F-T012-01（流程缺口，非产品缺陷；已在门禁内按既有步骤补齐）

- **现象**：T012 验收清单未包含“对新鲜矩阵捕获集跑 Oracle `--verify`”一步。矩阵运行器按设计把生产分类器输出先写入 `analysis.json`，注释写明“analysis.json is overwritten later by the Oracle's analysis.json”（`src/adapters/run-combo.ts`）。T012 首次跑 `test:export` 时，新鲜捕获的 `analysis.json` 仍是分类器副本（无 `providerBodyCanonicalSha256` 等 Oracle 字段），导致 64 组报告的该字段为 `null`、reportHash 与 T011 值不同（`regression-test-export.log` 有据；`verify:report-hashes` 当时仍 385/385 通过，因其复算的是报告自洽性，不补 Oracle 字段）。
- **处理（未改产品代码）**：按 T009 既有做法补跑 `python3 oracle/python/oracle.py --verify fixtures/ evidence/clients/captures/`（退出码 0，166/166，见 §4），再重跑 `test:export` + `verify:report-hashes`（均退出码 0：export 64/64、hash 65/65、证据 64/64；report-hashes 385/385）。补齐后 cline 32 组报告与 T011 逐字节相同（仅 `sourceRunId` 为新 runId）；goose 32 组仅 `providerTraceHash`/`reportHash` 不同，原因是 Goose 原始 body 含墙钟时间戳（S0/T003-FIX 已记录的已知行为；canonical hash 不变，全集 hash 仍为 `77b309d7…ee4b`）。`matrixHash` 相应变化（`0453a4a1…` → `3e22e397…`）完全由该原因解释。
- **建议**：T013/T014 的门禁清单应明确加入 Oracle `--verify`（新鲜矩阵捕获集）一步，或由矩阵运行器文档化该后置步骤。本报告不改动运行器（门禁任务不改代码）。

### P0/P1 缺陷：0 项

本次门禁未发现任何产品缺陷。`npm test`、`test:client-matrix`、`test:e2e`、`verify:oracle-agreement`、`verify:offline`、`hash:replay`、`benchmark` 全部通过；回归（§8）全部通过。

## 7. Harness 自身说明（诚实记录）

- `scripts/t012/test.mjs` 初版的通过数解析只认 `# pass N`，而 `node --test` 实际输出 `ℹ pass N`，导致首版 summary 中 `passed: null`（套件退出码本身正确，12/12 均 0）。已修正解析（另覆盖 Vitest 与 Oracle 的输出格式），并**重跑整套 `npm test`**，本报告数字取自修正后运行的日志与 summary（12/12，201 测试）。
- `scripts/t012/test-e2e.mjs` 中有一个未使用的 `extMatch` 检查（已 `void` 标注）；E2E 的外部请求 0 由 Playwright spec 自身断言（`expect(external).toEqual([])`，两测试均有），harness 不依赖它。该 wart 不影响门禁结论，留待 T013 顺手清理或保留。
- `scripts/t012/verify-offline-full.mjs` 初版用错误的 Mock 日志文件名（`mock-llm.log`，不存在）做 remote/auth 检查，该两项检查当时是空洞的（其余 URL/key 检查真实有效，仍为 0）。已按 `scripts/s0/verify-offline.mjs` 的结构检查修正（`mock-requests-<client>.jsonl` 的 `remote` + `authorization`、cline baseUrl、goose OPENAI_HOST），重跑后 PASS；并独立复核：448 条 Mock 请求记录全部 `remote = 127.0.0.1`、`authorization = <REDACTED>`。

## 8. 回归：T004–T011 全部验收命令（全部退出码 0）

| 命令 | 退出码 | 关键数字 |
|---|---:|---|
| test:proxy | 0 | 14/14 |
| test:capture | 0 | 33/33 |
| test:correlation | 0 | 7/7 |
| test:redaction | 0 | 10/10 |
| test:retention | 0 | 7/7 |
| test:path-extractor | 0 | 10/10 |
| test:projection | 0 | 11/11 |
| test:representations | 0 | 14/14 |
| test:classify | 0 | 27/27 |
| test:mutations | 0 | **8/8 检出**（DROP/DUPLICATE/REWRITE/CONFLICT 各 2/2；父捕获对照全部 PRESERVED） |
| test:report | 0 | 12/12 |
| test:export | 0 | 64/64 报告，166 事实；report hash 65/65；证据 hash 64/64（补 Oracle 步骤后重跑，数字相同） |
| verify:report-hashes | 0 | **385/385**（矩阵组合交叉核对 64/64） |
| test:ui | 0 | 11/11（2 个文件） |
| test:e2e:dashboard | 0 | 2/2，外部请求 0 |
| fixtures:validate | 0 | 32/32（s0 32/32、ajv-schema 32/32、manifest 32/32、hashes 32/32、mutations 8/8） |
| fixtures:coverage | 0 | 32/32（text 6、nested-json 6、image 6、structured 8、error 6） |
| fixtures:hash | 0 | 32/32 稳定（两次重算 + 字段 + SHA256SUMS + manifest 一致） |
| oracle_tests.py | 0 | golden tests **45/45** |

回归日志：`evidence/tests/t012/regression-*.log`（test:export 与 verify:report-hashes 各有两份：补 Oracle 步骤前后各一，见 §6）。

**clean 误报**：生产分类器在 64 组合新鲜捕获、166 事实上的输出与 fixture 逐事实预期全部一致（matrix 64/64 达预期；Oracle 对照 166/166），**误报 0**。**外网成功请求**：0（§2 #8/8b 及独立复核）。

## 9. 通过标准逐项核对（IMPLEMENTATION_PLAN §T012 / PROJECT_BOOK §10）

| 指标 | 目标 | 实测 | 结果 |
|---|---:|---|---|
| 原始 fixtures | 32/32 | 32/32 | PASS |
| 客户端矩阵 | 64/64 达预期 | 64/64 | PASS |
| Oracle 一致率 | 100% | 166/166（S0 集 + 新鲜矩阵集各 166/166） | PASS |
| mutation 检出率 | 100% | 8/8 | PASS |
| clean 误报率 | 0% | 0/166 | PASS |
| 外网成功请求 | 0 | 0 | PASS |
| hash 100 次重放 | 100/100 | 100/100（`77b309d7…ee4b`） | PASS |
| 离线分析 P95 | ≤ 500 ms | 1.637 ms | PASS |
| 单次捕获解析 P95 | ≤ 100 ms | 0.055 ms | PASS |
| P0/P1 | 0 | 0 | PASS |
| 真人参与者 | 0 | 0 | PASS |

## 10. 证据与提交说明

- 本次证据：`evidence/tests/t012/`（35 个文件：10 项验收 + 19 项回归 + Oracle 新鲜矩阵对照 + 补充日志/汇总）；`evidence/offline/offline-report.json` + `verify-offline-full.log`；`evidence/performance/benchmark.csv` + `benchmark-report.md`。
- 本次提交同时含：新鲜矩阵捕获（`evidence/clients/captures/`，64 组）与矩阵摘要（`evidence/clients/matrix-summary.json`、`evidence/tests/t009/matrix-summary.json`，仅 stamp/runId/wallMs 更新）；`evidence/tests/t011/` 报告与 `evidence/tests/t010/` E2E 产物由回归运行对新鲜矩阵重新生成（cline 报告除 runId 外与 T011 相同；goose 差异仅为原始 body 墙钟时间戳，见 §6）；`evidence/tests/t009/matrix.log` 已恢复为 T009 原文件（新鲜矩阵完整 stdout 在 `evidence/tests/t012/client-matrix.log`）。
- 未触碰：`evidence/s0/`、`evidence/tests/t008/`（Oracle `--verify` 重写 S0 `analysis.json` 后内容与提交前完全相同，无 diff）、`fixtures/`、`oracle/`、`src/`、规格文件。未碰 GitHub、Drive、MEMORY.md，未给 Sam 发消息。

## 11. 诚实说明（继承的已知边界，未在本次门禁中改变）

- 冻结的 32 组中没有 `EXPECTED_CLIENT_HANDLED` 的 fixture（S0/T006 已记录）；该分类仅由 Oracle golden tests 与合成用例覆盖，未在真实客户端运行中出现。
- DC-032 是模拟超时（有界 3000ms 延迟后返回 JSON-RPC 错误），不是墙钟超时；DC-025 是来源冲突 fixture；DC-031 的 `count: "two"` 是故意 schema 不符（以上均为 S0/T006 已记录的设计事实）。
- Canonical hash 规范化是白名单规则 N1–N6（Oracle 报告 §8.6）：客户端未来版本注入新易变字段会使 hash 变化并暴露问题，需审计追加规则；本次新鲜矩阵全集 hash 与 S0 完全相同，说明本次运行无此类漂移。
- 数组形式 content parts 与 `image_url` 数据 URL 在 64 组捕获中仍未出现（T007/T008 已记录）；适配器分支存在但无真实样本覆盖。
- 未测：Windows/macOS；跨机器复现；真实网络隔离下的代理行为（本门禁为本地 loopback + 证据扫描口径，与 S0/T009 相同）。
