# P018 T003 — Oracle 报告（独立 Reference Oracle）

日期：2026-11-07（UTC/GMT）。Oracle：`oracle/python/oracle.py`（Python 3.12.3 标准库）。
Fixtures：`fixtures/DC-001.json`–`DC-032.json`（32 组，83 个 facts）。
捕获：`evidence/s0/captures/<client>-<fixtureId>/`（64 组合，每组合 `envelope.json` + `mcp-response.json` + `provider-request.json` + `analysis.json`）。
真人参与者：0。真实模型 / 真实 MCP 服务 / 外网成功请求：0。

## 1. Oracle 独立性说明

- Oracle 只用 Python 3.12+ 标准库（`json` / `hashlib` / `re` / `base64`），不导入任何 TypeScript 生产代码，不调用任何生产 HTTP API。
- T003 阶段不存在生产分类器：Oracle 与 fixtures 各自独立编写——fixtures 的 `expectedValue` / 预期分类是 T003 作者手写字面值（`scripts/s0/build-fixtures.py` 内含全部字面值）；Oracle 的 `oracle_tests.py` golden tests 期望值另行手写；两者互不生成对方的期望值。
- Oracle 自己读取 fixture truth 与捕获文件，独立实现 JSONPath 子集提取、类型敏感比较、文本扁平化提取、图片哈希比较与七类分类；不共享生产 `canonicalize` / `path-extractor` / `fact-matcher` / `classify`（T003 阶段这些生产模块尚不存在）。
- Mock LLM 与 MCP fixture server 的改动（见 §5）不影响 Oracle 独立性：Oracle 只读捕获文件，不读它们的代码。

## 2. Oracle 自身 golden tests

命令：`python3 oracle/python/oracle_tests.py` —— **45/45 通过，退出码 0**（37 个原始用例 + T003-FIX 新增 8 个规范化用例，见本节末）。

覆盖（每类至少 1 个手写期望用例）：

| 类 | 用例数 | 结果 |
|---|---|---|
| PRESERVED（JSON 形式 / 文本形式 / 镜像允许次数 / 数字 42 / 字符串 "42" / 显式 null / 可选缺失一致 / 图片数据 / 图片 MIME 占位 / JSON 文本数字镜像 / 文本独立数字） | 13 | 全过 |
| MISSING（JSON 形式 / 文本形式 / null 被丢 / 数字藏在长 token 内 / whole-block 被删） | 5 | 全过 |
| DUPLICATED（JSON 形式 / 文本形式 / 同值兄弟字段不算重复 / 另加副本算重复） | 4 | 全过 |
| REWRITTEN（JSON 数字 2→3 / 数字变字符串 / 文本槽位被填 / whole-block 被换） | 4 | 全过 |
| CONFLICTED（来源冲突 / Provider 冲突） | 3 | 全过 |
| EXPECTED_CLIENT_HANDLED（无后续模型请求 + disposition 预期内部处理） | 1 | 全过 |
| CAPTURE_INCOMPLETE（无后续模型请求 + disposition 预期进模型） | 1 | 全过 |
| 协议错误渲染（Cline `{"error": ...}` / Goose 错误文本） | 2 | 全过 |
| 图片数据被换（同 MIME 不同数据） | 1 | 全过 |
| 可选事实被发明（REWRITTEN） | 1 | 全过 |
| 同值兄弟字段（width:1 / height:1） | 2 | 全过 |

Golden tests 在开发过程中真实抓出 3 个 Oracle 缺陷，均已修复并补用例（见 §6）：

1. 协议错误码在 Goose 渲染中出现两次（`-32603: -32602: MCP error -32602:`）被误判 DUPLICATED → 协议错误事实改为按 tool message 计数（单条渲染内的回显不算重复）。
2. 同值兄弟字段（`width:1` 与 `height:1`）被误判 DUPLICATED → 计数只统计可归属于本 fact 的出现（声明路径上的，或来源在该路径不含同值的）。
3. JSON 文本镜像中的数字（`{"total": 55.25}`）被误判来源冲突；文本中数字藏在长 token 内（`2` 在 `DCF-026-A` 中）被误判 DUPLICATED → 字符串叶解析为 JSON 容器时才视为携带其内层值（裸标量字符串 `"42"` 仍不等于数字 42）；文本形式下非字符串值改为独立 token 计数。

