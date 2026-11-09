# P018 T008 — 确定性分类器与独立 Oracle 全量对照｜完成报告

- 任务：T008（S2 确定性分类与 Oracle 对照）
- Base commit：`6faa845`（T007 通过 + 协调员亲自重跑验收，工作树干净）
- 日期：2026-11-08。真人参与者：0。未碰 GitHub / Drive，未给 Sam 发消息，未改 `fixtures/`、`oracle/python/`、`src/proxy/`、`src/capture/`、`src/mcp-fixture/`、`src/mock-llm/`、T007 的提取器/适配器文件、规格文件。
- 代码全部由施工员自己编写，未调用任何外部模型。

## 交付物

| 文件 | 内容 |
|---|---|
| `src/analysis/classify.ts` | 七类确定性分类器（`classifyCapture` / `classifyFactForClient` / `classifyFact` / `sourceObject` / `isProtocolErrorFixture` / `providerEvidenceLocation` / `evidenceLocationsFor`），按 PROJECT_BOOK §5.6 步骤：取来源值 → 检查来源冲突 → 用客户端适配器取候选值 → 按允许表示解码（T007 fact-matcher）→ 比较值/类型/出现次数/路径 → 输出唯一分类与证据位置 |
| `src/analysis/canonicalize.ts` | 规范化分析输出（`canonicalJson` / `canonicalHash` / `stripVolatile` / `normalizeProviderBody` / `normalizeProviderBodyText` / `providerBodyCanonicalSha256` / `canonicalAnalysis` / `canonicalSetHash`）；hash 输入排除时间戳、随机 runId、临时端口、进程 ID、绝对路径；Provider 体规范化规则 N1–N6 与 Oracle 合同一致 |
| `tests/analysis/classify.test.mjs` | 20 个测试：七类全覆盖（手写合成用例，期望值为字面量）、DC-029/030/032 协议错误陷阱、来源/客户端冲突分开记录、允许镜像规则、可选缺失/发明、证据位置、确定性、64 捕获 clean golden 166/166 |
| `tests/analysis/canonicalize.test.mjs` | 7 个测试：键排序、volatile 排除、N1–N6、输入不被改写、hash 稳定性 |
| `scripts/t008/test-mutations.mjs` | `npm run test:mutations`：8 个变异全量检测 + 干净父捕获对照 + 非目标事实不变断言 |
| `scripts/t008/verify-oracle-agreement.mjs` | `npm run verify:oracle-agreement`：先跑 Oracle `--verify` 刷新 64 捕获的 analysis.json，再用生产分类器在同一捕获集上全量对照（分类 + multiplicity + clean golden + 逐捕获 canonical body hash + 全集 canonical hash），任一不一致即 FAIL |
| `package.json` | 新增脚本 `test:classify`、`test:mutations`、`verify:oracle-agreement`（零新依赖） |

## 验收命令（全部退出码 0）

| 命令 | 结果 |
|---|---|
| `npm run test:classify` | 27/27 通过（20 classify + 7 canonicalize） |
| `npm run test:mutations` | 8/8 检出，见下表 |
| `python3 oracle/python/oracle.py --verify fixtures/ evidence/s0/captures/` | 64 捕获、166 事实、prediction agreement 166/166；保留率 cline 80/81、goose 25/81；CANONICAL_SHA256=77b309d7dd9288e18b35e9fd8ddda64a42e2fc7adfee06a093d8d3267466ee4b |
| `npm run verify:oracle-agreement` | 分类一致 166/166，multiplicity 一致 166/166，clean golden 一致 166/166，canonical body hash 一致 64/64，全集 canonical hash 与 Oracle 完全相同（77b309d7…ee4b），退出码 0 |

完整 stdout/stderr 见 `evidence/tests/t008/test-classify.log`、`test-mutations.log`、`oracle-verify.log`、`verify-oracle-agreement.log`；JSON 报告见 `evidence/tests/t008/mutations.json`、`oracle-agreement.json`。

## 四类 Mutation 检测报告（检出率 100%）

| 操作 | 检出 | 详情 |
|---|---|---|
| DROP_FIELD | 2/2 | MUT-DROP-001（cline-DC-019 value-019-a → MISSING）、MUT-DROP-002（goose-DC-002 line-002-second → MISSING） |
| DUPLICATE_FACT | 2/2 | MUT-DUP-001（cline-DC-019 id-019-a → DUPLICATED）、MUT-DUP-002（goose-DC-002 line-002-second → DUPLICATED） |
| REWRITE_VALUE | 2/2 | MUT-REWRITE-001（cline-DC-010 count-int-010 → REWRITTEN，含数字改写）、MUT-REWRITE-002（goose-DC-002 line-002-second → REWRITTEN） |
| CONFLICT_VALUE | 2/2 | MUT-CONFLICT-001（cline-DC-005 marker-005 → CONFLICTED）、MUT-CONFLICT-002（cline-DC-021 order-021 → CONFLICTED） |

