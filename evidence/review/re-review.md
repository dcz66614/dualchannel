# P018 DualChannel — T013 复审报告（re-review）

- 复审员：独立复审会话（全新会话，未参与 T001–T012 任何施工，未参与 FIX-T013-P1-01/02/03 的任何修复；只读复审，源码未改；除本报告与 §1 所列日志外无其他改动）
- 复审对象 commit：`fb83c0f`（FIX-T013-P1-03 补记提交，工作树干净）
- 复审日期：2026-11-08（UTC 约 03:50–04:10）
- 依据：`~/workspace/P018_PROJECT_BOOK.md` v1.0.0、`~/workspace/P018_IMPLEMENTATION_PLAN.md`（§11 P1 定义：P1 未清零不得冻结发布；T013 通过标准：P0=0、P1=0，P2 有非阻断记录，T012 全量门禁仍通过）、原审 `evidence/review/independent-review.md`、三份修复报告
- 真人参与者：0；用户价值：USER_VALUE_NOT_MEASURED
- 本报告正文不含假 Key 字面值（与复审目标一致：字面值只出现在源码检测常量中，不出现在任何证据或报告里）

## 结论

**T013 = PASS（复审通过）。P0 = 0、P1 = 0、P2 = 15（原审 13 项全部未变 + 复审新发现 2 项，见 §6）。**

三个 P1 全部清零——复审员亲自重跑验收核实，非仅采信修复报告。T012 全量门禁仍通过（`npm test` 12/12 + 全部关键套件重跑通过，见 §5）。可进入 T014 冻结。

## 1. 验收命令（复审员亲自运行，退出码与数字照实记录）

| # | 命令 | 退出码 | 关键数字 | 日志 |
|---|---|---:|---|---|
| 1 | `npm run verify:release`（干净工作树上） | **0** | **9/9 通过** | `evidence/review/logs/re-review-verify-release.log`（注：该日志文件本身创建后的一次重跑为 8/9，仅 `git-worktree-clean` 因当时未跟踪的日志文件自身而失败——自指伪影，见 §7；有效的 9/9 是干净树上的运行） |
| 2 | `npm run verify:oracle-agreement` | **0** | **s0 PASS / t009 PASS**；每集分类 166/166、multiplicity 166/166、clean-golden 166/166、canonical body hash 64/64；两集全集 hash 均为 `77b309d7…ee4b` | `evidence/review/logs/re-review-oracle-agreement.log` |
| 3 | 单组合实测：`node scripts/t009/run-client.mjs --client cline --only DC-001` | **0** | MEETS-EXPECTATION；Oracle 刷新自动执行（零手工步骤），set hash `77b309d7…ee4b`；`analysis.json` 为 Oracle 输出（`schemaVersion: dualchannel.analysis.v1`，`providerBodyCanonicalSha256` 非空）；刷新后 `analysis.json` 与提交前逐字节相同（不在 git diff 中） | 见 §2（本次未另存日志；运行后证据已用 `git checkout -- evidence/` 恢复，工作树干净） |
| 4 | `npm run hash:replay -- --runs 100` | **0** | **100/100 一致**，`77b309d7…ee4b` ×100 | `evidence/review/logs/re-review-regression.log` |
| 5 | `npm run fixtures:validate` | **0** | s0 32/32、ajv-schema 32/32、manifest 32/32、hashes 32/32、mutations 8/8 | 同上 |
| 6 | `python3 oracle/python/oracle_tests.py` | **0** | golden tests **45/45** | 同上 |
| 7 | `npm run test:mutations` | **0** | **8/8 检出**（DROP/DUPLICATE/REWRITE/CONFLICT 各 2/2） | 同上 |
| 8 | `npm run verify:report-hashes` | **0** | **385/385** 通过 | 同上 |
| 9 | `npm run verify:offline` | **0** | PASS（externalUrls 0、nonLoopback 0、keyHits 0、authLeaks 0；99 个方言标识符按既定口径排除） | 同上 |
| 10 | `npm run test:export` | **0** | 64/64 报告、166 事实；round-trip 5086、mismatch 0；Markdown 1816、missing 0；report hashes 65/65、evidence hashes 64/64 | 同上 |
| 11 | `npm test` | **0** | **12/12 套件退出码 0**（含 report 12、ui 11、oracle 45） | 同上（运行后 `evidence/tests/t012/` 的两份日志已用 `git checkout` 恢复） |

## 2. P1-01 — 清零