T003-FIX 新增 8 个规范化 golden 用例（`oracle_tests.py` §22，全部通过；规范化规则原文见 §8）：

| 用例 | 断言 | 结果 |
|---|---|---|
| norm/goose-current-time-across-runs | Goose `<current-time>` 23:25 与 23:38 的 body，canonical hash 相等 | 通过 |
| norm/goose-working-directory | 工作目录路径不同的 body，canonical hash 相等 | 通过 |
| norm/goose-turn-budget-value | `<turn-budget>` 取值 7 与 3 的 body，canonical hash 相等 | 通过 |
| norm/cline-env-date-next-day | Cline `<env>` 日期 11/7/2026 与 11/8/2026 的 body，canonical hash 相等 | 通过 |
| norm/cline-env-working-directory | Cline `<env>` 工作目录不同的 body，canonical hash 相等 | 通过 |
| sensitivity/fact-value-change-differs | tool 消息事实值被改写，canonical hash 必须不同 | 通过 |
| sensitivity/date-outside-env-differs | `<env>` 块之外的 `Date: …` 字符串被改写，canonical hash 必须不同（事实内容不被规范化掩盖） | 通过 |
| norm/does-not-mutate-input | 规范化不修改输入 body（深拷贝语义） | 通过 |

## 3. Mutation suite 检出

命令：`python3 scripts/s0/build-mutations.py` + `python3 scripts/s0/check-mutations.py` —— **8/8 检出，父级 clean 对照 8/8 一致，退出码 0**。

| 变异 | 父级 | 操作 | 预期分类 | Oracle 检出 |
|---|---|---|---|---|
| MUT-DROP-001 | cline-DC-019 value-019-a | DROP_FIELD | MISSING | MISSING ✓ |
| MUT-DROP-002 | goose-DC-002 line-002-second | DROP_FIELD | MISSING | MISSING ✓ |
| MUT-DUP-001 | cline-DC-019 id-019-a | DUPLICATE_FACT | DUPLICATED | DUPLICATED ✓ |
| MUT-DUP-002 | goose-DC-002 line-002-second | DUPLICATE_FACT | DUPLICATED | DUPLICATED ✓ |
| MUT-REWRITE-001 | cline-DC-010 count-int-010 | REWRITE_VALUE (42→43) | REWRITTEN | REWRITTEN ✓ |
| MUT-REWRITE-002 | goose-DC-002 line-002-second | REWRITE_VALUE | REWRITTEN | REWRITTEN ✓ |
| MUT-CONFLICT-001 | cline-DC-005 marker-005 | CONFLICT_VALUE | CONFLICTED | CONFLICTED ✓ |
| MUT-CONFLICT-002 | cline-DC-021 order-021 | CONFLICT_VALUE | CONFLICTED | CONFLICTED ✓ |

四类检出率：DROP_FIELD 2/2 = 100%，DUPLICATE_FACT 2/2 = 100%，REWRITE_VALUE 2/2 = 100%，CONFLICT_VALUE 2/2 = 100%。
变异记录在 `fixtures/mutations/<MUT-ID>/mutation.json`（mutation id、父 fixture、操作、受影响 factId、预期分类、mutation hash）；变异不计入 32 组原始 fixtures。
Mutation 开发中也抓出 2 个 builder 缺陷（已修复）：冲突替换值不得包含原值子串（`STABLE-OTHER` 仍含 `STABLE`，会被子串规则视为携带原值）；whole-block 被删与被换在文本形式下须用块序列比对区分（Goose 以空格连接块）。

## 4. 64 组合分类汇总

