# P018 T007 — 字段路径提取与客户端投影适配器｜完成报告

- 任务：T007（S2 字段路径抽取与客户端投影）
- Base commit：`9f348b4`（T006 冻结通过 + 协调员亲自重跑验收，工作树干净）
- 日期：2026-11-08。真人参与者：0。未碰 GitHub / Drive，未给 Sam 发消息，未改 `fixtures/`、`oracle/python/`、`src/proxy/`、`src/capture/`、`src/mcp-fixture/`、`src/mock-llm/` 的已验证行为，未改规格文件。
- 代码全部由施工员自己编写，未调用任何外部模型。

## 交付物

| 文件 | 内容 |
|---|---|
| `src/analysis/path-extractor.ts` | JSONPath 子集提取器（`parseJsonPath` / `extract` / `extractAll` / `listLeaves` / `renderPath`） |
| `src/analysis/fact-matcher.ts` | allowedRepresentations 解码与事实匹配（`strictEqual` / `carriedValue` / `countTextOccurrences` / `extractSourceValues` / `candidatesFromJsonPayload` / `candidatesFromText` / `detectTextSlotRewrite` / `matchFact`） |
| `src/analysis/adapters/cline.ts` | Cline 投影适配器 + 冻结合同 `CLINE_PROJECTION_CONTRACT`（`dualchannel.projection.cline.v1`） |
| `src/analysis/adapters/goose.ts` | Goose 投影适配器 + 冻结合同 `GOOSE_PROJECTION_CONTRACT`（`dualchannel.projection.goose.v1`） |
| `tests/analysis/path-extractor.test.mjs` | 10 个测试 |
| `tests/analysis/projection.test.mjs` | 11 个测试 |
| `tests/analysis/representations.test.mjs` | 14 个测试 |
| `scripts/t007/cross-check.mjs` | 64 组合提取层交叉核对脚本（`npm run t007:cross-check`） |
| `package.json` | 新增脚本 `test:path-extractor`、`test:projection`、`test:representations`、`t007:cross-check`（零新依赖） |

## 验收命令（全部退出码 0）

| 命令 | 结果 |
|---|---|
| `npm run test:path-extractor` | 10/10 通过 |
| `npm run test:projection` | 11/11 通过 |
| `npm run test:representations` | 14/14 通过 |

完整 stdout/stderr 见 `evidence/tests/t007/test-path-extractor.log`、`test-projection.log`、`test-representations.log`。

## 64 组合提取交叉核对（附加验证，T008 正式对照前的提取层核对）

`npm run t007:cross-check`（日志与 JSON 在 `evidence/tests/t007/cross-check.json`）：

- 64 组合、166 个事实，**与 Oracle 一致 166/166，不一致 0**。
- 导出分类分布与 Oracle 完全一致：PRESERVED 108、MISSING 56、CONFLICTED 2、DUPLICATED 0、REWRITTEN 0、EXPECTED_CLIENT_HANDLED 0、CAPTURE_INCOMPLETE 0。
- 保留率（由导出分类计）：Cline 80/81 必需事实（唯一非保留为 DC-025 来源冲突），Goose 25/81——与 S0 报告数字一致。

映射规则（与 Oracle 同等优先级）：来源冲突优先 → 无后续模型请求按 disposition → 可选来源缺失按“一致缺失/发明值” → 其余按 MatchOutcome（matched/absent/different-value/conflicting-values/exceeds-allowed）映射。

## 回归（全部退出码 0，数字照实记录）

| 命令 | 结果 |
|---|---|
| `npm run build` | 退出码 0 |
| `npm run test:proxy` | 14/14 通过 |
| `npm run test:capture` | 33/33 通过 |
| `npm run test:correlation` | 7/7 通过 |
| `npm run test:redaction` | 10/10 通过 |
| `npm run test:retention` | 7/7 通过 |
| `npm run fixtures:validate` | 32/32（s0 32/32、ajv-schema 32/32、manifest 32/32、hashes 32/32、mutations 8/8） |
| `npm run fixtures:coverage` | 32/32（text 6/6、nested-json 6/6、image 6/6、structured 8/8、error 6/6） |
| `npm run fixtures:hash` | 32/32（两次重算稳定，与 SHA256SUMS.txt 与 manifest 一致） |
| `python3 oracle/python/oracle_tests.py` | 45/45 通过 |

回归日志见 `evidence/tests/t007/regression-*.log`。

## 两个投影合同摘要（均以 64 组真实 S0 捕获为依据，非假设）

**Cline 3.0.74（`dualchannel.projection.cline.v1`）**：tool 消息是完整 MCP 结果的 JSON 字符串（content + structuredContent + isError，图片 base64 原样），事实按与 sourcePaths 相同的 JSONPath 定位；协议错误渲染为 `{"error": "MCP error <code>: <message>"}`（json-error 形）；32 组中 29 组为 json 形、3 组（DC-029/030/032）为 json-error 形，无纯文本 tool 消息。

**Goose 1.57.0（`dualchannel.projection.goose.v1`）**：tool 消息是仅含 content 文本块的扁平纯文本，structuredContent、annotations、图片数据一概不出现；图片块替换为固定占位句（无 MIME、无数据）；协议错误渲染为 `"The tool call returned the following error:\n<code>: <code>: MCP error <code>: <message>(...)"`，错误码按 tool 消息计数（单条渲染内的回显不算重复）；Goose 的 `<turn-context>`（时间戳、工作目录）只出现在 user 消息中，从不作为事实来源搜索。32 组 tool 消息全部为 text 形。

## 关键语义决策（实现中已编码，测试覆盖）

