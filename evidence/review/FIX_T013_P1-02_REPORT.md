# FIX-T013-P1-02 修复报告 — 假 Key 字面值清零（envelope note + 配置快照）

- 修复员：FIX-T013-P1-02 修复会话（全新会话，未参与 T001–T013 施工与审查）
- 修复对象：P1-02（T013 独立审查报告 §3，`evidence/review/independent-review.md`）
- Base commit：`6beeaa2`（FIX-P1-01 通过 + 协调员亲自重跑验收，工作树干净）
- 日期：2026-11-08（UTC 约 03:15–04:35）
- 范围：只修 P1-02，不碰 P1-01 / P1-03 相关文件（LICENSE、THIRD_PARTY_NOTICES.md 均未动），不碰 GitHub、Drive、MEMORY.md、规格文件，未给 Sam 发消息，未调用任何外部模型
- 本报告正文不含该假 Key 的字面值（与修复目标一致：字面值只出现在源码检测常量中，不出现在任何证据或报告里）

## 1. 缺口（P1-02 复述）

固定假 Key 的字面值（即 `src/capture/redact.ts` 中 `FAKE_KEY` 常量所指的值）写进了证据文件，违反 `redact.ts` 开头的明文合同（该值“must never reach a log or a report in the clear”）。实际危害有限（固定假值、仅本地使用、无真实凭证），但系统性出现（每份 envelope 一处），故定 P1。

修复前计数（`grep -r` 全证据目录，文件数 / 出现次数）：**192 个文件 / 199 处**。

| 分布 | 文件数 | 出现次数 | 写入点 |
|---|---:|---:|---|
| `evidence/clients/captures/*/envelope.json`（新鲜矩阵，`redaction.note`） | 64 | 64 | `src/capture/capture-envelope.ts` `summarizeRedaction`（第 69 行） |
| `evidence/s0/captures/*/envelope.json`（S0 集，`redaction.note`） | 64 | 64 | `scripts/s0/run-matrix.mjs` 内联 `buildEnvelope`（第 180 行，**不走** `capture-envelope.ts`） |
| `evidence/tests/t004/pass-through/*/envelope.json`（`redaction.note`） | 4 | 4 | 同 `capture-envelope.ts`（`verify-pass-through.mjs` 调用它） |
| `evidence/s0/captures/*/cline-providers.json`（未脱敏配置快照） | 32 | 32 | `scripts/s0/run-matrix.mjs` 第 225 行原样 `copyFileSync` |
| 历史 probe / S0 单跑快照与摘要（`probe-runs` 8 份 + `s0-runs` 9 份） | 17 | 17 | `scripts/probe/probe-clients.mjs`、`scripts/s0/run-cline.mjs` 原样复制 + `summary.json` 的 `fakeKey` 字段 |
| 其余单个文件（见 §4） | 11 | 18 | 手写文档 / 叙述性报告 / 样例配置（无生成脚本） |
| **合计** | **192** | **199** | |

注：审查报告原文称 191 个文件（审查对象 commit 时），提交本报告后为 192 个——多出的 1 个是审查报告自身正文（5 处）。本次修复前实测仍为 192 / 199，与 FIX-P1-01 报告一致。

## 2. 代码修复（8 个文件，全部是“不再产生字面值”）

1. **`src/capture/capture-envelope.ts`（第 69 行）** — `summarizeRedaction` 的 note 改为：
   “Authorization and other credential headers are redacted in the mock log; the only key used is the fixed dummy key (value redacted); no real keys, accounts or user paths are recorded.”
   保留“已脱敏”语义，与 `redact.ts` 的 note 写法一致。同一文件其余各处无类似字面值拼写（全文仅此一处）；调用方 `src/adapters/run-combo.ts` 无自有 note 文本。