每个变异的父捕获对照均通过（同一事实在干净父捕获中分类与 fixture 预测一致），且除目标事实外无其他事实分类变化。

## Clean Golden 误报报告（误报率 0%）

64 组合真实 S0 捕获、166 个事实，生产分类器输出与 fixture 逐事实 `expectedClassificationByFact` 全部一致：**166/166，误报 0**。分类分布：PRESERVED 108、MISSING 56、CONFLICTED 2（均为 DC-025 来源冲突）、DUPLICATED 0、REWRITTEN 0、EXPECTED_CLIENT_HANDLED 0、CAPTURE_INCOMPLETE 0——与 Oracle 的分布完全相同。

## Oracle 独立实现说明

- Oracle（`oracle/python/oracle.py`）是 Python 3.12+ 标准库独立实现：自己读 fixture truth 和捕获文件，自己提取、比较、分类；不导入任何 TypeScript 生产代码，不调用生产 HTTP API，不共享生产 canonicalize / path-extractor / fact-matcher / classify。
- 生产分类器（`src/analysis/classify.ts`）同样不导入 Oracle，只依据 PROJECT_BOOK §5.6 从头写：它 import 的是 T007 的提取器/适配器（`extractClineFacts` / `extractGooseFacts` / `extract` / `carriedValue` 等公开原语），不是 Oracle。
- **Oracle 有无改动：无改动，一行未改。** Oracle 自身 golden tests（`oracle_tests.py`）45/45 通过，无 Oracle bug 暴露；`git status` 证实 `oracle/` 无任何修改。分类器与 Oracle 的全部一致是在不改 Oracle 的前提下取得的。
- 对照方式不是抽查：`verify:oracle-agreement` 在同一 64 捕获集上逐事实比较分类 + multiplicity，并逐捕获比较 canonical Provider-body hash，再比较全集 canonical hash（与 Oracle 的 CANONICAL_SHA256 逐字符相同）。

## 关键语义决策（已编码，测试覆盖）

- **优先级**：来源冲突最先 → 无后续模型请求按 disposition（EXPECTED_CLIENT_HANDLED / CAPTURE_INCOMPLETE）→ 可选来源缺失按“一致缺失/发明值” → 其余按 MatchOutcome 映射。必需事实来源缺失或来源路径无法解析 → CAPTURE_INCOMPLETE（不猜测）。
- **协议错误陷阱（DC-029/030/032）**：`$.error.*` 路径相对原始 JSON-RPC 响应对象，且 wire message 比 fixture 声明多 `"MCP error <code>: "` 前缀。分类器走协议错误分支（适配器 error-rendering 候选 + Oracle 同款按 tool message 计数），绝不用 sourcePaths 在解包后的 error 对象上取来源值；三组 12 个事实在两客户端上全部 PRESERVED，测试覆盖。
- **冲突分开记录**：来源冲突（`conflictOrigin: "source"`）与客户端转换冲突（`"client"`）分开记录，两者并存记 `"both"`（cline-DC-025：来源与 Provider 均持两个值）；observedValues 列出全部冲突值，不替用户决定哪个正确。来源冲突的 multiplicity 按冲突来源值个数计（Oracle 口径：DC-025 两客户端均为 2，即使 Goose 扁平文本只含其中一个值）。
- **镜像不是重复**：只在超出 fixture 合同允许次数时判 DUPLICATED；同一来源字段的另一表示（content JSON 镜像）不计为第二份（T007 attributable 规则）。
- **证据位置**：每个事实都附 `evidence.source`（`mcp-response.json:<sourcePath>`）与 `evidence.provider`（`provider-request.json:<providerPath>`，无路径形式注明 tool message / error rendering / image block；无匹配值时注明“已检查、无匹配值”）。64 捕获全部事实均已断言证据非空。
- **EXPECTED_CLIENT_HANDLED**：干净 32 组全部为 MODEL_VISIBLE，无一 fixture 预期内部处理；该类由合成用例（disposition + 无后续模型请求）覆盖，Oracle golden tests 亦覆盖。CAPTURE_INCOMPLETE 由无 Provider 体 / 无 tool message / 路径无法解析等合成用例覆盖。

## 开发中真实抓出的缺陷（已修复，均有测试覆盖）

