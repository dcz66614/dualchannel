# T011 — JSON / Markdown 报告与导出｜完成报告

- Base commit: `e56c69a`（T010 通过 + 协调员亲自重跑验收，工作树干净）
- 任务：IMPLEMENTATION_PLAN §T011（S3 JSON/Markdown 报告与导出）
- 报告 schema：`dualchannel.analysis-report.v1`（单组合）、`dualchannel.matrix-report.v1`（64 组合矩阵）
- 环境：Node v24.22.1、Python 3.12.3；客户端 Cline 3.0.74、Goose 1.57.0（T009 冻结版本）

## 1. 交付物

| 文件 | 说明 |
| --- | --- |
| `src/analysis/report.ts` | 独立分析报告生成器（纯函数，无 I/O、无网络、无时钟、无随机）：输入 Envelope + T008 分类结果 + fixture + Oracle 事实，输出规范化 JSON 报告与 Markdown 取证报告；`buildAnalysisReport`、`buildMatrixReport`、`reportToMarkdown`、`matrixReportToMarkdown`、`parseAnalysisReport` / `parseMatrixReport`、`roundTripReport`、`verifyReportHash` / `verifyMatrixHash`、`verifyEvidenceHashes`、`assertNoSensitiveContent` |
| `src/analysis/report-templates.ts` | 报告模板，与生成器分离：JSON 骨架（`jsonReportTemplate` / `jsonFactTemplate` / `jsonMatrixTemplate`）与 Markdown 章节构造器（header、counts、facts、hashes+how-to-verify、notes、matrix header/table）。模板只管呈现，生成器只管组装/hash/校验；改措辞不碰 hash 合同，改 hash 不碰措辞 |
| `tests/analysis/report.test.mjs` | 12 个测试（手写合成真值 + 真实捕获），见 §3 |
| `scripts/t011/export.mjs` | 导出脚本：从 64 组合真实证据生成全部报告并逐项校验（`test:export`） |
| `scripts/t011/verify-report-hashes.mjs` | 独立 hash 复算脚本（`verify:report-hashes`），见 §5 |
| `package.json` | 新增脚本 `test:report`、`test:export`、`verify:report-hashes`（仅加 3 行，别无改动） |

## 2. 与 `src/api/report.ts`（T010）的关系——不是分叉，是不同合同

先读过 T010 的 `buildReport` / `reportToMarkdown`（`dualchannel.report.v1`，服务 Dashboard API `GET /api/reports/:id.json|.md`）。结论：**其逻辑不符合 §7.3 分析报告合同**，因此 T011 写了独立的 `src/analysis/report.ts`，分工如下（也在 `report.ts` 文件头写明）：

|  | T010 `src/api/report.ts` | T011 `src/analysis/report.ts` |
| --- | --- | --- |
| 用途 | Dashboard API 的单次运行报告 | §7.3 取证报告（可脱离 UI 独立阅读）+ 64 组合矩阵报告 |
| Schema | `dualchannel.report.v1` | `dualchannel.analysis-report.v1` / `dualchannel.matrix-report.v1` |
| Report hash 输入 | 整个 body，**含易变的 envelope runId**——同一证据换一次运行就换 hash，只能标识某次 API 运行，不能作为可复现的取证 artefact | body **排除 `reportHash` 与 `sourceRunId`**（另排除时间戳/端口/路径，PLAN §8.2）——同一冻结证据永远得到同一 hash，任何人可从原始文件复算 |
| Oracle verdict | 无 | 每 fact 有 `oracleVerdict`（AGREE / DISAGREE / NOT_CHECKED）+ oracle classification/multiplicity；来自 Oracle 自身的 `analysis.json`，原文呈现，不重算 |
| 每 fact trace hash | 只有报告级 `mcpResponseSha256` / `providerBodySha256` | 每 fact 都有 `fixtureSha256` / `sourceTraceHash` / `providerTraceHash`，另加报告级 `analysisSha256`、`envelopeCanonicalSha256`、`providerBodyCanonicalSha256` |
| 冲突来源、预期分类一致性 | 无 | 每 fact 有 `conflictOrigin`（none/source/client/both）、`sourceConflict`、`expectedClassification`、`agreesWithExpected` |
| 矩阵 | 无 | 64 组合矩阵报告（每行带该组合的 report hash，可逐行复核） |

**不是分叉逻辑**：两者都不计算分类——都只原文呈现同一份 T008 分类器输出（`analysis-classifier.json`）；共享的只有 `canonicalize.ts` 的 canonical-JSON/SHA-256 原语。T010 的文件**未改动**，其 API 与 E2E 仍通过（见 §6）。若将来统一两者，应以 T011 的 hash 输入（排除 runId）与 oracle 字段为准，而不是反过来。

