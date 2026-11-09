# FIX-T013-P1-03 修复报告 — 许可证与发布文件补齐（LICENSE、THIRD_PARTY_NOTICES.md、README.md）

- 修复员：FIX-T013-P1-03 修复会话（全新会话，未参与 T001–T013 施工与审查）
- 修复对象：P1-03（T013 独立审查报告 §3，`evidence/review/independent-review.md`）
- Base commit：`f89733c`（FIX-P1-02 通过后，工作树干净；`verify:release` 7/9）
- 日期：2026-11-08（UTC 约 03:44–04:05）
- 范围：只加三份文件（`LICENSE`、`THIRD_PARTY_NOTICES.md`、`README.md`）+ 本报告；不改任何已有文件，不碰 P1-01 / P1-02 相关内容，不碰 GitHub、Drive、MEMORY.md、规格文件，未给 Sam 发消息，未调用任何外部模型
- 本报告正文不含任何密钥字面值

## 1. 缺口（P1-03 复述）

仓库根目录无 `LICENSE`、无 `THIRD_PARTY_NOTICES.md`、无 `README.md`
（审查员 `find` 排除 `node_modules` 后 0 行；`git ls-files | grep -i "license\|readme\|third"` 0 行）。
违反 PROJECT_BOOK §9.2（工作区结构要求含三份文件）、§11.3（项目自身建议 Apache-2.0；
“T001 建立依赖许可证清单，T013 独立复核”）、IMPLEMENTATION_PLAN §13 发布清单
（要求 README、运行指南与依赖许可证清单）。

## 2. 许可证核对方法（全部可复算，不编造）

### 2.1 项目自身许可证：LICENSE（Apache-2.0）

- 按 PROJECT_BOOK §11.3 建议取 Apache License 2.0（2004 年 1 月版）全文。
- 文本来源：直接复制 P017 FrameShift 的 `LICENSE`（同一工厂、同一许可证建议），
  逐字节相同：SHA-256 `c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4`
  （两文件哈希一致，11,357 字节）。附录保留标准模板的
  `Copyright [yyyy] [name of copyright owner]` 占位写法，与 P017 一致，未擅自填入持有人名。
- 交叉核对：`node_modules/@playwright/test/LICENSE` 是同一 Apache-2.0 文本加
  Playwright 版权行（11,601 字节），正文条款一致，进一步确认文本无误。

### 2.2 依赖许可证清单：THIRD_PARTY_NOTICES.md（243 个包，逐项核对）

核对脚本（未提交，方法可复现；结果如下）：

1. **lockfile 全量读取**：`package-lock.json`（lockfileVersion 3）的 `packages` 对象中
   `node_modules/` 下条目 **243 个**，每个条目均有 `license` 字段（**0 个缺失**）。
2. **已安装包逐项对照**：本机（linux-x64）`node_modules/` 中存在 **193** 个包；
   逐个读取其 `package.json` 的 `license` 与 `version` 字段，与 lockfile 对照——
   **许可证不一致 0 处，版本不一致 0 处**。
3. **未安装包**：**50 个**均在 lockfile 中标记为 optional，全部是 esbuild / rollup
   各平台二进制与 `fsevents`（非 linux-x64 平台包）；其许可证按 lockfile 字段逐项列入，
   表中标注“否（可选平台包）”，不谎称已安装。
4. **生成方式**：表格由脚本直接从 lockfile 生成（`/tmp/gen-notices.mjs`，未提交），
   非手打 243 行，避免转录错误；生成后抽查 6 项（见 §2.3）全部与 lockfile 一致。

许可证分布（243 个包合计）：**MIT 219、ISC 13、Apache-2.0 6、BSD-3-Clause 3、
CC-BY-4.0 1、BSD-2-Clause 1**。无 GPL / LGPL / AGPL / 专有许可证。

### 2.3 抽查（6 项，逐项与 lockfile 比对）

| 包 | 锁定版本 | 许可证 | 核对 |
|---|---|---|---|
| @modelcontextprotocol/sdk（直接） | 1.32.2 | MIT | lockfile 与已安装 `package.json` 一致 |
| react / react-dom（直接） | 19.3.1 | MIT | 同上 |
| typescript（直接） | 5.9.3 | Apache-2.0 | 同上 |
| @playwright/test（直接） | 1.65.0 | Apache-2.0 | 同上 |
| caniuse-lite（传递，唯一 CC-BY-4.0） | 1.0.30001823 | CC-BY-4.0 | lockfile 一致；为浏览器兼容性数据文件 |
| fsevents（可选平台包，未安装） | 2.3.3 | MIT | lockfile 一致；表中标注未安装 |