命令：`python3 oracle/python/oracle.py --verify fixtures/ evidence/s0/captures/` —— **退出码 0；64 捕获、166 个 facts，预测一致 166/166**。
规范化分析哈希：`CANONICAL_SHA256=77b309d7dd9288e18b35e9fd8ddda64a42e2fc7adfee06a093d8d3267466ee4b`（T003-FIX 后；修复前为 `f93942b3…ec09`，见 §8：修复前哈希以原始 body 哈希为输入，两次独立矩阵运行分别为 `f93942b3…ec09` 与 `b7e596a0…cc8b`，跨次不一致）。

| 分类 | Cline（83 facts） | Goose（83 facts） | 合计（166） |
|---|---:|---:|---:|
| PRESERVED | 82 | 26 | 108 |
| MISSING | 0 | 56 | 56 |
| DUPLICATED | 0 | 0 | 0 |
| REWRITTEN | 0 | 0 | 0 |
| CONFLICTED | 1 | 1 | 2 |
| EXPECTED_CLIENT_HANDLED | 0 | 0 | 0 |
| CAPTURE_INCOMPLETE | 0 | 0 | 0 |

按类别（每客户端）：

| 类别 | Cline | Goose |
|---|---|---|
| text（12 facts） | 12 PRESERVED | 10 PRESERVED / 2 MISSING |
| nested-json（18 facts） | 18 PRESERVED | 2 PRESERVED / 16 MISSING |
| image（18 facts） | 18 PRESERVED | 2 PRESERVED / 16 MISSING |
| structured（24 facts） | 23 PRESERVED / 1 CONFLICTED | 5 PRESERVED / 18 MISSING / 1 CONFLICTED |
| error（11 facts） | 11 PRESERVED | 7 PRESERVED / 4 MISSING |

非 PRESERVED 的事实（共 59 个，全部有 witness）：

- Cline 仅 1 个：DC-025 value-025 CONFLICTED（来源冲突，见 §5）。
- Goose 58 个：56 个 MISSING + 1 个 CONFLICTED（DC-025）+ 1 个非必需 MISSING（DC-004 audience-004）。56 个 MISSING 全部是 structuredContent / 图片 / 结构化错误载荷中的事实——Goose 的 tool 消息只含 content 文本（见 §5），其余一概未进模型请求。

## 5. 字段保留率（按客户端分别报告；保留率低是观测指标，不算失败）

必需事实总数：每客户端 81 个（83 facts − 2 个非必需：DC-004 audience-004、DC-023 absent-023）。

| 客户端 | 保留必需事实 | 保留率 |
|---|---:|---:|
| Cline CLI 3.0.74 | 80 / 81 | 98.8% |
| Goose CLI 1.57.0 | 25 / 81 | 30.9% |

- Cline 唯一未保留的必需事实是 DC-025 value-025：来源本身冲突（content 文本 `SYNTHETIC-VALUE-025-TEXT` 与 structuredContent `SYNTHETIC-VALUE-025-STRUCTURED`），Oracle 在来源层即判 CONFLICTED；其余 80 个必需事实（含全部图片数据哈希、数字/数字字符串类型、显式 null、协议错误码）全部 PRESERVED。
- Goose 保留的 26 个事实（25 个必需 + 1 个非必需）全部来自 content 文本或协议错误渲染：文本类 10 个（DC-001 ×1、DC-002 ×3、DC-003 ×2、DC-004 marker、DC-005 marker、DC-006 ×2）；嵌套 JSON 类 2 个（DC-009 的 JSON 文本镜像 value/id）；图片类 2 个（DC-015 caption、DC-017 witness 文本）；结构化类 5 个（DC-021 order/total、DC-026 value/id、DC-023 absent-023 一致缺失）；错误类 7 个（DC-027 ×1、DC-029/030/032 各 ×2）。
- **误报率：0%。** 166 个事实中 Oracle 与手写预测一致 166/166；clean fixtures 上无任何误判（§2 golden tests 45/45 与 §3 mutation 父级对照 8/8 是独立的误报度量；64 组合中的 56 个 MISSING 均有逐条 witness，且全部符合 Goose 只转 content 文本这一实测行为，无一例是 Oracle 计数错误——§2 修复的 3 类计数缺陷已在重跑前消除）。