原缺口：`run-combo.ts` 把 `analysis.json` 先写成 T008 分类器副本，注释只写“overwritten later by the Oracle's --verify run”，但没有任何已提交脚本执行该后置步骤；一次新鲜矩阵重跑会悄悄把 64 组 `analysis.json` 写回成分类器副本，随后 `test:export` 静默产出 64 组 `providerBodyCanonicalSha256` 为 `null` 的报告（F-T012-01）。

复审核实（代码逐行读过，不只看修复报告）：

- `scripts/t009/run-matrix.mjs`：64 组合跑完后自动执行 `python3 oracle/python/oracle.py --verify fixtures/ evidence/clients/captures/`；用正则取 `CANONICAL_SHA256=`，无该行即 Oracle 失败；`summary.oracleRefresh = { ok, canonicalSha256 }`；`summary.pass = 全部组合达预期 && oracleOk`——Oracle 失败即矩阵失败（退出 1），即使 64 组合全部达预期；Oracle 步骤在有组合失败时仍执行，使留下的证据始终是 Oracle 输出。
- `scripts/t009/run-client.mjs`：同样串联 Oracle 刷新（同一缺口：单客户端冒烟运行也会把触及捕获目录的 `analysis.json` 写回成分类器副本）；Oracle 失败即运行失败（退出 1）。
- `scripts/t008/verify-oracle-agreement.mjs`：扩展为同时核对两集（S0 集 `evidence/s0/captures/` 与新鲜 T009 集 `evidence/clients/captures/`），每集各跑一次 Oracle `--verify` 再逐事实比对（分类 / multiplicity / clean-golden 各 166/166、canonical body hash 64/64、全集 canonical hash）；任一集不一致即退出 1。报告 JSON 改为 `sets: [s0, t009]` 结构；复审员 grep 核实无任何脚本解析旧结构（只有该脚本自身读写该文件）。
- `src/adapters/run-combo.ts`：复审员核对 `git diff e4c738a..HEAD`——仅两处注释改写（补写执行主体为 run-matrix.mjs / run-client.mjs，失败即整轮失败），无语义改动。

复审员独立实测：

- 单组合实测（§1 第 3 项）：Cline DC-001 重跑约 11 秒，MEETS-EXPECTATION，Oracle 刷新自动执行，set hash 与基线逐字符相同；刷新后 `analysis.json` 逐字节不变。证明链路是流程自身保证，不靠手工补跑。
- 两次完整矩阵重跑日志（修复会话留下，复审员逐行核对尾部）：FIX-P1-01（412 秒）与 FIX-P1-02（459 秒）均为 64/64 meet expectation、64/64 linkable、分类 PRESERVED 108 / MISSING 56 / CONFLICTED 2、Oracle refresh OK、set hash `77b309d7…ee4b`。
- 已提交 `evidence/clients/matrix-summary.json`：`oracleRefresh: { ok: true, canonicalSha256: 77b309d7…ee4b }`，`pass: true`，64 组合。
- `verify:release` 第 9 项 `matrix-analysis-is-oracle-output`：**64/64**（复审员在干净树上重跑，见 §1 第 1 项）。
- `verify:oracle-agreement` 两集 PASS（§1 第 2 项）；`test:export` 重跑后 `providerBodyCanonicalSha256` 为 null 的报告 0 组，F-T012-01 原始症状未复现；`verify:report-hashes` 385/385。

## 3. P1-02 — 清零

原缺口：固定假 Key 的字面值写进全部 128 份 envelope 的 `redaction.note`，以及 S0 的 32 份未脱敏 `cline-providers.json` 配置快照，违反 `redact.ts` 开头的明文合同（该值不得以明文出现在日志或报告中）。

复审核实（代码逐项读过，证据独立重算）：

- 代码修复（8 个文件，均经复审员核对 diff）：
  - `src/capture/capture-envelope.ts`（第 69 行）：`summarizeRedaction` 的 note 改为“Authorization and other credential headers are redacted in the mock log; the only key used is the fixed dummy key (value redacted); no real keys, accounts or user paths are recorded.”——保留“已脱敏”语义，与 `redact.ts` 的 note 写法一致。
  - `scripts/s0/run-matrix.mjs`：内联 `buildEnvelope` 的 note 改为对应表述；第 225 行 `cline-providers.json` 原样复制改为脱敏写出（`redactConfigText`，`apiKey` 值为 `"<REDACTED>"`）。
  - `scripts/s0/common.mjs`：新增 `redactConfigText`；`assembleMinimalLoopLog` 的 `# fake_key:` 头行改为 `# fake_key: <REDACTED> (fixed dummy value, not a real credential)`。
  - `scripts/s0/run-cline.mjs`、`scripts/probe/probe-clients.mjs`：配置快照复制改为脱敏写出；`summary.json` 的 `fakeKey` 字段值改为 `"<REDACTED>"`。
  - `src/adapters/common.ts`、`scripts/t009/verify-offline.mjs`：两处为泄漏开脱的旧注释已修正。
  - `tests/capture/capture-envelope.test.mjs`：既有“redaction summary never contains a secret value”测试增加新 note 措辞断言（回归防护）。
