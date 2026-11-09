# T006 报告：冻结 32 组 Golden Fixtures + Schema + Manifest

- 任务：T006（S2 冻结 32 组 Golden Fixtures 与 Schema）
- Base commit：`e012328`（T005 通过，工作树干净）
- 日期：2026-11-08
- 真人参与者：0；用户价值：USER_VALUE_NOT_MEASURED
- 状态：**T006 通过**（三条验收命令退出码均为 0，回归全部通过）

## 1. 验收结果

| 命令 | 退出码 | 关键数字 |
|---|---|---:|
| `npm run fixtures:validate` | 0 | S0 合同 32/32、Ajv schema 32/32、manifest 32/32、hash 32/32、mutation 8/8 |
| `npm run fixtures:coverage` | 0 | 32/32；文本 6、嵌套 JSON 6、图片占位 6、结构化结果 8、错误响应 6；facts 83（必需 81 + 可选 2） |
| `npm run fixtures:hash` | 0 | 32/32 两次重算一致，且与 fixture 内 `sha256` 字段、`SHA256SUMS.txt`、`manifest.json` 三方一致 |

完整 stdout/stderr 日志：`evidence/tests/t006/fixtures-validate.log`、
`evidence/tests/t006/fixtures-coverage.log`、`evidence/tests/t006/fixtures-hash.log`。

## 2. 32/32 清单（逐组核对 PROJECT_BOOK §7）

| Fixture | 类别 | §7 覆盖内容核对 | facts | 必需 | expectedDisposition | cline 摘要 | goose 摘要 |
|---|---|---|---|---:|---:|---|---|---|---|
| DC-001 | text | 单个 text content | 1 | 1 | MODEL_VISIBLE | PRESERVED | PRESERVED |
| DC-002 | text | 多个 text content blocks（3 块） | 3 | 3 | MODEL_VISIBLE | PRESERVED | PRESERVED |
| DC-003 | text | 中文、Unicode 和标点 | 2 | 2 | MODEL_VISIBLE | PRESERVED | PRESERVED |
| DC-004 | text | 空文本（`""`）与 annotations（audience/priority） | 2 | 1 | MODEL_VISIBLE | PRESERVED | MIXED |
| DC-005 | text | 文本摘要与稳定事实标记 | 2 | 2 | MODEL_VISIBLE | PRESERVED | MIXED |
| DC-006 | text | 长文本边界和尾部字段（structured tail） | 2 | 2 | MODEL_VISIBLE | PRESERVED | PRESERVED |
| DC-007 | nested-json | 两层嵌套对象 | 3 | 3 | MODEL_VISIBLE | PRESERVED | MISSING |
| DC-008 | nested-json | 多层数组与对象 | 3 | 3 | MODEL_VISIBLE | PRESERVED | MISSING |
| DC-009 | nested-json | JSON 序列化文本（content 即 JSON 文本） | 2 | 2 | MODEL_VISIBLE | PRESERVED | PRESERVED |
| DC-010 | nested-json | 数字与数字字符串类型区别（42 vs "42"、19.95 vs "19.95"） | 4 | 4 | MODEL_VISIBLE | PRESERVED | MISSING |
| DC-011 | nested-json | Unicode 键和值（合成键、emoji、café） | 3 | 3 | MODEL_VISIBLE | PRESERVED | MISSING |
| DC-012 | nested-json | 深层必需字段和空值（4 层嵌套 + null + present） | 3 | 3 | MODEL_VISIBLE | PRESERVED | MISSING |
| DC-013 | image | 单个合成 1×1 PNG | 2 | 2 | MODEL_VISIBLE | PRESERVED | MISSING |
| DC-014 | image | 两个合成图片块 | 4 | 4 | MODEL_VISIBLE | PRESERVED | MISSING |
| DC-015 | image | text + image 混合 | 3 | 3 | MODEL_VISIBLE | PRESERVED | MIXED |
| DC-016 | image | JPEG 占位与 MIME | 3 | 3 | MODEL_VISIBLE | PRESERVED | MISSING |
| DC-017 | image | 图片数据哈希保留（structuredContent 含 sha256 见证） | 3 | 3 | MODEL_VISIBLE | PRESERVED | MIXED |
| DC-018 | image | 图片块与结构化元数据（mime/width/height/label） | 3 | 3 | MODEL_VISIBLE | PRESERVED | MISSING |
| DC-019 | structured | content 摘要 + structuredContent（PROJECT_BOOK §6.1 示例形态） | 5 | 5 | MODEL_VISIBLE | PRESERVED | MISSING |
| DC-020 | structured | structuredContent 为主要数据 | 3 | 3 | MODEL_VISIBLE | PRESERVED | MISSING |
| DC-021 | structured | content JSON 镜像与 structuredContent（同值镜像） | 2 | 2 | MODEL_VISIBLE | PRESERVED | PRESERVED |
| DC-022 | structured | outputSchema 嵌套对象（tool.outputSchema 声明 report.title/score，返回值符合） | 2 | 2 | MODEL_VISIBLE | PRESERVED | MISSING |
| DC-023 | structured | optional / null / missing 区分（present 必需、explicit_null 必需、absent 可选） | 3 | 2 | MODEL_VISIBLE | PRESERVED | MIXED |
| DC-024 | structured | 嵌套 items 数组 | 4 | 4 | MODEL_VISIBLE | PRESERVED | MISSING |
| DC-025 | structured | content 与 structuredContent 来源冲突（同一事实两值） | 2 | 2 | MODEL_VISIBLE | MIXED | MIXED |
| DC-026 | structured | 重复事实和允许镜像次数（mirror_count=2，Cline 2 次 / Goose 1 次均 PRESERVED） | 3 | 3 | MODEL_VISIBLE | PRESERVED | MIXED |
| DC-027 | error | isError=true + text | 1 | 1 | MODEL_VISIBLE | PRESERVED | PRESERVED |
| DC-028 | error | isError=true + structured error payload | 2 | 2 | MODEL_VISIBLE | PRESERVED | MISSING |
| DC-029 | error | JSON-RPC Invalid Params（-32602） | 2 | 2 | MODEL_VISIBLE | PRESERVED | PRESERVED |
| DC-030 | error | 工具不存在（Method not found，-32601） | 2 | 2 | MODEL_VISIBLE | PRESERVED | PRESERVED |
| DC-031 | error | outputSchema 不符合 fixture 约束（count 声明 integer、实返 "two"） | 2 | 2 | MODEL_VISIBLE | PRESERVED | MISSING |
| DC-032 | error | 超时或取消后的预期客户端处理（模拟有界超时，见 §5） | 2 | 2 | MODEL_VISIBLE | PRESERVED | PRESERVED |