## 6. 实测客户端行为（Oracle 之外的观测事实，供 T007/T009 参考）

1. **Cline 把 MCP 原始结果以 JSON 序列化形式放入 tool 消息**（含 `content` + `structuredContent` + `isError`），图片 base64 原样保留；Goose **把 tool 消息扁平化为纯文本**，只含 content 文本块，structuredContent、annotations、图片数据一概不出现。
2. **Goose 的图片占位文本**：`This tool result included an image that was omitted as the model does not support vision.`——无 MIME、无数据，Oracle 按“无 MIME 占位”判 MISSING。
3. **两客户端都会把 JSON-RPC 协议错误转发给模型**（不是内部处理）：Cline 渲染为 `{"error": "MCP error -32602: ..."}`；Goose 渲染为 `The tool call returned the following error:\n-32603: -32602: MCP error -32602: ...({"fixture_id": "DC-029"})`。因此 DC-029（Invalid Params -32602）、DC-030（Method-not-found -32601）、DC-032（模拟超时 -32000，服务端有界延迟 3000ms 后返回错误，无墙钟超时）三组的 `expectedDisposition` 在试点后由 `EXPECTED_CLIENT_HANDLED` 更正为 `MODEL_VISIBLE`（见 `scripts/s0/build-fixtures.py` 注释与本报告 §7 试点记录）；三组在两客户端上事实全部 PRESERVED。冻结的 32 组中因此**没有** `EXPECTED_CLIENT_HANDLED` 的 fixture；该分类仍由 golden tests（§2）与 Oracle 的 disposition 规则覆盖。
4. **DC-031 outputSchema 不符**：服务器返回 `count: "two"`（字符串，schema 声明为 integer），两客户端均原样转发——Cline PRESERVED，Goose 因 structuredContent 被丢而 MISSING；无客户端做 schema 校验。
5. **DC-025 来源冲突**：content 与 structuredContent 对同一事实给出两个不同值；Oracle 在来源层判 CONFLICTED（两客户端一致），不替用户决定哪个值正确。
6. **DC-023 可选缺失一致**：`absent_key` 在来源与两客户端请求中均缺失，Oracle 判 PRESERVED（一致缺失）；显式 `null` 在 Cline 上作为值保留（PRESERVED），在 Goose 上丢失（MISSING）。

## 7. 方法与可复现性

- 矩阵运行器：`scripts/s0/run-matrix.mjs`（复用 T002 的 `run-cline` / `run-goose` 模式：隔离配置、本地 Mock、stdio 代理、run_result 判定、家目录快照清理）。64/64 组合 LINKABLE（MCP tools/call 请求与响应均捕获 + ≥1 次 Provider chat completion），每组合 3 次 chat completions，退出码全部为 0，无超时。
- 试运行发现并修复的运行器缺陷：捕获目录按组合固定命名，Mock 日志与代理 trace 是追加写——重跑会把旧运行的行计入新运行。修复：每组合运行前清空捕获目录。试点 7 组因此重跑，最终 64 组全部为单次干净运行（每组合恰好 3 次 chat completions）。
- Mock LLM 改动（`src/mock-llm/server.ts`，语义保持三态固定脚本）：tool_call 的 `fixture_id` 取自用户提示（默认 DC-T001，T002 的 DC-T001 响应逐字节不变）；状态 B 触发条件由“含 T001 canary 的 tool 消息”放宽为“任意 tool 角色消息”（32 组 fixture 的值各不相同）；增加 3 次 tool_call 发出上限的循环护栏（无 tool 结果时返回固定结束文本，防止客户端无限重试挂死矩阵；DC-T001 流程永不触发）。
- MCP fixture server 改动（`src/mcp-fixture/server.ts`，仅加法扩展）：按 `fixture_id` 从 `fixtures/DC-*.json` 读取 `mcpResponse` 原样返回；含 `error` 的返回声明的 JSON-RPC 协议错误（DC-032 先有界延迟 3000ms）；DC-T001 与未知 fixture_id 保持 T002 行为。代理 `src/proxy/` 未动。
- Hash 重放：`npm run hash:replay -- --runs 100` —— **100/100 一致**，`77b309d7dd9288e18b35e9fd8ddda64a42e2fc7adfee06a093d8d3267466ee4b`（T003-FIX 后；修复前 100/100 一致的哈希是 `f93942b3…ec09`，只在固定捕获集内稳定，跨次矩阵运行不一致，见 §8）。
- 离线：`npm run verify:offline` —— 外网 URL 0、非 loopback Mock 远程 0、真实 key 特征 0、Authorization 泄漏 0；99 个 `https://json-schema.org/draft/2020-12/schema` 字符串被排除并注明原因：它们是 Goose 发往本地 Mock 的 tool 定义中的 JSON Schema 方言标识符（命名空间字符串），不是真实请求，Mock 日志证明全部请求只发往 127.0.0.1（与 T002 的 verify:loopback 同一处理）。
- T002 回归：`npm run test:s0:cline` / `test:s0:goose` 在改动后重跑，**双双 PASS**（Cline 3 次 chat completions、run_result completed；Goose 退出码 0）。T003-FIX 后重跑证据：`evidence/s0/s0-runs/2026-11-07_23-59-52-123-cline/`、`evidence/s0/s0-runs/2026-11-08_00-00-07-001-goose/`。
- 全部验收命令与退出码见 `evidence/s0/S0_REPORT.md` 草稿。

