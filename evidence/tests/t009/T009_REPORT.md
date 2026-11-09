# P018 T009 — Cline / Goose 自动化适配器报告

状态：**T009 = PASS**。Base commit：`d98db93`（T008 通过）。日期：2026-11-08。
真人参与者：0。用户价值：USER_VALUE_NOT_MEASURED。
本任务全程在 VM 本地完成，未使用任何外部模型路线（WorkBuddy / Qoder 均未调用）。

## 交付

- `src/adapters/common.ts` — 生产级共享助手：绝对路径客户端二进制、Mock LLM 启动、run_result 监听、家目录隔离守卫、Mock/代理日志摘要。
- `src/adapters/cline/index.ts` — Cline 自动化适配器：隔离配置目录生成 → `cline auth`（固定假 key）→ `cline mcp add dualchannel-mock`（本地代理）→ `cline --yolo --json` 固定 tool call 驱动 → 以 `run_result` 为完成信号；脱敏配置快照 + SHA-256。
- `src/adapters/goose/index.ts` — Goose 自动化适配器：隔离 XDG 配置树 → 环境变量 Provider（`OPENAI_HOST` 不带 `/v1`）→ `goose run --no-session --no-profile --with-extension` → `--max-turns 5`；脱敏 env 快照 + SHA-256。Goose 的 tool 消息扁平化按 T007 投影合同如实处理，不做任何补全。
- `src/adapters/run-combo.ts` — 单组合运行器：调用适配器 → T004 `buildCaptureEnvelope` 生成 envelope → T005 `buildCorrelationKey` 关联 → T008 `classifyCapture` 分类 → 写 `envelope.json` / `analysis.json` / `summary.json`。
- `scripts/t009/run-client.mjs`、`run-matrix.mjs`、`verify-offline.mjs` — 冒烟、64 组合矩阵、T009 离线门禁。
- `package.json` 新增脚本：`test:client:cline`、`test:client:goose`、`test:client-matrix`（另加 `verify:t009:offline`）。

## 验收命令（全部退出码 0）

| 命令 | 结果 |
|---|---|
| `npm run test:client:cline` | 退出码 0；冒烟 3/3 达 fixture 预期（DC-001、DC-019、DC-027） |
| `npm run test:client:goose` | 退出码 0；冒烟 3/3 达 fixture 预期（DC-001、DC-019、DC-027；其中 DC-019 为预期 5 MISSING） |
| `npm run test:client-matrix` | 退出码 0；**64/64 达 fixture 预期，64/64 linkable**，耗时 383 秒 |

## 64 组合矩阵结果

- 分类分布（166 个事实）：PRESERVED **108** / MISSING **56** / DUPLICATED 0 / REWRITTEN 0 / CONFLICTED **2** / EXPECTED_CLIENT_HANDLED 0 / CAPTURE_INCOMPLETE 0。
- 字段保留率（必需事实 81 个/客户端）：Cline **80/81 = 98.8%**；Goose **25/81 = 30.9%**。
- 每组合预测一致：166/166（每个事实的分类与 fixture 的 `expectedClassificationByFact` 一致）。
- 每组合 3 次 chat completions，全矩阵共 192 次；MCP `tools/call` 与响应 64/64 捕获；关联状态 `linked` 64/64。
- 分布与 S0 的观测结果逐数一致（PRESERVED 108 / MISSING 56 / CONFLICTED 2；Cline 80/81、Goose 25/81）。Goose 的 56 个 MISSING 全部是 structuredContent / 图片 / 结构化错误载荷——是客户端实测行为，不是适配器 bug。

## 独立 Oracle 对照（T009 捕获集）

- `python3 oracle/python/oracle.py --verify fixtures/ evidence/clients/captures/`：退出码 0；64 捕获、166 facts、预测一致 **166/166**；保留率 Cline 80/81、Goose 25/81。
- `CANONICAL_SHA256=77b309d7dd9288e18b35e9fd8ddda64a42e2fc7adfee06a093d8d3267466ee4b`——**与 S0 的 H1=H2=H3 完全相同**：生产适配器复现的捕获集在规范化层面与 S0 捕获集一致。
- 生产分类器（`analysis-classifier.json`，Oracle 写入 `analysis.json` 之前保存）与 Oracle 逐事实对照：分类一致 **166/166**、multiplicity 一致 **166/166**、不符 0；Oracle 的原始 `providerBodySha256` 与各组 `envelope.json` 的 `rawBodySha256` 逐一相等（0 处不符）。

## 版本矩阵证据

- Cline CLI **3.0.74**（`~/.npm-global/bin/cline`，`--version` 实测），Goose CLI **1.57.0**（`~/.local/bin/goose`，实测），与 T001 冻结版本一致。
- 临时配置 hash：每组合脱敏配置快照的 SHA-256 记录在 `evidence/clients/client-versions.json` 的 `configHashes`（64 组）。64 组中有 **63 个不同值**：goose-DC-023 与 goose-DC-031 共用一个 hash，原因是两次运行被分配到同一个临时 Mock 端口 37797，脱敏 env 快照逐字节相同（hash 只覆盖脱敏快照内容，端口包含在内；这是审计记录，不是运行身份）。
- 隔离：临时配置目录每组合运行后删除（`tmp/t009-*` 无残留）；家目录隔离守卫全矩阵共删除 0 个运行期新建文件（即客户端未向日常配置路径写入新文件）；未读取、未改写用户日常配置；未改客户端源码。
- 证据目录：`evidence/clients/captures/<client>-<fixtureId>/`（64 组，每组 envelope + mcp-request/response + provider-request + analysis（Oracle）+ analysis-classifier（T008）+ summary + Mock 日志 + 代理 trace + 脱敏配置快照 + 客户端 stdout/stderr）；汇总 `evidence/clients/matrix-summary.json`；本报告与完整日志在 `evidence/tests/t009/`。