1. **MUT-CONFLICT-002 初版漏检（分类器报 PRESERVED，Oracle 报 CONFLICTED）**：根因在 T007 提取层——`matchFact` 的 `decodes()` 会丢弃一条声明路径候选：`$.content[0].text` 的字符串解析为 JSON 但不再携带期望值时（变异把镜像里的 order_id 换了），该候选被判“不可解码”而丢弃，声明路径持有不同值的信号随之消失。干净集从不触发此情形，故 T007 交叉核对 166/166 未暴露。修复在 T008 分类器内（**未改 T007 任何文件**）：分类器按 §5.6 步骤 5，用公开原语（`extract` / `carriedValue`）直接比较声明路径在 Provider 载荷中的携带值（declared-path audit，Oracle 同款优先级：声明路径同时持期望值与另一值 → CONFLICTED；仅持不同值且他处无匹配 → REWRITTEN）。修复后 mutation 7/8 → 8/8，且 clean golden 仍 166/166、Oracle 对照仍 166/166。此观察登记为 T007 已知局限，供 T013 独立审查复核——是 T007 的 `decodes()` 门控问题，不是 fixture 或 Oracle 的问题。
2. **DC-025 来源冲突的 multiplicity 口径**：初版直接沿用 MatchOutcome 的 multiplicity（cline 1、goose 0），与 Oracle 的“冲突来源值个数”（两客户端均为 2）不一致。已按 Oracle 口径修正（来源冲突的 multiplicity = 冲突来源值个数），multiplicity 一致 164/166 → 166/166，全集 canonical hash 随之与 Oracle 完全相同。

## 回归（全部退出码 0，数字照实记录）

| 命令 | 结果 |
|---|---|
| `npm run build` | 退出码 0 |
| `npm run test:proxy` | 14/14 通过 |
| `npm run test:capture` | 33/33 通过 |
| `npm run test:correlation` | 7/7 通过 |
| `npm run test:redaction` | 10/10 通过 |
| `npm run test:retention` | 7/7 通过 |
| `npm run test:path-extractor` | 10/10 通过 |
| `npm run test:projection` | 11/11 通过 |
| `npm run test:representations` | 14/14 通过 |
| `npm run fixtures:validate` | 32/32（s0 32/32、ajv-schema 32/32、manifest 32/32、hashes 32/32、mutations 8/8） |
| `npm run fixtures:coverage` | 32/32（text 6/6、nested-json 6/6、image 6/6、structured 8/8、error 6/6） |
| `npm run fixtures:hash` | 32/32（两次重算稳定，与 SHA256SUMS.txt 与 manifest 一致） |
| `python3 oracle/python/oracle_tests.py` | 45/45 通过 |

回归日志见 `evidence/tests/t008/regression-*.log`。

## 诚实说明与未决事项

1. **Oracle 未改动**：`oracle/python/` 一行未改（`git status` 无 oracle 改动；`oracle --verify` 重写的 `evidence/s0/captures/*/analysis.json` 内容与提交前完全相同，无 diff）。
2. **未测的**：与 T007 相同——数组形式 content parts 与 `image_url` 数据 URL 在 64 组 S0 捕获中均未出现，适配器已实现该分支但无真实样本覆盖；`EXPECTED_CLIENT_HANDLED` 在干净 32 组中无真实样本（仅合成用例 + Oracle golden tests 覆盖）。
3. **T007 已知局限（见上“缺陷 1”）**：`fact-matcher.ts` 的 `decodes()` 会丢弃不携带期望值的声明路径候选；T008 以分类器内 declared-path audit 补偿，T007 文件未动。T013 独立审查时应复核该分工是否应改为修复 T007 本身。
4. 分类器对同一捕获重复运行输出字节一致（canonicalJson 断言）；100 次 hash 重放是 T012 的门禁，不在本任务内。

## 改动文件清单

- 新增：`src/analysis/classify.ts`、`src/analysis/canonicalize.ts`、`tests/analysis/classify.test.mjs`、`tests/analysis/canonicalize.test.mjs`、`scripts/t008/test-mutations.mjs`、`scripts/t008/verify-oracle-agreement.mjs`、`evidence/tests/t008/T008_REPORT.md` 及 `evidence/tests/t008/` 下 17 个日志/JSON 证据文件。
- 修改：`package.json`（仅新增 3 条脚本，零新依赖）。
- 未改动：`fixtures/`、`oracle/`、`src/analysis/path-extractor.ts`、`src/analysis/fact-matcher.ts`、`src/analysis/adapters/`、`src/proxy/`、`src/capture/`、`src/mcp-fixture/`、`src/mock-llm/`、规格文件。