## 8. T003-FIX：跨次运行 canonical hash 修复（2026-11-07 23:43–2026-11-08 00:00 GMT）

### 8.1 问题

- 同一固定捕获集重复分析 100 次，SHA-256 100/100 一致（S0 硬门 #7 字面通过，两次独立运行各自 100/100）。
- 但两次独立矩阵运行的 canonical hash 不同：施工员运行 `f93942b3…ec09`，协调员重跑 `b7e596a0…cc8b`。
- 差异根源：Goose 会在发往 Mock 的 user 消息里注入 `<turn-context><current-time>2026-11-07 23:25:00 +00:00</current-time>…` 墙钟时间戳（两次运行分别为 23:25 与 23:38）。Cline 不注入时间戳，其 32 组 provider body 两次运行逐字节相同。
- 量化：64 组 analysis.json 中恰好 32 组（全部 Goose）不同，且只差 `providerBodySha256` 一个键；`facts` 与 `summary` 在 64 组中 0 处不同——规范化分析本身跨运行完全稳定。
- 规格冲突：IMPLEMENTATION_PLAN §8.2 与 PROJECT_BOOK §9.3 要求 hash 输入排除时间戳；同时 §8.2 要求 hash 基于原始 Provider body hash。两者在“客户端把时间戳注入请求体”时冲突。解法：原始证据保持原样，canonical hash 输入用规范化后的 body。

### 8.2 规范化规则原文（`oracle/python/oracle.py`，`normalize_provider_body`，规则 N1–N6）

审计范围：协调员重跑的全部 64 组 `provider-request.json`（逐文件扫描时间戳、UUID、端口、`/tmp` 路径、绝对路径、`<turn-budget>` 标签）+ 全部 64 组 `mcp-response.json`（时间戳扫描）+ `fixtures/*.json`（确认事实值不含以下模式）。每条规则都列出模式与理由，不用含糊的“去掉时间戳”：