## Provider 原始 body 抽查（逐字核对，非抽样断言的替代）

- cline-DC-019：tool 消息长 219 字符，可解析为 JSON，含 `structuredContent` 与 `DCF-019-A`。
- goose-DC-019：tool 消息为 28 字符纯文本 `Found two synthetic records.`，structuredContent 值真实缺失（与 S0 一致）。
- goose-DC-013：tool 消息含图片占位句 `This tool result included an image that was omitted as the model does not support vision.`。
- cline-DC-029：tool 消息 `{"error":"MCP error -32602: Invalid params: ..."}`；goose-DC-029：`The tool call returned the following error:\n-32603: -32602: MCP error -32602: ...`——两客户端均把协议错误转发给模型。
- DC-025：两客户端均为 CONFLICTED（来源冲突，`value-025`；`note-025` 在 Cline 上 PRESERVED、在 Goose 上 MISSING）。

## 离线核验

`npm run verify:t009:offline`：退出码 0；64 组捕获检查通过。
计数器（全为 0）：externalUrls=**0**、nonLoopbackRemotes=**0**、keyHits=**0**、authLeaks=**0**。
另有 96 个 json-schema.org 方言标识符被排除并注明原因（Goose tool 定义中的命名空间字符串，非真实请求；S0 同口径为 99，含 mutations 目录）。

## 回归（全部退出码 0）

| 命令 | 结果 |
|---|---|
| `npm run build` | 0 |
| `npm run test:proxy` | 0（14 pass / 0 fail） |
| `npm run test:capture` | 0（33 pass / 0 fail） |
| `npm run test:correlation` | 0（7 pass / 0 fail） |
| `npm run test:redaction` | 0（10 pass / 0 fail） |
| `npm run test:retention` | 0（7 pass / 0 fail） |
| `npm run test:path-extractor` | 0（10 pass / 0 fail） |
| `npm run test:projection` | 0（11 pass / 0 fail） |
| `npm run test:representations` | 0（14 pass / 0 fail） |
| `npm run test:classify` | 0（27 pass / 0 fail） |
| `npm run test:mutations` | 0（四类各 2/2，检出率 100%） |
| `npm run fixtures:validate` | 0（32/32） |
| `npm run fixtures:coverage` | 0（PASS） |
| `npm run fixtures:hash` | 0（32/32 稳定） |
| `npm run verify:oracle-agreement`（S0 集） | 0（分类 166/166、multiplicity 166/166、clean-golden 166/166、body hash 64/64，CANONICAL 与 S0 相同） |
| `python3 oracle/python/oracle_tests.py` | 0（45 passed / 0 failed） |

## 诚实说明

1. **Cline 进程滞留（已知行为，非新问题）。** 2 个组合（cline-DC-011、cline-DC-021）的 `runExitCode` 为 null：`run_result` 发出后进程未自行退出，由监听器按 T001 结论 kill。完成判定以 `run_result`（非 error）为准，与 S0 做法一致；其余 62 组合进程正常退出 0。
2. **DC-032 是模拟超时，不是墙钟超时**（S0 已记录）：服务端有界延迟 3000ms 后返回 JSON-RPC 错误；两客户端均转发错误文本，事实全部 PRESERVED。
3. **冻结的 32 组中没有 `EXPECTED_CLIENT_HANDLED` 的 fixture**（S0 已记录）：该分类仍只由 Oracle golden tests 覆盖，未在真实客户端运行中出现。
4. **未做的事。** 未碰 fixtures/、oracle/python/、src/proxy/、src/capture/、src/analysis/、src/mcp-fixture/、src/mock-llm/ 的已验证行为（只 import 调用）；未碰 Drive、GitHub；未向 Sam 发消息；未改 MEMORY.md 与 P018 规格文件；未调用真实 Provider、未使用真实 key（全程固定假值 `<REDACTED>`，日志中脱敏）。
5. **日志中的 `exit=?`。** 矩阵日志里个别 Cline 组合显示 `exit=?` 即上述 null 退出码，见第 1 条；不是超时（`timeout=false`，无一组合超时）。

## 证据文件索引

- `evidence/clients/matrix-summary.json`、`evidence/clients/client-versions.json`
- `evidence/clients/captures/<client>-<fixtureId>/`（64 组）
- `evidence/tests/t009/T009_REPORT.md`（本文件）、`matrix.log`、`matrix-stdout.log`、`client-cline.log`、`client-goose.log`、`oracle-verify.log`、`offline.log`、`regressions.log`、`client-cline-summary.json`、`client-goose-summary.json`、`matrix-summary.json`