2. **`scripts/s0/run-matrix.mjs`** — 两个修复点：(a) 内联 `buildEnvelope` 的 note 改为与上条对应的表述（“Authorization headers are redacted in the mock log; … the fixed dummy key (value redacted); …”）；(b) 第 225 行 `cline-providers.json` 原样复制改为脱敏写出（读入 → `redactConfigText` → 写出，文件名不变，字段结构与 `baseUrl` 保留，`apiKey` 值为 `<REDACTED>`，仿照 T009 的 `cline-providers.redacted.json` 做法）。
3. **`scripts/s0/common.mjs`** — 新增 `redactConfigText`（与 `src/adapters/cline/index.ts` 的同名函数相同的 split/join 脱敏）；`assembleMinimalLoopLog` 的 `# fake_key:` 头行改为 `# fake_key: <REDACTED> (fixed dummy value, not a real credential)`。此一处同时修复未来 `run-cline` / `run-goose` 产出的 `minimal-loop-*.log`。
4. **`scripts/s0/run-cline.mjs`** — `s0-runs` 的 `cline-providers.json` 复制改为 `redactConfigText` 脱敏写出（import 自 `common.mjs`）。
5. **`scripts/probe/probe-clients.mjs`** — `probe-runs` 的 `cline-providers.json` 复制改为脱敏写出（同文件内 split/join）；`summary.json` 的 `fakeKey` 字段值由原字面值改为 `"<REDACTED>"`。
6. **`src/adapters/common.ts`** — 修正一处已过时的注释：旧注释称该假 Key“never appears in evidence except as the literal fixed value in code/docs”，与修复后的合同矛盾；改为“value redacted in all evidence, logs and reports; it appears literally only in source code as the detection constant (redact.ts contract)”。
7. **`scripts/t009/verify-offline.mjs`** — 修正一处为泄漏开脱的注释（旧注释称字面值“may appear literally in code-adjacent notes”）；改为字面值不得出现在证据中、由 `verify:release` 的 `evidence-no-dummy-key-literal` 检查强制执行。
8. **`tests/capture/capture-envelope.test.mjs`** — 在既有“redaction summary never contains a secret value”测试中增加断言，把新 note 的完整措辞钉死（回归防护；断言文本本身不含字面值）。

未改动：`src/capture/redact.ts`（其 note 本来就不含字面值；其 `FAKE_KEY` 检测常量是源码中允许的用法）、`src/analysis/report.ts`（其 `DUMMY_KEY` 常量只用于 `assertNoSensitiveContent` 拒收含字面值的报告输入，本身不写出字面值）、`src/mock-llm/server.ts` 与各适配器的运行时传 key 逻辑（真实调用仍需把固定假值传给本地 Mock，证据侧已脱敏）。

## 3. 证据重生成（已提交脚本，无手工改证据凑数）

| 步骤 | 命令 | 退出码 | 结果 |
|---|---:|---:|---|
| 新鲜矩阵 | `npm run test:client-matrix` | 0 | 64/64 meet expectation；64/64 linkable；分类 PRESERVED 108 / MISSING 56 / CONFLICTED 2；链式 Oracle 刷新 OK，`CANONICAL_SHA256=77b309d7…ee4b`（与基线逐字符相同）；墙钟 459s；日志 `fix-t013-p1-02-matrix.log` |
| S0 矩阵 | `npm run test:s0:matrix` | 0 | 64/64 linkable；32 份 `cline-providers.json` 均为脱敏写出；墙钟约 498s；日志 `fix-t013-p1-02-s0-matrix.log` |
| T004 直通 | `npm run verify:pass-through` | 0 | 4/4 linkable；32/32 checks；golden PASS（direct/proxy SHA 均为 `31f9b07d…`，与 T004 基线相同）；日志 `fix-t013-p1-02-pass-through.log` |
| Oracle 对照（两集） | `npm run verify:oracle-agreement` | 0 | s0 PASS / t009 PASS；每集分类 166/166、multiplicity 166/166、clean-golden 166/166、canonical body hash 64/64；两集全集 hash 均为 `77b309d7…ee4b`；S0 集的 64 份 `analysis.json` 由本步骤的 Oracle `--verify` 重新生成（S0 矩阵清空捕获目录后所必需）；日志 `fix-t013-p1-02-oracle-agreement.log` |

重生成覆盖：132 份 envelope + 32 份 S0 配置快照 = **164 个文件 / 164 处**。重生成后 grep：新鲜矩阵 0 处、S0 集 0 处、T004 集 0 处。

## 4. 其余 28 个文件的脚本化脱敏（无生成脚本可走，不得不原地处理）

以下 28 个文件（35 处）没有任何已提交脚本能重新生成：带时间戳的历史 probe / S0 单跑目录、T001 手写文档、叙述性报告、样例配置、审查报告自身正文。处理方式是**一次性脚本**（`/tmp/p1-02-redact-pass.mjs`，未提交；用项目自有脱敏常量 `dist/capture/redact.js` 的 `FAKE_KEY` 做字面值专属 split/join → `<REDACTED>`，除该字面值外不改动任何字节；逐文件打印改前/改后计数，`.json` 文件改后做解析校验）：

