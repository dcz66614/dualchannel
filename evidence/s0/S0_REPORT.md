# P018 双通道镜 DualChannel — S0 报告（定稿）

状态：**S0 = PASS**。本报告由 S0 施工协调员亲自重跑全部验收命令后定稿；施工方自述数字均已用协调员自己的运行复核。
日期：2026-11-07–08。Base commit：`72f04ca`（T001 + T002 + T003 + T003-FIX）。
工作目录：`~/workspace/p018-dualchannel/`。
真人参与者：0。用户价值：USER_VALUE_NOT_MEASURED。

## S0 九项硬门（IMPLEMENTATION_PLAN §0.4）逐项结论

| # | 硬门 | 实测结果 | 结论 |
|---|---|---|---|
| 1 | Cline CLI 与 Goose CLI 均可不登录、不使用真实 API，连接本地 Mock LLM | Cline 3.0.74、Goose 1.57.0；三次独立完整矩阵（施工员两遍 + 协调员一遍）共 192 组合中 Mock 收到 Provider 请求全部为 `dualchannel-deterministic-v1`、全部发往 127.0.0.1；T002 回归与 `probe:clients` 均 PASS | 通过 |
| 2 | 两客户端均能经本地代理调用合成 MCP 工具 | 64/64 组合代理捕获到 `tools/call get_fixture` 请求与响应（MCP over stdio，无 HTTP MCP） | 通过 |
| 3 | 能捕获代理看到的原始 MCP 工具结果 | 64/64 组合有 `mcp-response.json`（原始 JSON-RPC 行原样保存）+ SHA-256，见 `envelope.json` 的 `mcpTrace` | 通过 |
| 4 | 能捕获客户端提交给模型接口的完整 HTTP 请求体 | 64/64 组合有 `provider-request.json`（原始请求体原样保存）+ SHA-256，见 `envelope.json` 的 `providerTrace`；每组合 3 次 chat completions，取首个含 tool 消息者 | 通过 |
| 5 | 32 组 fixtures 均通过两个客户端路径，得到可关联的捕获结果；预期由客户端内部处理的错误场景按 fixture 契约判定 | 64/64 组合 LINKABLE（`npm run test:s0:matrix` 退出码 0，三次独立运行均为 64/64）；**冻结的 32 组中没有 `EXPECTED_CLIENT_HANDLED` 的 fixture**——试点证明两客户端都会把 JSON-RPC 协议错误转发给模型，DC-029/030/032 的 disposition 已据实更正为 `MODEL_VISIBLE`（见下“诚实说明”第 1 条）；`EXPECTED_CLIENT_HANDLED` 分类本身由 Oracle golden tests 覆盖 | 通过（附说明） |
| 6 | Oracle 正确区分保留、丢失、重复、改写、矛盾和预期错误处理 | Golden tests 45/45（37 原始 + T003-FIX 规范化 8）；mutation 四类各 2/2、检出率 100%；64 组合 166/166 预测一致；误报 0%（见 Oracle 报告） | 通过 |
| 7 | 固定捕获集重复分析 100 次，SHA-256 100/100 一致 | `npm run hash:replay -- --runs 100`：100/100 一致，`77b309d7dd9288e18b35e9fd8ddda64a42e2fc7adfee06a093d8d3267466ee4b`；且三次独立矩阵运行的 `CANONICAL_SHA256` 完全相同（H1 == H2 == H3，见诚实说明第 8 条） | 通过 |
| 8 | 真实模型、真实 MCP、账号、key、成功外网请求均为 0 | `npm run verify:offline`：外网 URL 0、非 loopback Mock 远程 0、真实 key 特征 0、Authorization 泄漏 0；99 个 json-schema.org 方言标识符被排除并注明原因（Goose tool 定义中的命名空间字符串，非真实请求） | 通过 |
| 9 | 真人参与者为 0 | 全程合成数据与自动化运行；无招募、访谈、试用、评审、标注 | 通过 |

## 协调员亲自重跑的验收（定稿依据）