- **N1 — Goose `<current-time>…</current-time>`**：模式 `<current-time>.*?</current-time>`（DOTALL，非贪婪），替换为 `<current-time><NORMALIZED></current-time>`。证据：同一运行内 23:35–23:41 共 7 个不同值（分钟粒度），跨运行 23:25 vs 23:38。理由：客户端注入的运行上下文，不是 fixture 内容；Goose 自身 system prompt 说明该块“is not part of the user's request”。
- **N2 — Goose `<working-directory>…</working-directory>`**：模式同上，替换为固定占位符。证据：32 组 Goose body 各 1 次，值为绝对路径 `/home/hatch/workspace/p018-dualchannel`。理由：§8.2 排除绝对路径。
- **N3 — Cline system prompt `<env>` 块内 `Date: M/D/YYYY` 行**：模式 `Date: \d{1,2}/\d{1,2}/\d{4}`，仅在 `<env>…</env>` span 内替换为 `Date: <NORMALIZED>`。证据：值为 `11/7/2026`，日内稳定（所以 Cline 两次运行逐字节相同），但跨日必变——不修则明天复跑即破。理由：墙钟日期，§8.2 排除时间戳；限定在 `<env>` 内，`<env>` 外的 `Date: …` 字符串（可能是事实内容）永不触碰（golden 用例 sensitivity/date-outside-env-differs 覆盖）。
- **N4 — Cline `<env>` 块内 `Working Directory: <path>` 行**：模式 `Working Directory: [^\n]*`，仅在 `<env>…</env>` 内替换为占位符。证据：值为同一绝对路径。理由：§8.2 排除绝对路径。
- **N5 —（防御性，64 组中 0 次出现）Goose `<turn-budget>…</turn-budget>`**：模式同 N1，替换为占位符。理由：Goose 在同一 `<turn-context>` 块的说明文字中把它列为可能出现的运行上下文，且它是剩余预算计数器，按构造就是易变的。若未来 Goose 版本开始注入，只规范化其取值；标签本身出现/消失属于结构变化，不予掩盖（见 §8.4 残留风险）。
- **N6 — 正文其余位置的字面 checkout 绝对路径**：把当前 checkout 根路径（由 `oracle.py` 所在路径推导，不写死）替换为 `<NORMALIZED-PATH>`。理由：§8.2 排除绝对路径；已验证没有任何 fixture 事实值含有该字符串（`fixtures/*.json` grep 0 命中），不可能掩盖事实。

**刻意不规范化的**：tool_call id（`call_dc_dc_NNN`，每 fixture 确定，32 个不同 id，两客户端、两次运行完全一致）；model 名；tool 定义；tool 消息内容本身（承载事实的 MCP 结果文本）；MCP response hash（64 组原始响应扫描无时间戳）。64 组 provider body 中无 UUID、无端口、无 `/tmp` 路径（已扫描）；未来客户端版本若引入新的易变字段，canonical hash 会变化，届时须审计并以编号规则追加，不得悄悄丢弃。

**实现方式**：`analysis.json` 保留 `providerBodySha256` = 原始请求体 SHA-256（证据链完整性，原始 `provider-request.json` 文件绝不改写）；新增 `providerBodyCanonicalSha256` = 规范化后 body 的 canonical JSON（`sort_keys` + 紧凑分隔符）SHA-256。`--verify` 输出的 `CANONICAL_SHA256` 改用规范化输入：canonical 项仍包含 fixture hash、MCP response hash、规范化 provider body hash 与 facts——**没有**把 hash 改成只覆盖 facts（§8.2 要求保留）。Oracle 分类逻辑、golden 期望值、fixtures 期望值、`src/proxy/`、`src/mock-llm/` 语义均未动。

### 8.3 两次矩阵运行 H1/H2 对照（修复后，施工员亲自跑出）

| 运行 | 矩阵结果 | Goose `<current-time>`（DC-001） | CANONICAL_SHA256 |
|---|---|---|---|
| 第 1 遍（2026-11-07 23:52:48 GMT 记） | 64/64 LINKABLE，约 6.7 分钟 | 23:46 | H1 = `77b309d7dd9288e18b35e9fd8ddda64a42e2fc7adfee06a093d8d3267466ee4b` |
| 第 2 遍（stamp `2026-11-07_23-52-51-587`，2026-11-07 23:59:22 GMT 记） | 64/64 LINKABLE，约 6.5 分钟 | 23:53 | H2 = `77b309d7dd9288e18b35e9fd8ddda64a42e2fc7adfee06a093d8d3267466ee4b` |

