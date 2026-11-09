# FIX-T009 — 修复报告：analysis-classifier.json 可复现落盘

状态：**FIX-T009 = 完成**。Base commit：`0132bc7`（T009 施工提交）。
日期：2026-11-08。真人参与者：0。用户价值：USER_VALUE_NOT_MEASURED。
全程在 VM 本地完成，未使用任何外部模型路线（WorkBuddy / Qoder 均未调用）。

## 缺口描述

T009 施工提交（0132bc7）含 64 个 `evidence/clients/captures/<client>-<fixtureId>/analysis-classifier.json`
（每组合一个，T008 生产分类器的逐事实输出），但仓库里没有任何已提交脚本生成这个文件：
`grep scripts/ src/ package.json` 均无 `analysis-classifier`。

实际流程是：

1. `npm run test:client-matrix` → `run-combo.ts` 跑 T008 分类器，把结果写进 `analysis.json`；
2. 施工员手工把 `analysis.json` 复制为 `analysis-classifier.json`；
3. `python3 oracle/python/oracle.py --verify …` 把 `analysis.json` 覆盖为 Oracle 自己的输出
  （`dualchannel.analysis.v1`）。

协调员重跑矩阵后工作树显示 64 个 `analysis-classifier.json` 全部被删除——因为
`run-matrix.mjs` 每组合先 `rm -rf` 捕获目录，而没有任何脚本会把分类器输出写回这个文件名。
换一台机器 / 重新跑矩阵无法复现这 64 份证据。**这是一个证据可复现性缺口，不是分类错误**：
分类本身两次运行完全一致（见下）。

## 修复方案

首选方案（已实施）：在 `src/adapters/run-combo.ts` 的分类落盘处，分类完成后把同一份
`classifyCapture` 输出以完全相同的序列化同时写两份文件：

- `analysis.json`（原有行为不变；之后仍会被 Oracle `--verify` 覆盖为 Oracle 输出）
- `analysis-classifier.json`（新增；Oracle 不碰这个文件名，分类器证据永久保留）

只加落盘逻辑与注释，未改动分类器、提取器、适配器、代理、捕获、fixtures、Oracle 的任何语义。
`test:client-matrix` 的流程、package.json 脚本均未改动——只跑 `npm run test:client-matrix`
就能得到这 64 个文件，不靠手工步骤。`test:client:cline` / `test:client:goose` 冒烟同样受益
（共用 `runCombo`）。

## 矩阵重跑数字（修复后完整重跑，`npm run test:client-matrix`，退出码 0）

- 64/64 达 fixture 预期，64/64 linkable，耗时 385 秒（stamp `2026-11-08_01-15-18-238`）。
- 分类分布（166 个事实）：PRESERVED **108** / MISSING **56** / DUPLICATED 0 / REWRITTEN 0 /
  CONFLICTED **2** / EXPECTED_CLIENT_HANDLED 0 / CAPTURE_INCOMPLETE 0——与 T009 原报告逐数一致。
- `analysis-classifier.json` 生成：**64/64**。
- Oracle `--verify`（`fixtures/ evidence/clients/captures/`，退出码 0）：64 捕获、166 facts、
  预测一致 **166/166**；保留率 Cline 80/81、Goose 25/81；
  `CANONICAL_SHA256=77b309d7dd9288e18b35e9fd8ddda64a42e2fc7adfee06a093d8d3267466ee4b`——
  与 S0 / T009 完全相同。

## 64 文件核对结果

核对脚本：`/tmp/fix-t009-check.mjs`（临时脚本，未提交；逐组合读文件比对）。

| 核对项 | 结果 |
|---|---|
| `analysis-classifier.json` 存在 | 64/64 |
| 与同一目录 Oracle `analysis.json`（Oracle `--verify` 覆盖后）逐事实 classification 一致 | **166/166** |
| 与同一目录 Oracle `analysis.json` 逐事实 multiplicity 一致 | **166/166** |
| 与 HEAD（0132bc7）已提交的 64 份文件逐事实 classification 一致 | **166/166** |
| 与 HEAD 逐事实 multiplicity 一致 | **166/166** |
| 与 HEAD 逐字节相同的文件 | **64/64** |
| 矩阵刚跑完、Oracle 覆盖前，`analysis-classifier.json` 与 `analysis.json` 逐字节相同 | **64/64** |

即：修复后单次 `npm run test:client-matrix` 重新生成的 64 份文件，与施工员手工复制提交的
64 份文件逐字节完全相同——手工步骤已被等价的提交内脚本取代，证据可复现性缺口已闭合。

## 回归（全部退出码 0）

| 命令 | 结果 |
|---|---|
| `npm run build` | 0 |
| `npm run test:proxy` | 0（14 pass / 0 fail） |
| `npm run test:capture` | 0（33 pass / 0 fail） |
| `npm run fixtures:validate` | 0（32/32） |
| `npm run verify:oracle-agreement`（S0 集） | 0（分类 166/166、multiplicity 166/166、clean-golden 166/166、body hash 64/64，set hash 与 Oracle 一致 `77b309d7…ee4b`） |
| `python3 oracle/python/oracle_tests.py` | 0（45 passed / 0 failed） |
| `npm run verify:t009:offline`（附加） | 0（externalUrls=0、nonLoopbackRemotes=0、keyHits=0、authLeaks=0；96 个 json-schema.org 方言标识符排除，与 T009 同口径） |

## 改动文件

- `src/adapters/run-combo.ts`（唯一代码改动：+27/−2 行，落盘 `analysis-classifier.json` + 注释）
- 本报告 `evidence/tests/t009/FIX_T009_REPORT.md`
- 重新生成的矩阵证据：`evidence/clients/captures/`（448 个文件改动，均为重跑产生的易变内容：
  runId、时间戳、端口、日志；0 个删除）、`evidence/clients/matrix-summary.json`、
  `evidence/tests/t009/matrix-summary.json`、`matrix.log`、`client-cline-summary.json`、
  `client-goose-summary.json`
- 未改动：`evidence/tests/t009/oracle-verify.log`、`evidence/tests/t008/oracle-agreement.json`
  （重跑内容逐字节相同，属确定性输出）；64 个 `analysis-classifier.json` 与 HEAD 逐字节相同，
  本身不在本次提交的 diff 中——这正是修复正确的证明。

## 诚实说明

1. 本次提交的捕获证据来自修复后的一次完整矩阵重跑（01:15–01:22 GMT），不是对协调员重跑
   产物的挑选或拼凑；`analysis-classifier.json` 由新代码在矩阵运行中直接写出。
2. `analysis.json` 与 `analysis-classifier.json` 在 Oracle 覆盖前逐字节相同，之后分道扬镳
   （前者为 Oracle 输出，后者为分类器输出）——这是 T009 既有设计，本修复只是把手工复制
   变成了脚本行为。
3. 未碰 GitHub、Drive、MEMORY.md、规格文件；未给 Sam 发消息。