## 3. 验收命令（全部退出码 0）

完整 stdout/stderr 见 `evidence/tests/t011/logs/`。

### `npm run test:report` — exit 0，12/12 通过

- 合成输入（手写真值）：§7.3 每 fact 字段齐全；oracle AGREE/DISAGREE/NOT_CHECKED 映射（含 multiplicity 不一致判 DISAGREE）；确定性——同一输入两次构建 canonical JSON 与 hash 完全相同；**换 runId 不换 reportHash**（hash 输入排除 `sourceRunId` 的直接证明）。
- JSON round-trip：`serialize → parse → 逐字段比较`，0 不一致（单测内 ≥20 顶层字段；导出时全量 5,086 字段比较，见下）。
- Markdown 字段覆盖：goose-DC-025（CONFLICTED + MISSING）报告中，每个 factId、classification、witness、oracle verdict、expected/observed 值、每条 evidence 位置、全部 hash 均出现；另含 "How to verify" 与 USER_VALUE_NOT_MEASURED。
- Hash 篡改检测：改 observed 值、改 counts、改 reportHash 字段，`verifyReportHash` 均判 FAIL。
- 证据 hash：对 cline-DC-001 真实文件重算（fixture + source + provider + report hash，4 项全过）；篡改 provider 字节必被抓出；缺失文件必报错，不静默跳过。
- 脱敏守卫：输入含 dummy key 字面量或绝对路径时生成器直接抛错、拒绝出报告；干净报告全文不含 dummy key、项目绝对路径、`127.0.0.1:<port>`。
- 真实捕获 64/64 构建成功，oracle 一致 166/166，0 DISAGREE。
- 矩阵：64 组合聚合正确（分类计数 PRESERVED 108 / MISSING 56 / CONFLICTED 2，其余 0；cline retention 80/81，goose 25/81）；组合按 client/fixture 排序；每行 reportHash 与单组合报告一致；篡改矩阵组合 hash 即 FAIL。
- 模板/生成器无静默漂移：模板骨架字段与生成器输出字段双向一致。

### `npm run test:export` — exit 0

- 64/64 单组合报告生成，166 facts；矩阵 `matrix-64`，oracle 一致 166/166。
- JSON round-trip：**5,086 个字段逐字段比较，0 不一致**。
- Markdown 字段覆盖：**1,816 项检查，0 缺失**（每组合的 factId、classification、witness、oracle verdict、expected/observed 值、evidence 位置、hash；矩阵 MD 覆盖全部 64 个 fixture）。
- 报告 hash：**65/65 通过**（64 单组合 + 1 矩阵）；证据 hash（fixture/source/provider 从原始文件重算）：**64/64 通过**。
- 矩阵 hash：`0453a4a1879ea3144db43c9da0b4151f0add5aa75b2e2d2663582984ac7d5b5c`。
- 输出：`reports/<client>-<fixture>.json/.md`（64×2）、`matrix-report.json/.md`、`export-summary.json`；另附两份高亮示例（与 `reports/` 内同名文件字节相同）：`example-report-cline-DC-001.json/.md`（reportHash `1d0772c4…199`，PRESERVED）、`example-report-goose-DC-025.json/.md`（reportHash `0af159ee…bb3efb`，含 source-conflict CONFLICTED + MISSING，可回溯 `mcp-response.json:$.structuredContent…` 与 `provider-request.json:…`）。

### `npm run verify:report-hashes` — exit 0，**385/385 检查通过**

独立复算（脚本自带独立的 canonical-JSON 实现，不 import 生成器的 `canonicalize.ts`，避免生成器 bug 自我证实）：

- 每组合 5 项 × 64 = 320：reportHash、fixture 自 hash（去 `sha256` 字段）、source trace hash（原始 `mcp-response.json` 字节）、provider trace hash（原始 `provider-request.json` 字节）、analysis hash（`analysis-classifier.json` canonical JSON）。
- 矩阵 1 项 matrixHash + 64 项组合 hash 交叉核对（矩阵行 hash = 单组合报告声明值 = 独立重算值）：64/64。
- 反向验证（`/tmp/t011-tamper`，不污染证据）：篡改单组合报告的 observed 值 → reportHash FAIL；篡改矩阵行 hash → matrixHash FAIL + 组合交叉核对 FAIL；脚本退出码 1。证明校验器真能抓篡改，不是只读报告自述。

## 4. 通过标准自查

