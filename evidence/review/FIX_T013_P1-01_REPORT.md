# FIX-T013-P1-01 修复报告 — Oracle 刷新接入矩阵流程

- 修复员：FIX-T013-P1-01 修复会话（全新会话，未参与 T001–T013 施工与审查）
- 修复对象：P1-01（T013 独立审查报告 §3，`evidence/review/independent-review.md`）
- Base commit：`e4171a3`（T013 审查提交，工作树干净）
- 日期：2026-11-08（UTC 约 03:00–03:30）
- 范围：只修 P1-01，不碰 P1-02 / P1-03 相关文件（脱敏 note、LICENSE 等均未动）

## 1. 缺口（P1-01 复述）

`src/adapters/run-combo.ts` 每个组合先把 `analysis.json` 写成 T008 分类器副本，
注释只写“overwritten later by the Oracle's --verify run”，但没有任何已提交脚本执行
该后置步骤：`scripts/t009/run-matrix.mjs` 与 `run-client.mjs` 全文无 Oracle 调用，
`scripts/t008/verify-oracle-agreement.mjs` 第 1 步只对 S0 集（`evidence/s0/captures/`）
跑 Oracle `--verify`，不对新鲜矩阵集（`evidence/clients/captures/`）跑。
当前已提交证据本身是好的（64/64 组均为 Oracle 输出），缺口是潜伏的流程缺口：
任何一次 `npm run test:client-matrix` 重跑都会悄悄把 64 组 `analysis.json` 写回成
分类器副本，直到有人手工补跑 Oracle `--verify`；随后 `npm run test:export` 会
静默产出 64 组 `providerBodyCanonicalSha256` 为 `null` 的报告（F-T012-01 原始症状），
而 `verify:report-hashes` 只复算报告自洽性，仍会通过，无法发现。

## 2. 修复方案（任务首选方案）

让流程自愈合：只跑已提交脚本就必然得到 Oracle 输出的 `analysis.json`。
分类器、Oracle、fixtures 的语义均未改动。

1. **`scripts/t009/run-matrix.mjs`** — 64 组合跑完后自动执行
   `python3 oracle/python/oracle.py --verify fixtures/ evidence/clients/captures/`。
   Oracle 只读捕获、只写各捕获的 `analysis.json`，不改其他文件。
   Oracle 步骤失败（非 0 退出或输出中无 `CANONICAL_SHA256=`）即矩阵失败（退出 1），
   即使 64 组合全部 meet expectation；Oracle 步骤在有组合失败时仍执行，
   使留下的证据始终是 Oracle 输出。摘要 `matrix-summary.json` 新增
   `oracleRefresh: { ok, canonicalSha256 }` 字段。
2. **`scripts/t009/run-client.mjs`** — 同样串联 Oracle 刷新（同一缺口：
   单客户端冒烟运行也会把触及的捕获目录的 `analysis.json` 写回成分类器副本，
   破坏 64/64 Oracle 输出不变量）。Oracle 失败即运行失败。
3. **`scripts/t008/verify-oracle-agreement.mjs`** — 扩展为同时核对两集：
   S0 集（`evidence/s0/captures/`）与新鲜 T009 集（`evidence/clients/captures/`），
   每集各跑一次 Oracle `--verify` 再逐事实比对（分类 / multiplicity /
   clean-golden 各 166/166、canonical body hash 64/64、全集 canonical hash）。
   任一集不一致即退出 1。报告 `evidence/tests/t008/oracle-agreement.json`
   改为 `sets: [s0, t009]` 结构（每集保留原有字段）+ 顶层 `pass`；
   旧版只有 S0 一集，无其他脚本解析该 JSON（grep 核实只有报告正文引用），
   故结构调整无下游破坏。
4. **`src/adapters/run-combo.ts`** — 仅注释：两处“overwritten later by the
   Oracle's --verify run”补写执行主体（run-matrix.mjs / run-client.mjs 在组合
   跑完后执行，失败即整轮失败）。无语义改动。