合计：32 组；facts 83 个（必需 81、可选 2：`audience-004`、`absent-023`）；
per-fact 预期分类：cline PRESERVED 82 / CONFLICTED 1（DC-025 value-025，来源冲突），
goose PRESERVED 26 / MISSING 56 / CONFLICTED 1。
fixture 级摘要 `MIXED` 仅表示该客户端 per-fact 映射含多种分类（cline 1 组、goose 7 组），
不是第八种分类；per-fact 映射只用 PROJECT_BOOK §5.6 的七类。

每组均含：原始 MCP 结果（`mcpResponse`）、`sourcePaths`、`factId`、`expectedValue`、
`expectedMultiplicity`、`allowedRepresentations`、`expectedDisposition`、
Cline/Goose 各自字段定位合同（`clientProjection.{cline,goose}.locations` +
`toolMessageForm` + `expectedClassificationByFact` + `expectedMultiplicityByFact`）、
预期分类和自身 SHA-256（`sha256` 字段，规范化 JSON 除去该字段后哈希，
与 S0 校验器同一规范化算法）。

## 3. 本任务新增交付物

| 文件 | 内容 |
|---|---|
| `fixtures/schema/fixture.schema.json` | JSON Schema draft 2020-12（`dualchannel.fixture.v1`），覆盖全部 11 个顶层字段、fact 约束、CallToolResult / 协议错误二选一、两客户端投影合同、sha256 格式 |
| `fixtures/manifest.json` | 32 组清单：每组 fixtureId、文件、类别、规范化 sha256、文件字节 fileSha256、facts 数、factIds、必需数、disposition、预期分类；另有类别计数与 facts 总数 |
| `fixtures/SHA256SUMS.txt` | 32 行规范化自哈希（`sha256sum` 风格 `<hash>  <file>`；注意：是规范化自哈希，不是文件字节哈希，文件字节哈希在 manifest 的 fileSha256） |
| `fixtures/mutations/index.json` | 变异索引（见 §4） |
| `scripts/t006/common.mjs` | 共享规范化/哈希/加载逻辑（与 S0 校验器同一算法） |
| `scripts/t006/build-manifest.mjs` | 清单/SHA256SUMS/变异索引生成器（`npm run fixtures:manifest`）；重跑字节一致（已验证） |
| `scripts/t006/validate.mjs` | 三重校验（见 §6） |
| `scripts/t006/coverage.mjs` | 覆盖矩阵打印与固定计数断言 |
| `scripts/t006/hash.mjs` | 两次重算 + 三方一致校验 |
| `package.json` | 新增/升级脚本：`fixtures:validate`（升级）、`fixtures:coverage`、`fixtures:hash`、`fixtures:manifest` |