- **报告可脱离 UI 独立阅读**：Markdown 自带标题、结论摘要、分类表、每 fact 明细（witness、冲突来源、oracle verdict）、hash 清单、"How to verify this report" 五步复算指南、notes（含 USER_VALUE_NOT_MEASURED 与适用边界）；不依赖 Dashboard。
- **每个结论可回溯 source/provider 原始 trace**：每 fact 的 `evidence.source` / `evidence.provider` 均为 `mcp-response.json:<path>` / `provider-request.json:<path>` 形式；报告级 hash 全部可从原始文件字节重算（§3、§5）。

## 5. 回归（全部退出码 0，日志见 `logs/`）

| 命令 | 结果 |
| --- | --- |
| `npm run build` | exit 0 |
| `npm run typecheck` | exit 0 |
| `npm run test:ui` | exit 0，11/11（2 文件） |
| `npm run test:e2e:dashboard` | exit 0，2 passed |
| `npm run test:proxy` | exit 0，14/14 |
| `npm run test:capture` | exit 0，33/33 |
| `npm run test:correlation` | exit 0，7/7 |
| `npm run test:redaction` | exit 0，10/10 |
| `npm run test:retention` | exit 0，7/7 |
| `npm run test:path-extractor` | exit 0，10/10 |
| `npm run test:projection` | exit 0，11/11 |
| `npm run test:representations` | exit 0，14/14 |
| `npm run test:classify` | exit 0，27/27 |
| `npm run test:mutations` | exit 0，8/8 mutations detected（DROP/DUPLICATE/REWRITE/CONFLICT 各 2/2） |
| `npm run fixtures:validate` | exit 0，32/32 |
| `npm run fixtures:coverage` | exit 0，32/32 |
| `npm run fixtures:hash` | exit 0，32/32 stable（两次重算 + 字段 + SHA256SUMS + manifest 一致） |
| `npm run verify:oracle-agreement` | exit 0，分类一致 166/166、multiplicity 一致 166/166、clean-golden 一致 166/166，set hash 与 Oracle 一致 `77b309d7…ee4b` |
| `python3 oracle/python/oracle_tests.py` | exit 0，45 passed，0 failed |

## 6. 诚实说明

- **T010 证据文件被回归运行重生成，已还原**：跑 `test:e2e:dashboard` 时 Playwright 重新生成了 `evidence/tests/t010/report-export.json`（仅 `reportId` 时间戳与随之变化的 `runHash` 不同——正是 §2 所述 T010 hash 含易变 runId 的表现）与 4 张截图 PNG（同内容、字节略变）。这些不是 T011 改动，已用 `git checkout --` 还原为 base 状态，本次提交只含 T011 文件；E2E 通过 2/2 记录在 `logs/test_e2e_dashboard.log`。
- **报告不含任何真实路径/端口/key**：生成器只收 hash、相对证据位置、fixture/client id 与分类器 witness；脱敏守卫见 §3。`verify:oracle-agreement` 回归重跑了 Oracle（`evidence/s0/captures/` 的 `analysis.json`），复算结果与既有文件一致，工作树无残留改动。
- **未测的**：未做跨机器复现（报告 hash 的复算只在本 VM、同一份冻结证据上验证）；未验证 Dashboard 以外的消费者（如未来终审包）对新 schema 的读取——那是 T013/T014 的事。报告 hash 的"独立"指复算代码路径独立（脚本自带 canonical-JSON 实现），算法本身与生成器相同（排序键 + 紧凑分隔），这是刻意为之：hash 合同就是该算法。
- **近似/存疑**：无。全部数字均为本次运行实测；oracle verdict 取自 T009 证据中已有的 Oracle `analysis.json`（未重新跑 Oracle 生成 verdict，避免改写证据文件；`verify:oracle-agreement` 回归已证实分类器与 Oracle 在 S0 集上 166/166 一致）。
- **外部模型**：未使用。全部代码、测试、脚本均由本会话本地完成；未调用 WorkBuddy/Qoder/Copilot。

## 7. 改动文件清单（相对 base `e56c69a`）

新增：`src/analysis/report.ts`、`src/analysis/report-templates.ts`、`tests/analysis/report.test.mjs`、`scripts/t011/export.mjs`、`scripts/t011/verify-report-hashes.mjs`、`evidence/tests/t011/`（T011_REPORT.md、export-summary.json、matrix-report.json/.md、example-report-*.json/.md、reports/ 64×2、logs/ 22 个日志文件）。

修改：`package.json`（仅新增 3 个脚本）。

未改动：`fixtures/`、`oracle/python/`、`src/proxy/`、`src/capture/`、`src/analysis/` 已有文件、`src/adapters/`、`src/mcp-fixture/`、`src/mock-llm/`、`src/api/`、`src/ui/`、`~/workspace/P018_*` 规格文件、`MEMORY.md`；未碰 GitHub/Drive，未给 Sam 发消息。