协调员在 T001、T002、T003、T003-FIX 每个任务后都亲自重跑了全部验收命令，数字以协调员重跑结果为准：

| 命令 | 协调员重跑结果 |
|---|---|
| `node --version` / `npm --version` / `python3 --version` / `git --version` | v24.22.1 / 10.9.4 / Python 3.12.3 / 2.43.0 |
| `cline --version` / `goose --version`（绝对路径，见注） | 3.0.74 / 1.57.0 |
| `npm run probe:clients` | PASS（Cline 3 次 chat completions + MCP tools/call 1 次；Goose 3 次 + 1 次 GET /v1/models；均含 canary） |
| `npm ci` | 退出码 0 |
| `npm run build` | 退出码 0 |
| `npm run test:s0:cline` / `npm run test:s0:goose` | 均 PASS（T003 后与 T003-FIX 后各重跑一次） |
| `npm run verify:loopback` | PASS（四项计数器全 0） |
| `npm run fixtures:validate` | 32/32，退出码 0 |
| `npm run test:s0:matrix` | 64/64 LINKABLE，退出码 0（协调员独立完整运行，约 6.5 分钟） |
| `python3 oracle/python/oracle.py --verify fixtures/ evidence/s0/captures/` | 64 捕获、166 facts、166/166 一致，`CANONICAL_SHA256=77b309d7…ee4b`，退出码 0 |
| `npm run hash:replay -- --runs 100` | 100/100 一致（`77b309d7…ee4b` x100），退出码 0 |
| `npm run verify:offline` | PASS，退出码 0 |
| `python3 oracle/python/oracle_tests.py` | 45/45，退出码 0 |
| `python3 scripts/s0/check-mutations.py` | 四类各 2/2，退出码 0 |

注：cline（`~/.npm-global/bin/cline`）与 goose（`~/.local/bin/goose`）不在默认 PATH 上，裸命令为 command not found；探针与运行器脚本用绝对路径解析，属实测记录的环境差异，不影响验收。

另有协调员抽查（非施工方自述）：Oracle 仅 import Python 标准库；Goose DC-019 的 tool 消息确为仅 28 字符的 content 文本、structuredContent 值真实缺失；DC-025 两客户端均为 CONFLICTED；DC-029/030/032 两客户端的 Provider 请求体均含错误文本；64 组 `analysis.json` 的原始 `providerBodySha256` 与各自 `envelope.json` 的 `rawBodySha256` 逐一相等（0 处不符）；Cline 32 组 provider body 两次运行逐字节相同。

## 关键观测数字（不是通过标准，是实测行为）

- 字段保留率（必需事实 81 个/客户端）：**Cline 80/81 = 98.8%**；**Goose 25/81 = 30.9%**。
- 166 个事实分类：PRESERVED 108、MISSING 56、DUPLICATED 0、REWRITTEN 0、CONFLICTED 2、EXPECTED_CLIENT_HANDLED 0、CAPTURE_INCOMPLETE 0。
- Cline 唯一未保留的必需事实：DC-025 value-025（来源本身冲突，Oracle 在来源层判 CONFLICTED）。
- Goose 的 56 个 MISSING 全部是 structuredContent / 图片 / 结构化错误载荷中的事实：Goose 的 tool 消息只含 content 文本，图片被替换为无 MIME 的占位文本（`This tool result included an image that was omitted as the model does not support vision.`）。
- 两客户端都会把 JSON-RPC 协议错误转发给模型（Cline：`{"error": "MCP error <code>: ..."}`；Goose：`The tool call returned the following error:\n-32603: <code>: MCP error <code>: ...`）。DC-031 的 outputSchema 不符值（`count: "two"`）被原样转发，无客户端做 schema 校验。
- 保留率低是观测指标，不算失败：产品任务是准确观察并分类客户端行为。

## 诚实说明与未决事项