- **独立 grep（复审员自己跑，不采信修复报告的计数）**：以 `src/capture/redact.ts` 的 `FAKE_KEY` 常量为检测值（仅作计数，字面值未写入本报告或任何文件），扫描 `evidence/` 全部 **2,395 个文件 → 0 个文件 / 0 处**。`verify:release` 的 `evidence-no-dummy-key-literal` 检查同样 PASS（0 个文件）。
- S0 的 32 份 `cline-providers.json`：复审员逐份 grep，`apiKey` 值 32/32 均为 `"<REDACTED>"`。
- Envelope note 措辞均匀性（脚本重生成的旁证，非手工改证据）：新鲜矩阵 64/64 同一措辞、S0 集 64/64 同一措辞（与新鲜矩阵措辞不同，对应两条代码路径）、T004 集 4/4 同新鲜矩阵措辞；三组内无任何措辞变体。
- 证据重生成路径：两次完整矩阵重跑日志（§2）、S0 矩阵重跑日志、T004 直通重跑日志均在 `evidence/review/logs/`；修复报告称 28 个无生成脚本的文件用一次性脚本原地脱敏（`/tmp/p1-02-redact-pass.mjs`，未提交；用项目自有检测常量做字面值专属替换、`.json` 改后解析校验）——复审员核对该 28 文件清单与改前/改后计数日志（35 处 → 0 处），处理方式与报告一致；因无重生成路径，原地处理是唯一可行做法，接受。
- Hash 链未破坏：`canonicalEnvelopeHash` 的输入清单（`capture-envelope.ts` 注释原文）只含 redacted header names 等稳定字段，**不含 `note`**；实证为两集全集 hash 仍为 `77b309d7…ee4b`（§1 第 2、4 项）与 `hash:replay` 100/100；S0 envelope 本来就没有 `canonicalSha256` 字段（复审员核对 `evidence/s0/captures/cline-DC-001/envelope.json` 的键清单确认），属既有形状，非本次回归。

## 4. P1-03 — 清零

原缺口：仓库根目录无 `LICENSE`、无 `THIRD_PARTY_NOTICES.md`、无 `README.md`，违反 PROJECT_BOOK §9.2（工作区结构要求含三份文件）与 §11.3（项目自身建议 Apache-2.0；T001 建立依赖许可证清单，T013 独立复核）。

复审核实（全部独立重算）：

- **LICENSE**：11,357 字节，SHA-256 `c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4`——复审员对 P017 FrameShift 的 `LICENSE`（`~/workspace/p017-frameshift/LICENSE`）同样算哈希，**逐字节相同**；Apache License 2.0 全文，附录保留标准模板占位写法（未擅自填持有人名，与 P017 一致）。
- **THIRD_PARTY_NOTICES.md**：复审员从 `package-lock.json` 独立重算——`packages` 对象中 `node_modules/` 条目 **243 个**，每个均有 `license` 字段（0 缺失）；分布 **MIT 219、ISC 13、Apache-2.0 6、BSD-3-Clause 3、CC-BY-4.0 1、BSD-2-Clause 1**，与修复报告逐项一致；无 GPL / LGPL / AGPL / 专有许可证。逐包核对清单正文：243 个包的名称 + 版本**全部**出现在文档中（0 缺失，表格数据行 243 行）。
- 抽查 8 个已安装包（版本 + 许可证三方一致：lockfile vs 已安装 `package.json` vs 清单）：@modelcontextprotocol/sdk 1.32.2 MIT、react 19.3.1 MIT、react-dom 19.3.1 MIT、typescript 5.9.3 Apache-2.0、@playwright/test 1.65.0 Apache-2.0、caniuse-lite 1.0.30001823 CC-BY-4.0、vite 7.3.7 MIT、vitest 4.1.12 MIT——**8/8 一致**。50 个未安装包均为 lockfile 标记 optional 的平台包（esbuild / rollup 各平台二进制与 fsevents），复审员核对已安装数：**193 个已安装 / 50 个未安装且全部 optional**——与 README 的“193 个包（另有 50 个可选平台包）”逐字一致。
- **README.md**：复审员全文读过，引用数字与命令逐项与仓库内已验证证据核对——S0 结果（64/64、Cline 80/81、Goose 25/81、166 事实分类 108/56/2、canonical SHA 全文、hash:replay 100/100、Oracle 166/166、golden 45/45、变异 4×2/2）与 `evidence/s0/S0_REPORT.md` 一致；客户端版本 Cline 3.0.74 / Goose 1.57.0 与 T001 基线一致；技术栈版本（Node v24.22.1、`package.json` engines `>=24`、react 19.3.1、vite 7.3.7、vitest 4.1.12、@playwright/test 1.65.0）与 lockfile 一致；`npm run serve:dashboard` 即 `node dist/api/main.js --port 8123`（与 `package.json` 一致）；验收命令表所列 8 条命令在 `package.json` 中全部存在；目录结构与 PROJECT_BOOK §9.2 一致；诚实说明四条与 S0 报告原文要点一致；许可证节（Apache-2.0、243 个包、无 GPL/LGPL/AGPL/专有）与本节重算一致。
- `verify:release` 的 `license-present` 与 `third-party-notices-present` 两项：**PASS**（§1 第 1 项）。