- **found / missing / unresolved 三态**：显式 null 是 found；键缺失 / 索引越界是 missing；语法非法、不支持的构造（filter、slice、负索引）、穿过标量的遍历、通配/递归用于单值提取时是 unresolved——绝不把 unresolved 当缺失。
- **类型严格**：42 ≠ "42"、true ≠ 1、null ≠ 0；数组顺序敏感，对象键顺序无关；Unicode 键（合成键、emoji🎉、café）点形式与括号形式均支持；`$.a['ke.y']` 含点键需括号形式。
- **json-text 解码**：内容字符串解析为 JSON 对象/数组时携带其内层值（如 `{"total": 55.25}` 携带数字 55.25）；裸标量字符串绝不携带非字符串值（`"42"` ≠ 42，DC-010）。
- **文本计数**：字符串按子串计；数字/布尔/null 按独立 token 计（`2` 在 `DCF-026-A` 内不算；`"null."` 里的 null 不算——与 Oracle 的 token 守卫类含 `.` 的规则一致）。
- **镜像次数是上限**：按 fixture 合同取（fixture expectedMultiplicity，客户端 `expectedMultiplicityByFact` 覆盖，如 DC-021/026 Goose 为 1、Cline 为 2）；允许次数内是声明的镜像，不是 DUPLICATED；同值兄弟字段（width:1 / height:1）不计为重复。
- **图片**：image-data 按 base64 解码后 SHA-256 比对 + MIME 检查（数据同而 MIME 变 → different-value；同 MIME 不同数据 → different-value）；image-placeholder 仅当 MIME 字符串出现在文本中且 fixture 允许时才算匹配——Goose 占位句无 MIME，故 Goose 图片事实如实为 absent。
- **协议错误**：error-rendering 候选恒可解码（fixture 以 `["json"]` 声明错误事实，但两客户端实际均以文本渲染，合同预期分类为 PRESERVED）；扁平文本候选在允许 `text` 时可解码，或在允许 `json-text` 且整段文本解析为含该值的 JSON 时可解码（Goose 的 DC-009/021/026 镜像）。
- **可选缺失**：`required=false` 且来源无值时，一致缺失为 absent（映射 PRESERVED），发明值为 different-value；文本形式的发明检查用 Oracle 的子串规则，但仅用于文本形式证据——JSON 形式下不对 provider 文本做子串检查（否则 DC-023 的 `"null"` 会误命中键名 `explicit_null`）。
- **来源冲突**：同一事实两个来源路径携带不同值时 `sourceConflict=true`（DC-025），提取层只报告冲突，不替用户决定哪个值正确；CONFLICTED 分类由映射的“来源冲突优先”规则产生。
- **本模块不分类**：`matchFact` 只报告 MatchOutcome（matched / absent / different-value / conflicting-values / exceeds-allowed + 出现次数、路径、表示、witness）；PRESERVED / MISSING 等七类分类是 T008 的工作。交叉核对脚本里的映射仅为核对手段，不属于产品分类器。

## 诚实说明与未决事项

1. **DC-029/030/032 的 sourcePaths 相对基准**：三组协议错误 fixture 的 `$.error.*` 路径是相对原始 JSON-RPC 响应对象（`{"error": {...}}`）写的，而不是相对 Oracle 解包后的 error 对象；同时 wire 上的错误 message 比 fixture 声明的多 `"MCP error <code>: "` 前缀。提取层按 Oracle 的做法解包后用协议错误分支处理（事实值均为子串匹配，不受影响），路径提取测试中对这三组按原始响应对象验证。此为冻结 fixture 的合同现状，未改动 fixture；T008 分类器须同样走协议错误分支，不得直接用 sourcePaths 在解包对象上取来源值。
2. **Multiplicity 计数口径**：与 Oracle 完全一致——按“叶匹配”计数（精确相等或字符串子串），JSON 文本镜像中嵌套的数字只影响“是否携带”判定，不额外增加叶出现次数。交叉核对 166/166 证明该口径在冻结集上与 Oracle 无分类分歧。
3. **未测的**：数组形式 content parts（`content: [{type: "text", ...}]` 的 Provider 形态）与 `image_url` 数据 URL 在 64 组 S0 捕获中均未出现——适配器已实现该分支（文本拼接 + data URL 透传）但无真实样本覆盖，测试中仅覆盖无 tool 消息的退化路径；未来客户端版本若发出该形态，需以新捕获补测。`$..*` 递归通配返回“全部后代节点（不含根）”，属最小实现，未在 fixture 路径中使用。
4. **开发中真实抓出的缺陷（已修复，均有测试覆盖）**：(a) 图片 MIME 失配分支因计数顺序错误落入 absent，现为 different-value；(b) `$.content[i].text` 叶子曾被统一标为 `json` 表示，导致 Cline 上 10 个纯文本事实被误判 absent，现按来源打表示（content 文本块 → `text`），交叉核对由 156/166 升至 166/166。
5. **Oracle 独立性**：T007 未改 `oracle/python/` 任何文件；交叉核对脚本只读取 Oracle 已生成的 `analysis.json` 作比较，不导入 Oracle 代码。

## 改动文件清单

- 新增：`src/analysis/path-extractor.ts`、`src/analysis/fact-matcher.ts`、`src/analysis/adapters/cline.ts`、`src/analysis/adapters/goose.ts`、`tests/analysis/path-extractor.test.mjs`、`tests/analysis/projection.test.mjs`、`tests/analysis/representations.test.mjs`、`scripts/t007/cross-check.mjs`、`evidence/tests/t007/T007_REPORT.md` 及 `evidence/tests/t007/` 下 11 个日志/JSON 证据文件。
- 修改：`package.json`（仅新增 4 条脚本，零新依赖）。
- 未改动：`fixtures/`、`oracle/`、`src/proxy/`、`src/capture/`、`src/mcp-fixture/`、`src/mock-llm/`、规格文件。