未新增 package.json 脚本（无需新入口）；未改动 `scripts/t013/verify-release.mjs`
（其第 9 项 `matrix-analysis-is-oracle-output` 仍为回归 guard，本次修复后它必须通过，
且确实通过，见 §5）。

## 3. 矩阵重跑（完整 `npm run test:client-matrix`，约 7 分钟，无抽查）

- 命令：`npm run test:client-matrix`，退出码 **0**
- 日志：`evidence/review/logs/fix-t013-p1-01-matrix.log`
- 64/64 组合 meet expectation；64/64 linkable；事实 166
- 分类分布：PRESERVED 108 / MISSING 56 / CONFLICTED 2 / 其余 0
  （与 T012 基线一致）
- Cline 保留 80/81、Goose 保留 25/81（Oracle 输出行）
- 墙钟 412s（`wallMs` 411277）
- 链式 Oracle 刷新：**OK**，`captures: 64 facts: 166 prediction agreement: 166/166`，
  `CANONICAL_SHA256=77b309d7dd9288e18b35e9fd8ddda64a42e2fc7adfee06a093d8d3267466ee4b`
  （与 S0 基线逐字符相同）
- 全程无任何手工 Oracle 步骤：Oracle 刷新由 run-matrix.mjs 自身执行。

## 4. Oracle 输出核对（重跑后、零手工步骤）

- `verify:release` 第 9 项 `matrix-analysis-is-oracle-output`：**PASS，64/64**
  （`schemaVersion` 为 Oracle 的 `dualchannel.analysis.v1` 且含非空
  `providerBodyCanonicalSha256`）。
- 直接计数：64 组 `analysis.json` 中 `providerBodyCanonicalSha256` 缺失/为 null 者 **0/64**。
- `npm run verify:oracle-agreement`（两集），退出码 **0**，
  日志 `evidence/review/logs/fix-t013-p1-01-oracle-agreement.log`：
  - S0 集：分类 166/166、multiplicity 166/166、clean-golden 166/166、
    canonical body hash 64/64，全集 hash 与 Oracle 一致（`77b309d7…ee4b`），PASS
  - T009 集：分类 166/166、multiplicity 166/166、clean-golden 166/166、
    canonical body hash 64/64，全集 hash 与 Oracle 一致（`77b309d7…ee4b`），PASS
  - 总计：`overall: s0 PASS / t009 PASS — ALL SETS PASS`

## 5. `verify:release` 前后对比

| 时点 | 通过 | 失败项 |
|---|---|---|
| 修复前（审查提交后重跑，独立审查 §8） | 6/9 | 假 Key 字面值扫描（192 个文件）、`license-present`、`third-party-notices-present` |
| 修复后、提交前（本次） | 5/9 | 上述 3 项 + `git-worktree-clean`（提交前预期：457+ 个脏条目均为本次重跑的证据与代码改动） |
| 修复后、提交后首次重跑（本次，日志写入新建的 postcommit 日志文件） | 5/9 | 上述 3 项 + `git-worktree-clean`（仅因本次运行新建的日志文件自身当时未跟踪——自指伪影，非代码/证据问题） |
| 修复后、提交后工作树干净时重跑（本次） | 6/9 | 仅上述 3 项（全部对应 P1-02 / P1-03，与本修复无关） |

P1-01 相关项（`matrix-analysis-is-oracle-output`）修复前后均为 PASS，
但修复前靠的是“当前证据恰好是好的”，修复后靠的是矩阵流程自身保证——
本次 64 组合完整重跑后、零手工步骤即通过，就是证明。

## 6. Export / report-hashes（F-T012-01 原始症状复核）

- `npm run test:export`，退出码 **0**（日志 `fix-t013-p1-01-export.log`）：
  64/64 per-combo 报告、166 事实；round-trip 字段比对 5086、mismatch 0；
  Markdown 覆盖检查 1816、missing 0；report hashes 65/65、evidence hashes 64/64。