## 5. 新 P0/P1 扫描 — 0 项

- 自原审提交（`e4c738a`）以来的 diff（`src/`、`oracle/`、`scripts/`、`tests/`）：仅 **12 个文件**，全部落在三份修复报告声明的范围内——P1-01（`run-matrix.mjs`、`run-client.mjs`、`verify-oracle-agreement.mjs`、`run-combo.ts` 仅注释）、P1-02（`capture-envelope.ts` 1 行、`scripts/s0/` 4 处、`probe-clients.mjs`、两处注释、`capture-envelope.test.mjs` 断言）、P1-03（0 个代码文件）。`oracle/python/oracle.py`、`fact-matcher.ts`、`classify.ts`、`canonicalize.ts`、`mock-llm/server.ts`、`api/`、`ui/` **零改动**。
- 回归（复审员亲自运行，见 §1）：`npm test` 12/12 套件退出码 0；`fixtures:validate` 32/32×5；Oracle golden 45/45；mutations 8/8；`verify:report-hashes` 385/385；`verify:offline` PASS；`test:export` PASS（5086/0、1816/0、65/65、64/64）；`hash:replay` 100/100；`verify:oracle-agreement` 两集 PASS；`verify:release` 9/9。T012 全量门禁仍通过。
- 复审员自己的运行未留脏树：单组合实测改动的证据已恢复、`npm test` 改动两份日志已恢复；最终 `git status` 干净（除本报告与 §1 的 3 份新日志文件外）。

## 6. P2 — 15 项（原审 13 项全部未变 + 复审新发现 2 项）

原审 13 项逐项复核（代码未动、数字未变）：

| 编号 | 状态 | 复核证据 |
|---|---|---|
| P2-01 `decodes()` 丢弃声明路径候选 | 未变 | `fact-matcher.ts`、`classify.ts` 自原审零改动；mutations 8/8、clean 166/166、Oracle 对照 166/166，补偿仍有效 |
| P2-02 `carriedValue` 携带整条镜像串 | 未变 | 同上，代码零改动 |
| P2-03 Oracle 与分类器 fact schema 漂移 | 未变 | 复审员重比 `cline-DC-001`：Oracle fact 仍缺 `evidence`、`conflictOrigin`、`sourceConflict`、`sourcePaths` 四字段；`representation` 仍为 Oracle `"json"` vs 分类器 `"text"`；分类、multiplicity、`observedValues` 一致 |
| P2-04 原始证据保留绝对路径 | 未变 | 新鲜矩阵证据中 `/home/hatch` 仍为 **512 处**，与原审计数逐字相同 |
| P2-05 入口无 JSON 深度/数组长度 guard | 未变 | `mock-llm/server.ts`、`api/server.ts` 零改动 |
| P2-06 Mock `redactHeaders` 只脱敏 Authorization | 未变 | 同上，零改动；224 条 mock-log 记录仍全为 `"<REDACTED>"` |
| P2-07 `CaptureStore` 校验只被测试使用 | 未变 | `capture-store.ts` 零改动 |
| P2-08 `pkill -f 'cline-hub-daemon'` | 未变 | `adapters/common.ts` 除一处注释外零改动 |
| P2-09 `envBase` 继承全部父进程环境变量 | 未变 | 同上 |
| P2-10 规范化白名单 N1–N6 | 未变 | `canonicalize.ts`、`oracle.py` 零改动；全集 hash 两次运行相同 |
| P2-11 `test-e2e.mjs` 残留未使用 `extMatch` | 未变 | 仍在第 24、27 行（`void extMatch;`） |
| P2-12 goose-DC-023 与 goose-DC-031 共用 config hash | 未变 | 说明仍在 `evidence/clients/client-versions.json:128`（注：原审报告误引位置为 `matrix-summary.json`，说明本身完好；本次矩阵两组 hash 已不同，属运行偶然） |
| P2-13 `verify:offline:full` 重写已跟踪的 `offline-report.json` | 未变 | `verify-offline-full.mjs:166` 仍无条件 `writeFileSync` |