1. **DC-029/030/032 的 disposition 更正。** 立项时三组按“预期客户端内部处理”起草为 `EXPECTED_CLIENT_HANDLED`；错误路径试点（7 组 × 双客户端）证明两客户端实际都会把 JSON-RPC 协议错误作为 tool 消息转发给模型，因此三组在冻结前已更正为 `MODEL_VISIBLE`、预期分类 PRESERVED，并在 `scripts/s0/build-fixtures.py` 与 Oracle 报告中记录了试点原文。后果：冻结的 32 组中**没有** `EXPECTED_CLIENT_HANDLED` 的 fixture；该分类的覆盖只来自 Oracle golden tests（1 个手写用例）与 Oracle 的 disposition 规则，未在真实客户端运行中出现。如终审认为 S0 必须有一组真实的 `EXPECTED_CLIENT_HANDLED` 捕获，需另开任务设计能触发客户端内部处理的错误场景（当前两客户端对三类协议错误均选择转发，未观测到内部处理路径）。
2. **DC-032 是模拟超时，不是墙钟超时。** 服务端有界延迟 3000ms 后返回 JSON-RPC 错误 -32000；没有强制客户端墙钟超时，因此矩阵不可能在此组挂死。报告中已按此如实表述。
3. **Mock 与 MCP server 的最小改动。** `src/mock-llm/server.ts`：`fixture_id` 取自用户提示（DC-T001 响应逐字节不变）、状态 B 触发条件放宽为任意 tool 角色消息、增加 3 次 tool_call 发出上限的循环护栏；`src/mcp-fixture/server.ts`：按 `fixture_id` 分发 32 组固定结果与错误模拟（仅加法）。`src/proxy/` 未动。T002 回归双双 PASS。
4. **矩阵运行器缺陷与修复。** 捕获目录按组合固定命名而 Mock 日志与代理 trace 是追加写，重跑会把旧运行的行计入新运行（首次完整矩阵中试点 7 组出现 6 次 chat completions 而非 3 次）。修复：每组合运行前清空捕获目录；修复后完整重跑 64/64，全部为单次干净运行。
5. **Oracle 修复记录。** 开发中 golden tests 与 mutation 检查真实抓出 5 个 Oracle/builder 缺陷并已修复（协议错误码回显误判重复、同值兄弟字段误判重复、JSON 文本数字镜像误判冲突、文本数字藏在长 token 内误判重复、whole-block 删/换区分），详见 `evidence/s0/oracle-report.md` §2–§3。修复后 golden 45/45、mutation 8/8、166/166 预测一致。
6. **家目录。** 各次运行的隔离清理均报告 0 个新增文件被删；`~/.cline/cli-node-extra-ca-certs.pem` 是 T001 前已存在的 Cline 自生成文件（非用户配置，运行会刷新其 mtime，未改动其内容归属）；`~/.local/state/goose/logs/` 是 2026-11-07 21:54 的空目录树（T003 开始前已存在，无文件）。
7. **未做的事。** 未碰 T004–T014；未碰 Drive、GitHub；未向 Sam 发消息；未改客户端源码；未接外网（安装期除外——T003 未安装任何新依赖；JPEG 生成用了本机已装的 Pillow 10.2.0，仅作 1×1 占位字节生成工具，字节已冻结进 fixture 文件）。
8. **T003-FIX：跨次运行 canonical hash 修复（2026-11-07 23:43–2026-11-08 00:00 GMT，协调员已核查通过）。** 修复前 S0 硬门 #7 字面通过（固定捕获集 100/100），但两次独立矩阵运行的 canonical hash 不同（施工员 `f93942b3…ec09` vs 协调员重跑 `b7e596a0…cc8b`），根因是 Goose 向 user 消息注入墙钟 `<current-time>` 时间戳（32 组 Goose 的 `providerBodySha256` 不同、其余 0 处不同）。修复：`oracle/python/oracle.py` 新增 provider-body 规范化（规则 N1–N6，原文见 `evidence/s0/oracle-report.md` §8.2）——`analysis.json` 保留原始 `providerBodySha256` 不变，新增 `providerBodyCanonicalSha256`（规范化后 body 的哈希），`--verify` 输出的 `CANONICAL_SHA256` 改用规范化输入；canonical 输入仍含规范化 provider body hash + MCP response hash + facts，未降级为只覆盖 facts。审计中另发现 Cline `<env>` 块的 `Date: 11/7/2026` 也是墙钟日期（日内稳定、跨日必变），一并规范化（N3），否则明天复跑即破。验证：完整矩阵跑两遍，H1 = H2 = `77b309d7dd9288e18b35e9fd8ddda64a42e2fc7adfee06a093d8d3267466ee4b`（第 1 遍 Goose 时间戳 23:46，第 2 遍 23:53；协调员旧捕获集重算与 /tmp 次日模拟亦为同一哈希）；**协调员随后用修复后代码独立跑第三遍完整矩阵，`oracle --verify` 得出同一哈希 H3 = H1 = H2**；三遍 facts 与修复前逐数一致（166/166，PRESERVED 108 / MISSING 56 / CONFLICTED 2，Cline 80/81、Goose 25/81）；`hash:replay` 100/100、golden 45/45（新增规范化用例 8）、mutation 四类各 2/2、T002 回归双双 PASS。改动文件：`oracle/python/oracle.py`（+124/−4 行）、`oracle/python/oracle_tests.py`（新增 §22，8 用例）、`scripts/s0/hash-replay.mjs`（注释）；未动 `src/proxy/`、`src/mock-llm/` 语义、fixtures 期望值、原始证据文件、Oracle 分类逻辑与 golden 期望值。残留风险：N5 只规范化 `<turn-budget>` 取值（标签出现/消失属结构变化，不掩盖）；规范化是白名单规则，未来客户端版本若注入新易变字段，hash 会变化并暴露问题，须审计追加编号规则（详见 oracle-report §8.6）。