Ajv 说明：使用仓库已锁定的 Ajv 8.20.0（`package-lock.json` 中为
`@modelcontextprotocol/sdk` 的传递依赖，已安装于 `node_modules/ajv`），
以 `ajv/dist/2020.js`（2020-12）导入；**未执行任何 npm install，未新增依赖，
未改动 `package-lock.json`**。Schema 负向验证（临时构造，不入库）5/5 拦截：
缺 `expectedValue`、错误类别、错误 per-fact 分类、非法 sha256、image 块缺 data
均被拒绝；正常 fixture 通过。

## 4. Mutation suite 索引（不计入 32 组）

`fixtures/mutations/index.json`，共 8 个变异，四类各 2 个：

| Mutation | Parent | Client | 操作 | 受影响 factId | 预期分类 | mutationHash（前 12 位） |
|---|---|---|---|---|---|---|
| MUT-DROP-001 | DC-019 | cline | DROP_FIELD | value-019-a | MISSING | 0c0554e513cb… |
| MUT-DROP-002 | DC-002 | goose | DROP_FIELD | line-002-second | MISSING | d099b6a33aa8… |
| MUT-DUP-001 | DC-019 | cline | DUPLICATE_FACT | id-019-a | DUPLICATED | 34ba21c78e7b… |
| MUT-DUP-002 | DC-002 | goose | DUPLICATE_FACT | line-002-second | DUPLICATED | 1425e49da906… |
| MUT-REWRITE-001 | DC-010 | cline | REWRITE_VALUE | count-int-010 | REWRITTEN | 781fdec89954… |
| MUT-REWRITE-002 | DC-002 | goose | REWRITE_VALUE | line-002-second | REWRITTEN | bb52b6e7fbee… |
| MUT-CONFLICT-001 | DC-005 | cline | CONFLICT_VALUE | marker-005 | CONFLICTED | 34e89632d1e7… |
| MUT-CONFLICT-002 | DC-021 | cline | CONFLICT_VALUE | order-021 | CONFLICTED | f5892e68d99b… |

索引每条另含 `replacementValue`、`parentClient`、`providerRequestFileSha256`、
`mutationFile`。`mutationHash` 定义沿用 S0（`scripts/s0/build-mutations.py`）：
变异后 Provider 请求体字符串（写入文件时追加的单个尾换行之前）的 SHA-256；
`fixtures:validate` 逐条重算核对，并与各变异目录下 `envelope.json` 的
`providerTrace.rawBodySha256` 逐一比对，8/8 一致。变异只改捕获的 Provider
请求体，MCP 来源（`mcp-response.json`）原样复制，fixture 真值未动。

## 5. 对 S0 样本的改动逐项说明

**改动：无。32 个 fixture 文件（`fixtures/DC-001.json`–`DC-032.json`）零改动。**

审计方法：逐组对照 PROJECT_BOOK §7 表格的类别与覆盖内容（见 §2 清单逐行核对）、
S0 报告与 Oracle 报告的记载、以及 `scripts/s0/build-fixtures.py` 的生成注释；
`npm run fixtures:validate`（内含 S0 校验器原样运行）32/32 通过；
`git status` 证实 fixture 文件无修改。以下为审计中确认的、**沿用 S0 已记录事实、
未做任何改动**的要点（非本次新发现）：