复审新发现（分级说明，均不阻断发布）：

### N-01（P2）— `fixtures/mutations/` 的 8 份 envelope 仍含假 Key 字面值

- **位置**：`fixtures/mutations/MUT-*/envelope.json`（8 份，每份 1 处，均位于 `redaction.note`，为旧 note 措辞）。
- **定级理由**：P2 而非 P1——P1-02 的合同范围是证据、日志与报告（原审计数与修复范围均以 `evidence/` 为界，复审员的独立 grep 也以 `evidence/` 为界：0 处）；这 8 份是 mutation 测试的输入 fixture，不是证据、日志或报告；所含值是固定假值、无真实凭证；`test:mutations` 8/8 仍通过（note 文本不参与断言）。但同一字符串仍以明文存在于被跟踪的测试数据中，与脱敏精神不符，建议在 T014 或后续任务中把 8 份 fixture 的 note 改为与修复后一致的措辞（只改 note 文本，不动其他字段）。
- **诚实说明**：复审员未修复（只复审不修复）；该问题是复审员把 grep 范围扩大到 `evidence/` 之外才发现的，原审与三份修复报告均未提及。

### N-02（P2）— `tmp/` 暂存目录残留未脱敏的 provider 配置

- **位置**：`tmp/matrix-*/`、`tmp/probe-*/`、`tmp/s0-*/`、`tmp/t009-*/` 下的 `cline/data/settings/providers.json`（2026-11-07–08 各轮矩阵运行残留，约 200 余份，各含 1 处假 Key 字面值）。
- **定级理由**：P2 而非 P1——`tmp/` 在 `.gitignore` 首行，不被跟踪、不在 `evidence/` 内、不进入发布冻结包（T014 的 source.zip 按跟踪文件打包）；所含值是固定假值。但它们是未脱敏的 provider 配置明文躺在磁盘上，建议 T014 冻结前删除 `tmp/matrix-*`、`tmp/probe-*`、`tmp/s0-*`、`tmp/t009-*` 并确认冻结清单排除 `tmp/`。

## 7. 诚实说明

- 复审员没有重跑完整 64 组合矩阵（约 7 分钟；两份修复会话的完整重跑日志已核对，见 §2）；链路证明来自单组合实测 + 代码逐行核对 + 两份完整日志 + 两集 Oracle 对照。单组合实测改动的证据已恢复，工作树干净。
- `verify:release` 在日志采集批中曾出现 8/9：唯一失败项 `git-worktree-clean` 是因为当时正在写入的日志文件自身未跟踪——自指伪影，非代码/证据问题；有效的 9/9 是干净树上的运行（§1 第 1 项），提交后应再重跑一次确认。
- 复审员没有调用任何外部模型服务；全部工作在 VM 本地完成（读代码 + 跑本地命令）。
- FIX-P1-02 的 28 个无生成脚本文件是原地脱敏而非重生成（见 §3）；复审员核对了清单与计数，接受该做法。
- 本报告未压下任何发现的问题；修复由另派任务执行（N-01、N-02 均只记录，不修）。

## 8. 提交与复核记录

- 本次复审的改动文件（应只有以下两类）：
  - `evidence/review/re-review.md`（本报告）
  - `evidence/review/logs/re-review-verify-release.log`、`re-review-oracle-agreement.log`、`re-review-regression.log`（3 份复审验收日志）
- 提交消息：`T013 re-review: PASS (P0 0 / P1 0 / P2 15)`
- 提交后应重跑 `npm run verify:release`（输出写 /tmp，不入树）确认 9/9；若通过，T013 即告完成，可进入 T014。