11 个直接依赖（`package.json` 锁定）全部核对：MCP SDK 1.32.2 MIT、react 19.3.1 MIT、
react-dom 19.3.1 MIT、@playwright/test 1.65.0 Apache-2.0、@types/node 24.10.1 MIT、
@types/react 19.3.0 MIT、@types/react-dom 19.3.0 MIT、@vitejs/plugin-react 5.2.0 MIT、
typescript 5.9.3 Apache-2.0、vite 7.3.7 MIT、vitest 4.1.12 MIT。
24 个非 MIT 包已在报告中点名（§2.2 分布 + 本节抽查；完整 243 行见清单本身）。

### 2.4 README.md 事实核对

README 中引用的数字与命令均取自已验证的仓库内证据，非现编：

- S0 结果（64/64、Cline 80/81、Goose 25/81、166 事实分类、canonical SHA
  `77b309d7…ee4b`、hash:replay 100/100、Oracle 45/45、变异 4×2/2）——
  `evidence/s0/S0_REPORT.md`。
- 客户端版本 Cline 3.0.74 / Goose 1.57.0、Node v24.22.1、Python 3.12.3——
  `evidence/s0/client-capability-matrix.md` 与 S0 报告。
- Dashboard 入口 `node dist/api/main.js --port 8123`、仅绑 127.0.0.1——
  `evidence/tests/t010/T010_REPORT.md` 与 `package.json` 的 `serve:dashboard` 脚本。
- 验收命令表——`package.json` 的 `scripts` 逐项照录。
- 诚实说明四条（无 EXPECTED_CLIENT_HANDLED fixture、DC-032 模拟超时、规范化白名单
  N1–N6、Windows/macOS 未测试）——S0 报告原文要点。

## 3. 三份文件内容要点

| 文件 | 内容 |
|---|---|
| `LICENSE`（11,357 字节） | Apache License 2.0 全文，与 P017 的 LICENSE 逐字节相同（SHA 见 §2.1） |
| `THIRD_PARTY_NOTICES.md`（284 行） | §1：11 个直接依赖（版本 + 许可证 + 用途）；§2：232 个传递依赖完整清单（版本 + 许可证 + 本机是否已安装）；§3：许可证文本与归属说明（全文随包发布，不复制 243 份）；§4：非 npm 依赖（Python Oracle 零第三方依赖；Cline/Goose 为外部工具，不登记） |
| `README.md`（6,798 字节） | 项目说明（双通道取证原理 + 非目标）、S0 实测结果表、技术栈冻结表、目录结构（§9.2）、快速开始（`npm ci` / `npm run build` / Dashboard / 完整矩阵）、关键验收命令表、证据路径、诚实说明、许可证指引 |

未改动：任何已有文件（`git status` 提交前只显示 3 个新文件 + 本报告）。

## 4. `verify:release` 前后对比

| 时点 | 通过 | 失败项 |
|---|---|---|
| 修复前（基线，HEAD `f89733c`，工作树干净） | 7/9 | `license-present`、`third-party-notices-present` |
| 修复后、提交前 | 8/9 | 仅 `git-worktree-clean`（提交前预期：3 个新文件未提交） |
| 修复后、提交后（工作树干净时重跑） | **9/9** | 无 |

关键项：`license-present` FAIL → **PASS**；`third-party-notices-present` FAIL → **PASS**；
其余 7 项全程 PASS（`git-head`、`source-tree-hash` 166 文件、`build`、`evidence-no-dummy-key-literal`
0 文件、`mock-log-authorization-redacted` 224 行、`matrix-analysis-is-oracle-output` 64/64）。
提交后重跑退出码 0。日志：`/tmp/p1-03-verify-precommit.log`（提交前）、`/tmp/p1-03-verify-postcommit.log`（提交后）。

## 5. 回归

本次只新增 3 个文档文件 + 本报告，未改动任何源码、测试、fixtures、Oracle 或证据文件，
故无需重跑矩阵类回归。`verify:release` 自身已跑通 `npm run build`（tsc + vite build ok，
退出码 0），即构建回归已覆盖。`git status` 提交前确认：除 3 个新文件与本报告外，
工作树无其他改动；`source-tree-hash` 前后一致（`9dabc45e…dfdda`，166 文件）。

## 6. 诚实说明

1. THIRD_PARTY_NOTICES.md 的 243 行表格由脚本从 lockfile 生成——这是为避免手打转录错误，
   不是“模型推断许可证”；每个值都可在 lockfile 或已安装 `package.json` 中复算（§2.2）。
2. 50 个可选平台包的许可证只按 lockfile 字段登记，未在本机安装验证（对应平台才安装）；
   表中已明确标注，见 §2.2 第 3 点。
3. LICENSE 附录的版权占位符未填持有人名，与 P017 的做法一致；如需署名，由 T014 或 Sam 决定。
4. README 的状态句写明 FIX-P1-03 完成后 `verify:release` 9/9——以 §4 提交后重跑为准，
   非提前宣称。