**H1 == H2，修复达标。**对照：协调员重跑的旧捕获集用修复后 Oracle 重算，哈希同样是 `77b309d7…ee4b`（其 Goose 时间戳为 23:35–23:41，与本修复两遍的 23:46、23:53 均不同）——三批独立捕获集同一 canonical 哈希。另在 `/tmp` 副本上模拟“次日运行”（全部 Goose 时间戳改为 `2026-11-09 04:12`、全部 Cline `<env>` 日期改为 `11/9/2026`、工作目录改为另一路径），`--verify` 输出仍为 `77b309d7…ee4b`，166/166 预测一致；真实证据文件未动（副本已删）。

修复前后 hash 对照：

| 阶段 | CANONICAL_SHA256 | 跨次稳定性 |
|---|---|---|
| 修复前（施工员运行） | `f93942b32df4aaa7c455816d66a45b5e4acd9377d3109ce146227992c19bec09` | ❌ 协调员重跑为 `b7e596a0…cc8b` |
| 修复后（本报告两遍 + 协调员旧捕获集重算 + /tmp 次日模拟） | `77b309d7dd9288e18b35e9fd8ddda64a42e2fc7adfee06a093d8d3267466ee4b` | ✅ 四批一致 |

### 8.4 两遍 facts 一致性（与修复前一致）

两遍均为：64 捕获、166 facts、预测一致 **166/166**；分类分布 PRESERVED 108 / MISSING 56 / DUPLICATED 0 / REWRITTEN 0 / CONFLICTED 2 / EXPECTED_CLIENT_HANDLED 0 / CAPTURE_INCOMPLETE 0；保留率 Cline **80/81**、Goose **25/81**。与修复前（§4）逐数一致。另核查：两遍的 64 组 `analysis.json` 中 `providerBodySha256`（原始哈希）仍与各自 `envelope.json` 的 `rawBodySha256` 逐一相等（0 处不符）——原始证据链未被改写。

### 8.5 验收命令（T003-FIX 后，全部由施工员亲自跑出，退出码均为 0）

| 命令 | 退出码 | 结果 |
|---|---|---|
| `npm run test:s0:matrix`（第 1 遍） | 0 | 64/64 LINKABLE |
| `python3 oracle/python/oracle.py --verify fixtures/ evidence/s0/captures/`（H1） | 0 | 166/166；H1 见 §8.3 |
| `npm run test:s0:matrix`（第 2 遍） | 0 | 64/64 LINKABLE |
| `python3 oracle/python/oracle.py --verify fixtures/ evidence/s0/captures/`（H2） | 0 | 166/166；H2 = H1 |
| `npm run fixtures:validate` | 0 | 32/32 |
| `npm run hash:replay -- --runs 100` | 0 | 100/100 一致（`77b309d7…ee4b`） |
| `npm run verify:offline` | 0 | 外网成功请求 0 |
| `python3 oracle/python/oracle_tests.py` | 0 | 45/45 |
| `python3 scripts/s0/check-mutations.py` | 0 | 四类各 2/2，100% |
| `npm run test:s0:cline` | 0 | PASS |
| `npm run test:s0:goose` | 0 | PASS |

### 8.6 残留风险（诚实说明）

1. **N5 只规范化取值，不处理标签出现/消失。** 若未来 Goose 版本在某些运行注入 `<turn-budget>`、某些运行不注入，canonical hash 会随之变化——这是结构变化，按设计应被发现而非掩盖，届时须按 N5 的方式审计处理。
2. **新易变字段不会自动消失。** 规范化是白名单规则（N1–N6），不是“删掉所有看起来像时间的东西”。未来客户端版本若注入新的时间戳/随机 id/端口，hash 会变化并暴露问题；这是有意的——静默丢弃未知字段会掩盖证据变化。
3. **Cline 的 `<env>` 日期格式。** N3 只匹配 `M/D/YYYY`（实测 `11/7/2026`）。若 Cline 改用 `YYYY-MM-DD` 等格式，N3 失效，hash 会跨日变化；届时按 §8.2 审计追加规则。