| 组 | 文件数 | 处数 |
|---|---:|---:|
| `evidence/s0/probe-runs/*/cline-providers.json` + `summary.json`（4 轮 × 2） | 8 | 8 |
| `evidence/s0/s0-runs/*/cline-providers.json`（9 轮） | 9 | 9 |
| `evidence/s0/minimal-loop-cline.log`、`minimal-loop-goose.log` | 2 | 2 |
| `evidence/s0/client-capability-matrix.md`、`cline-providers.example.json`、`goose-env.example.sh` | 3 | 3 |
| `evidence/environment/environment.md`（4 处）、`versions-frozen.md`（1 处） | 2 | 5 |
| `evidence/tests/t009/T009_REPORT.md`、`evidence/tests/t010/T010_REPORT.md` | 2 | 2 |
| `evidence/clients/client-versions.json`（手写文档，无脚本写出它——全仓库 grep 核实） | 1 | 1 |
| `evidence/review/independent-review.md`（审查报告自身：P1-02 节标题、严重度引文、复现步骤、§5 表格，共 5 处） | 1 | 5 |
| **合计** | **28** | **35** |

逐文件计数见日志 `evidence/review/logs/fix-t013-p1-02-redact-pass.log`（改前 35 → 改后 0；全部 `.json` 改后解析通过）。164（重生成）+ 35（脚本脱敏）= 199 处；164 + 28 = 192 个文件，与 §1 的修复前计数逐项对上。

诚实说明：这 28 个文件是原地脱敏，不是重生成——因为它们没有重生成路径。审查报告自身的 5 处是描述问题的正文措辞（含一句引用 `redact.ts` 合同原文的话），同样只替换了其中的字面值为 `<REDACTED>`，其余文字未动；这正是审查员在 §8 预见的自指情形（“多出的 1 个就是本报告自身”），不改它则门禁永远无法通过。

## 5. `verify:release` 前后对比

| 时点 | 通过 | 失败项 |
|---|---|---|
| 修复前（基线，HEAD `6beeaa2`，工作树干净） | 6/9 | 假 Key 字面值扫描（192 个文件）、`license-present`、`third-party-notices-present` |
| 修复后、提交前 | 6/9 | `git-worktree-clean`（提交前预期：本次改动未提交）、`license-present`、`third-party-notices-present` |
| 修复后、提交后（工作树干净时重跑，输出写 /tmp） | **7/9** | 仅 `license-present`、`third-party-notices-present`（P1-03，不在本修复范围） |

注：任务简报称提交后应为 8/9，实为误算——9 项检查减 2 项 P1-03 失败 = 7 项通过；通过项数以本次实测为准（基线 6/9 = 3 项失败，提交前 6/9 = 3 项失败，提交后 7/9 = 2 项失败，算术一致）。

关键项 `evidence-no-dummy-key-literal`：修复前 FAIL（192 个文件）→ 修复后 **PASS（0 个文件）**；`mock-log-authorization-redacted` 224 行全程 PASS；`matrix-analysis-is-oracle-output` 64/64 PASS。日志：`fix-t013-p1-02-verify-release-baseline.log`（基线）、`fix-t013-p1-02-verify-release-precommit.log`（提交前）。

## 6. 回归（全部自己运行，退出码 0）

| 命令 | 退出码 | 数字 |
|---|---|---:|
| `npm run build` | 0 | tsc + vite build ok |
| `npm run test:capture` | 0 | pass 33 / fail 0（含新增 note 措辞断言） |
| `npm run test:correlation` | 0 | pass 7 / fail 0 |
| `npm run test:redaction` | 0 | pass 10 / fail 0 |
| `npm run test:retention` | 0 | pass 7 / fail 0 |
| `npm run fixtures:validate` | 0 | s0 32/32、ajv-schema 32/32、manifest 32/32、hashes 32/32、mutations 8/8 |
| `npm run verify:oracle-agreement`（两集） | 0 | 见 §3：s0 PASS / t009 PASS，166/166 × 3、64/64 |
| `npm run test:export` | 0 | round-trip 字段比对 5086、mismatch 0；Markdown 覆盖 1816、missing 0；report hashes 65/65、evidence hashes 64/64 |
| `npm run verify:report-hashes` | 0 | 385/385 通过 |
| `python3 oracle/python/oracle_tests.py` | 0 | golden tests 45/45 |
| `npm run verify:offline`（S0，附加） | 0 | externalUrls 0、nonLoopback 0、keyHits 0、authLeaks 0 |
| `npm run verify:pass-through`（T004，§3） | 0 | 4/4 linkable、32/32 checks、golden PASS |