## 证据文件索引

- Fixtures：`fixtures/DC-001.json`–`DC-032.json`（作者脚本 `scripts/s0/build-fixtures.py`）；`npm run fixtures:validate` 32/32。
- Mutation suite：`fixtures/mutations/MUT-DROP-001`、`MUT-DROP-002`、`MUT-DUP-001`、`MUT-DUP-002`、`MUT-REWRITE-001`、`MUT-REWRITE-002`、`MUT-CONFLICT-001`、`MUT-CONFLICT-002`（各含 `envelope.json` / `provider-request.json` / `mcp-response.json` / `mutation.json`）。
- Oracle：`oracle/python/oracle.py`、`oracle/python/oracle_tests.py`。
- 矩阵捕获：`evidence/s0/captures/<client>-<fixtureId>/`（64 组，每组 `envelope.json` / `mcp-request.json` / `mcp-response.json` / `provider-request.json` / `mock-requests-<client>.jsonl` / `proxy/mcp-trace.jsonl` / `analysis.json` / `summary.json`）；汇总 `evidence/s0/matrix-summary.json`。
- 报告：`evidence/s0/oracle-report.md`、`evidence/s0/S0_REPORT.md`（本文件）。
- T001 证据：`evidence/environment/environment.md`、`evidence/environment/versions-frozen.md`、`evidence/s0/client-capability-matrix.md`、`evidence/s0/probe-runs/`。
- T002 回归证据（协调员最新重跑）：`evidence/s0/s0-runs/2026-11-08_00-09-04-988-cline/`、`evidence/s0/s0-runs/2026-11-08_00-09-13-963-goose/`、`evidence/s0/minimal-loop-cline.log`、`evidence/s0/minimal-loop-goose.log`。

## 版本冻结（与 T001/T002 一致）

Node v24.22.1、npm 10.9.4、Python 3.12.3（`python3`）、Cline CLI 3.0.74、Goose CLI 1.57.0、@modelcontextprotocol/sdk 1.32.2、TypeScript 5.9.3。

## 结论

**S0 = PASS。** 最小闭环已形成：合成 MCP 响应 → 本地 JSON-RPC 代理 → Cline / Goose → 本地 Mock LLM → 捕获 Provider 请求 → 独立 Oracle 对照 → 本报告。九项硬门全部通过（协调员亲自重跑核验）。T004–T014 解锁。