1. **冻结 32 组中没有 `EXPECTED_CLIENT_HANDLED` 的 fixture。** DC-029/030/032 在立项
   时按“预期客户端内部处理”起草，S0 试点证明两客户端都会把 JSON-RPC 协议错误
   作为 tool 消息转发给模型，故已在 S0 冻结前更正为 `MODEL_VISIBLE`、预期分类
   PRESERVED（各 fixture 的 `clientProjection.notes` 有试点原文记录）。本任务
   未改动该判定；`EXPECTED_CLIENT_HANDLED` 分类仍仅由 Oracle golden tests 覆盖。
   如终审认为必须有一组真实的该类捕获，需另开任务设计能触发客户端内部处理
   的错误场景——不在 T006 范围内。
2. **DC-032 是模拟超时，不是墙钟超时。** 服务端有界延迟 3000ms 后返回 JSON-RPC
   错误 -32000；未强制客户端墙钟超时，矩阵不可能在此组挂死。Fixture 与注释
   已如实表述，未改动。
3. **DC-025 是来源冲突 fixture。** `value-025` 的 `expectedValue` 取 structuredContent
   的值（`SYNTHETIC-VALUE-025-STRUCTURED`），而 `sourcePaths` 同时覆盖 content 文本
   的另一值（`SYNTHETIC-VALUE-025-TEXT`）；两客户端 per-fact 预期均为 CONFLICTED。
   这是设计意图，不是数据错误，未改动。
4. **DC-031 的 `count: "two"` 是故意的 schema 不符。** `tool.outputSchema` 声明
   count 为 integer，实返字符串；fixture 检查的是实返值是否到达模型，不是
   schema 合规值。注释已写明，未改动。
5. **DC-004 的 `audience-004` 与 DC-023 的 `absent-023` 为仅有的 2 个可选事实**
   （`required: false`），因此必需事实总数为 81 而非 83；与 S0 报告的
   “必需事实 81 个/客户端”一致，未改动。
6. **无 ADR。** 本次冻结未涉及任何冻结语义变更，故未写 ADR；若未来变更 fixture
   语义，须按 IMPLEMENTATION_PLAN §4 另开修复卡 + ADR。

## 6. `fixtures:validate` 的升级方式

任务要求“已存在则升级为覆盖 schema + manifest + hash 三重校验”，同时约束
“不改 `scripts/s0/` 的 S0 验收脚本行为”。做法：`scripts/s0/validate-fixtures.mjs`
**原文件未动**，新脚本 `scripts/t006/validate.mjs` 把它作为子进程第一步原样运行
（其 stdout 原样透传，退出码非 0 即失败），再依次做 Ajv schema 校验、
manifest 一致性、SHA256SUMS 一致性、变异索引一致性。`package.json` 的
`fixtures:validate` 指向新脚本；S0 校验仍可直接用
`node scripts/s0/validate-fixtures.mjs` 运行，结果不变。

## 7. 回归（数字照实记录）

| 命令 | 退出码 | 结果 |
|---|---|---:|
| `npm run build` | 0 | tsc 通过 |
| `npm run test:proxy` | 0 | 14/14 通过 |
| `npm run test:capture` | 0 | 33/33 通过 |
| `npm run test:correlation` | 0 | 7/7 通过 |
| `npm run test:redaction` | 0 | 10/10 通过 |
| `npm run test:retention` | 0 | 7/7 通过 |
| `python3 oracle/python/oracle_tests.py` | 0 | golden tests 45/45 通过 |

日志：`evidence/tests/t006/regression-*.log`。未改动 `oracle/python/` 分类逻辑、
未改动 `src/` 生产代码、未改动 `scripts/s0/`。

## 8. 诚实说明

- 未重新运行 64 组合客户端矩阵（T006 是 fixture 冻结定稿，不含客户端运行；
  矩阵证据沿用 S0 的三次独立运行，见 `evidence/s0/S0_REPORT.md`）。
- 未实测 Goose/Cline 对 DC-029/030/032 的行为——沿用 S0 试点结论（见 §5.1）。
- `expectedClassification` 的 fixture 级 `MIXED` 是摘要值，T007/T008 的分类器
  应以 per-fact 映射为准，见 §2 末段。
- 清单重跑字节一致已验证；但 `fixtures/manifest.json` 与 `SHA256SUMS.txt`
  是生成物——若未来 fixture 内容变更，必须重跑 `npm run fixtures:manifest`
  再跑三重校验，否则 `fixtures:validate` 会报 manifest/hash 不一致而失败
  （这是设计意图，不是缺陷）。
- 未碰 GitHub、Drive、MEMORY.md、规格文件，未向 Sam 发消息。