## 7. Envelope hash 链（P1-02 修复不得破坏它）

- **note 不进 canonical hash**：`canonicalEnvelopeHash` 的输入清单（见 `capture-envelope.ts`）只含 `redactedHeaders`，不含 `note`。实证：对 HEAD 上的 4 组 envelope（cline-DC-001、goose-DC-025、cline-DC-029、goose-DC-032），用已构建的 `canonicalEnvelopeHash` 重算，旧 note 与新 note 下结果逐字符相同，且与 envelope 内记录的 `canonicalSha256` 一致（4/4）。日志 `fix-t013-p1-02-hash-proof.log`。
- **原始 hash 抽查**：同 4 组、在两集（新鲜矩阵 + S0）共 8 组，用已构建的 `checkEnvelopeHashes` 从文件重算 mcp-request / mcp-response / provider-request 三个原始 hash：**8/8 通过**；新鲜矩阵集的 `canonicalSha256` 存储值与重算值 4/4 一致；新 note 全部干净。日志 `fix-t013-p1-02-hash-spotcheck.log`。
- **S0 envelope 的既有形状（非本次回归）**：S0 内联 builder 从不写 `canonicalSha256` 字段（HEAD 上的 S0 envelope 同样没有；其 `mcpTrace` 也不含 `rawRequestSha256`），故 S0 集的 canonical 比对为不适用（N/A），原始 hash 重算仍 4/4 通过。本次未改 S0 envelope 结构——那是 P1-02 范围外的 schema 议题。

## 8. 诚实说明

- Goose 的原始 body hash 逐轮漂移（已知行为，非本次引入）：64 份 Goose `analysis.json`（两集各 32）各改 exactly 1 行，仅 `providerBodySha256`（Goose 每次运行向 Provider body 注入墙钟时间戳）；`providerBodyCanonicalSha256` 与两集全集 hash（`77b309d7…ee4b`）均未变；32 份 Cline `analysis.json` 字节完全相同。`analysis.json` diff 中除 `providerBodySha256` 外无其他改动行（0 行）。与 FIX-P1-01 记录的现象一致。
- 两次矩阵重跑均为完整 64 组合（无抽查、无 `--only`），合计墙钟约 957s；期间无手工 Oracle 步骤（新鲜矩阵的 Oracle 刷新由 FIX-P1-01 串联的流程自动执行；S0 集的 Oracle 输出由 `verify:oracle-agreement` 自动刷新）。
- 本次新增的 `evidence/review/logs/` 日志在提交前已逐个 grep 核实不含字面值；本报告正文同样不含字面值（grep 全证据目录最终结果 0 处已包含本报告）。
- 剩余 `verify:release` 2 项失败全部对应 P1-03（LICENSE、THIRD_PARTY_NOTICES.md 缺失），不在本次范围，须由另派任务处理。

## 9. 提交与改动清单

- 提交消息：`FIX-T013-P1-02: remove dummy-key literal from envelope notes + redacted config snapshots`
- 代码 / 测试（8 个文件）：`src/capture/capture-envelope.ts`、`scripts/s0/run-matrix.mjs`、`scripts/s0/common.mjs`、`scripts/s0/run-cline.mjs`、`scripts/probe/probe-clients.mjs`、`scripts/t009/verify-offline.mjs`、`src/adapters/common.ts`（注释）、`tests/capture/capture-envelope.test.mjs`（断言）
- 再生证据：128 份 envelope（新鲜矩阵 64 + S0 64）、32 份 S0 `cline-providers.json`、4 份 T004 envelope、两集 `analysis.json`（Oracle 输出）、`matrix-summary.json`（两集）、T011 导出报告（`evidence/tests/t011/`，102 个文件）、T008 对照报告、T004 直通报告
- 脚本脱敏（§4）：28 个文件
- 本报告 + 11 份 `evidence/review/logs/fix-t013-p1-02-*.log` 日志