- `providerBodyCanonicalSha256` 为 null 的导出报告：**0**——66 个提及该字段的
  T011 JSON 文件中 null 出现 0 次；64 组 `analysis.json` 全部非空（见 §4）。
  F-T012-01 原始症状（64 组报告 hash 为 null）未复现。
- `npm run verify:report-hashes`，退出码 **0**：**385/385** 通过
  （日志 `fix-t013-p1-01-report-hashes.log`）。

## 7. 回归

| 命令 | 退出码 | 数字 |
|---|---|---:|
| `npm run build` | 0 | tsc + vite build ok |
| `npm run test:proxy` | 0 | pass 14 / fail 0 |
| `npm run test:capture` | 0 | pass 33 / fail 0 |
| `npm run fixtures:validate` | 0 | s0 32/32、ajv-schema 32/32、manifest 32/32、hashes 32/32、mutations 8/8 |
| `python3 oracle/python/oracle_tests.py` | 0 | golden tests 45/45 |

日志均在 `evidence/review/logs/fix-t013-p1-01-*.log`。

## 8. 提交

- 提交消息：`FIX-T013-P1-01: Oracle refresh chained into matrix flow`
- 提交后 `npm run verify:release` 首次重跑（日志
  `evidence/review/logs/fix-t013-p1-01-verify-release-postcommit.log`）：
  退出码 1，**5/9** 通过——第 4 项失败是 `git-worktree-clean`，仅因本次运行
  新建的日志文件自身当时未跟踪（自指伪影）；其余 3 项失败为 P1-02 / P1-03
  对应项。该日志文件已另行提交（`760e099`）。
- 提交后工作树干净时再次重跑 `npm run verify:release`（输出写 /tmp，未入树）：
  退出码 1，**6/9** 通过，仅失败 P1-02 / P1-03 对应 3 项（假 Key 字面值扫描、
  `license-present`、`third-party-notices-present`），工作树干净。
- 改动文件清单（`git show --stat`）：
  - 代码（4 个）：`scripts/t009/run-matrix.mjs`、`scripts/t009/run-client.mjs`、
    `scripts/t008/verify-oracle-agreement.mjs`、`src/adapters/run-combo.ts`（仅注释）
  - 再生证据：64 组捕获目录（`evidence/clients/captures/`）、
    `evidence/clients/matrix-summary.json`、`evidence/tests/t009/matrix-summary.json` +
    `matrix.log`、`evidence/tests/t008/oracle-agreement.json`、
    T011 导出报告与摘要（`evidence/tests/t011/`）
  - 本报告 + 10 份 `evidence/review/logs/fix-t013-p1-01-*.log` 日志

## 9. 诚实说明

- 本次矩阵重跑后，32 组 Goose `analysis.json` 有 1 行 diff：仅
  `providerBodySha256`（原始 body hash）变化，原因是 Goose 每次运行向 Provider
  body 注入墙钟时间戳；`providerBodyCanonicalSha256`（N1–N6 规范化后）与全集
  canonical hash 均未变，Cline 的 32 组 `analysis.json` 字节完全相同，
  `analysis-classifier.json` 64 组全部无 diff。这是已知的既定行为
  （原始 hash 刻意不进 canonical hash，T012 §11 / P2-10 已记录），不是回归。
- `verify:release` 仍为 6/9：剩余 3 项失败全部对应 P1-02（假 Key 字面值扫描，
  192 个文件，与审查提交后计数相同，本次新增文件 0 处）与 P1-03（LICENSE、
  THIRD_PARTY_NOTICES.md 缺失），不在本次修复范围内，须由另派任务处理。
- `verify:oracle-agreement` 的报告 JSON 结构由单集改为 `sets: [s0, t009]`；
  已 grep 核实无任何脚本解析旧结构，只有报告正文引用。
- 未碰 GitHub、Drive、MEMORY.md、规格文件，未给 Sam 发消息；全部工作在 VM 本地完成，
  未调用任何外部模型。
