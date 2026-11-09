# P018 T004 — 原始 pass-through 与 Capture Envelope 报告

状态：**T004 完成，全部验收通过**。Base commit：`83a7a6b`（S0 PASS）。
日期：2026-11-08。真人参与者：0。用户价值：USER_VALUE_NOT_MEASURED。
施工方式：代码由施工员本人编写，未调用任何外部模型。

## 改动文件

| 文件 | 说明 |
|---|---|
| `src/proxy/frame-reader.ts`（新增） | 帧边界读取：stdio 行/帧切分、部分帧、超大帧（默认 16 MiB 上限）、无效 UTF-8；原始字节全保留；`parseJsonRpc` 把未知帧/无效 JSON-RPC 分类为捕获错误，绝不改写或丢弃 |
| `src/capture/capture-envelope.ts`（新增） | Capture Envelope 生成（`dualchannel.capture.v1`）：schemaVersion、runId、fixtureId、client id/version、MCP request id/method/tool name、原始 MCP 请求/响应 hash 与文件、Provider endpoint/path/request index、Provider raw body hash 与文件、redaction summary、analysis file、correlation、captureErrors、canonicalSha256；hash 输入排除时间戳、随机 runId、临时端口、进程 ID、绝对路径 |
| `src/proxy/stdio-proxy.ts`（升级） | 改用 FrameReader 做帧切分与转发；转发语义与 S0 完全一致（字节原样转发、不发自有 JSON-RPC 消息、诊断只写 stderr）；trace 记录新增 `rawSha256` 与帧标志，捕获错误同时写入 `capture-errors.jsonl`，`parse_error` 字段保留供 S0 脚本读取 |
| `package.json` | 新增脚本 `test:proxy`、`test:capture`、`verify:pass-through` |
| `tests/proxy/frame-reader.test.mjs`（新增） | FrameReader 单元测试 11 个 |
| `tests/proxy/stdio-proxy.test.mjs`（新增） | 代理集成测试 3 个（含 echo golden 与真实 fixture server golden） |
| `tests/capture/capture-envelope.test.mjs`（新增） | Envelope 单元测试 9 个 |
| `scripts/t004/verify-pass-through.mjs`（新增） | 真实双客户端端到端核验脚本（4 组合 + direct-vs-proxy golden） |
| `evidence/tests/t004/`（新增） | 三个验收命令的完整日志、S0 回归日志、本报告；`pass-through/` 下每组合的 envelope、原始文件、trace、Mock 日志、客户端 stdout/stderr、summary.json、PASS_THROUGH_REPORT.md |

未改动：`fixtures/`、`oracle/python/`、`src/mcp-fixture/server.ts`、`src/mock-llm/server.ts` 的对外行为、`scripts/s0/`（S0 验收脚本行为未动）、`~/workspace/P018_*` 规格文件。

## 验收命令（全部退出码 0）

| 命令 | 退出码 | 关键数字 |
|---|---|---|
| `npm run test:proxy` | 0 | 14/14 通过（11 帧单元 + 3 代理集成，含 2 个 pass-through golden） |
| `npm run test:capture` | 0 | 9/9 通过 |
| `npm run verify:pass-through` | 0 | 4/4 组合 linkable；32/32 单项检查通过；golden PASS |

`verify:pass-through` 细节（真实 Cline 3.0.74 + Goose 1.57.0 闭环，DC-001/DC-019）：

| 组合 | mcpRequestId | providerRequestIndex | containsToolResult | captureErrors |
|---|---|---|---|---|
| cline DC-001 | 3 | 2 | true | 0 |
| goose DC-001 | 3 | 3 | true | 0 |
| cline DC-019 | 3 | 2 | true | 0 |
| goose DC-019 | 3 | 3 | true | 0 |

每组合 8 项检查全部通过：linkable、envelope hash 从保存文件复算一致、request id 关联 MCP 请求/响应/Provider 请求、Provider 请求含 tool 结果、零捕获错误、客户端 stdout 无代理诊断、trace 内无代理诊断、canonicalSha256 格式正确。
Golden（fixture server 直接运行 vs 经代理，DC-019，3 帧 668 字节）：直接与代理输出字节完全相同，SHA-256 均为 `31f9b07dee7b6b8b37b0614e8ba57ddeffe161dd790364d3d19a7217411cf2d1`。

## S0 回归（全部退出码 0，新代理参与实测）

| 命令 | 退出码 | 数字 |
|---|---|---|
| `npm run build` | 0 | tsc 通过 |
| `npm run fixtures:validate` | 0 | 32/32 fixtures 通过 |
| `python3 oracle/python/oracle_tests.py` | 0 | golden tests 45/45 |
| `npm run test:s0:cline`（T002 最小闭环，额外回归） | 0 | PASS：3 次 chat completions、1 次 tools/call、3 次 MCP 响应、canary 在 stdout |
| `npm run test:s0:goose`（T002 最小闭环，额外回归） | 0 | PASS：3 次 chat completions、1 次 tools/call、4 次 MCP 响应、canary 在输出 |

注：T002 回归运行时 S0 脚本按自身行为重写了 `evidence/s0/minimal-loop-*.log` 并新建了两个 `evidence/s0/s0-runs/` 目录；为保持 S0 冻结证据不动，事后已将其恢复/删除（`git checkout --` 两份 log，删除新建目录），回归结论以 `evidence/tests/t004/regression-s0-*.log` 为准。`evidence/s0/captures/` 未被触碰。

## 通过标准逐项核对

- pass-through goldens 原始内容完全一致：echo golden（单元集成）与真实 fixture server golden（单元集成 + 端到端脚本内）均为逐字节相同、SHA-256 相同。
- request id 能关联 MCP 请求/响应与 Provider 请求：4/4 组合 `correlation.mcpRequestId` = Provider `requestId`（均为 3），Provider 请求含 tool 结果。
- Provider 原始 body 原样保存、可复算 hash：4/4 组合 `checkEnvelopeHashes` 从保存文件复算一致；envelope hash 对原始字节计算，不做规范化。
- stderr/stdout 分离：4/4 组合客户端 stdout 无 `stdio-proxy:` 诊断；代理集成测试另证 stdout 不含任何诊断、stderr 不含 MCP 帧。
- 未知帧/无效 JSON-RPC 有捕获错误记录、可复现：集成测试覆盖 INVALID_JSON、NOT_JSONRPC（数组帧、无 jsonrpc 字段帧）、INVALID_UTF8、PARTIAL_FRAME 五类异常帧（双向共 10 条 `capture-errors.jsonl` 记录），帧仍原样转发，trace 的 `rawSha256` 可从原始字节复算。

## 诚实说明

- 超大帧规则：有换行终结但超过 16 MiB 的帧仍完整转发，仅标记 `oversize` 并记捕获错误；无换行且超限时，缓冲满即作为一个不完整超大帧发出、后续字节另起帧——字节无丢失，但逻辑帧被切分，错误记录可审计该切分。
- 规范化白名单（S0 oracle-report §8.6 的残留风险）未变：T004 的 canonical hash 排除 runId/端口/时间戳/路径，但不做 provider body 内容规范化；客户端注入新易变字段仍会改变 canonical hash，这是设计（暴露问题而非掩盖）。
- `verify:pass-through` 只跑 4 组合（DC-001/DC-019 × 双客户端），不是 64 组合全矩阵；全矩阵仍是 T012 的工作。
- 未测：真实网络隔离下的代理行为（T004 不接外网，本地 loopback 而已）；Windows/macOS。
