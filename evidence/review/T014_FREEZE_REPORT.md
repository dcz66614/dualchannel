# P018 DualChannel — T014 冻结报告（T014_FREEZE_REPORT）

- 冻结员：T014 冻结会话（全新会话，未参与 T001–T013 施工与复审；只做冻结打包与验证）
- 冻结日期：2026-11-08（UTC 约 04:07–04:35）
- 依据：`~/workspace/P018_PROJECT_BOOK.md` v1.0.0、`~/workspace/P018_IMPLEMENTATION_PLAN.md`
  （§T014、§12 发布冻结、§13 发布清单）、T013 复审报告 `evidence/review/re-review.md`
  （T013 = PASS，P0 0 / P1 0 / P2 15，commit `1de76a3`）
- 真人参与者：0；用户价值：USER_VALUE_NOT_MEASURED
- 本报告正文不含假 key 字面值（检测常量只出现在源码 `src/capture/redact.ts` 与测试中，
  不出现在任何证据或报告里）

## 结论

**T014 = 冻结完成。** 源码包与构建包已从冻结 commit 重建并逐文件哈希验证；
`verify:release` 在干净发布树上 **9/9**；`scripts/t014/verify-freeze.py` **4/4 检查全部通过**。
发布状态为冻结候选，等待 ChatGPT 在 P018 立项对话内独立终审（本冻结不等于已验收）。

## 提交

| 提交 | 哈希 | 说明 |
|---|---|---|
| 冻结 commit | `149a7fe78b24e271db29fc392df88cd20c9d36e7` | N-01 修复（8 份 mutation envelope 的 note 改措辞）；N-02 的 tmp/ 清理不入版（gitignored） |
| 发布 commit | `7cff15ed625d6095724ad01f55ee72455df27201` | `release/` 全部 9 件产物 + `scripts/t014/verify-freeze.py` |
| 本报告 commit | （随 T014 最终 commit 入版；见 git log） | 本报告 `evidence/review/T014_FREEZE_REPORT.md` |

冻结后工作树干净（`git status` 无输出）。

## 冻结哈希

| 产物 | SHA-256 | 文件数 | 字节数 |
|---|---|---|---|
| `release/P018-dualchannel-source.zip` | `1527fe550137c7d91e228b76747fc138f96a98c94d6532141307b19b7e399386` | 2573 | 3,878,220 |
| `release/P018-dualchannel-dist.zip` | `ddc3411b22861d1b2b5ac4ce55be3f84b23e2d873d59e54667f1dd67467f1b38` | 28 | 165,440 |

- `release/source-manifest.csv`：2573 行（逐文件：相对路径、字节数、SHA-256），与源码包逐项一致。
- `release/SHA256SUMS.txt`：9 条（源码包、构建包、`package-lock.json`、`source-manifest.csv`、
  `RELEASE_NOTES.md`、`REVIEW_INDEX.md`、`REVIEW_PACK_01.md`、`REVIEW_PACK_02.md`、`commit.txt`），
  全部与磁盘文件一致；不含自身条目。
- `release/commit.txt`：冻结 commit 全哈希 `149a7fe78b24e271db29fc392df88cd20c9d36e7`。
- `release/REVIEW_INDEX.md`：166 个源码/配置文件（28,421 行），逐项列出行数、大小、SHA-256、
  任务归属、测试覆盖与对应 Review Pack；`evidence/`（2,399 个文件）、`00_spec/`（3 个文件）、
  `README.md`、`LICENSE`、`THIRD_PARTY_NOTICES.md`、`.gitignore` 不在索引内，
  但全部在源码包与 `source-manifest.csv` 中。
- `release/REVIEW_PACK_01.md`（99 个文件）+ `REVIEW_PACK_02.md`（67 个文件 +
  发布验证脚本 `scripts/t014/verify-freeze.py`）：两包合起来覆盖全部 166 个索引文件的全文。
- 源码包构建：从冻结 commit 的 `git ls-tree -r` 逐文件取 blob，前缀 `P018-dualchannel-source/`，
  条目按路径排序，时间戳统一为冻结 commit 时间（2026-11-08 04:14:00 UTC），可从同一 commit 逐字节复现。
- 构建包构建：冻结 commit 上 `npm run build`（tsc + Vite）的 `dist/` 全量，
  前缀 `P018-dualchannel-dist/`；本地运行 `npm run serve:dashboard`
  （`node dist/api/main.js --port 8123`，仅绑定 loopback）。

## 验收（冻结员亲自运行）

| # | 命令 | 退出码 | 结果 |
|---|---|---|---|
| 1 | `python3 scripts/t014/verify-freeze.py` | 0 | 4/4 检查通过：源码包 2573 文件与冻结 commit 逐字节一致；manifest 2573 行与源码包逐项一致；SHA256SUMS 9 条与磁盘一致；构建包 28 文件与当前 `dist/` 逐字节一致 |
| 2 | `npm run verify:release`（发布 commit 后，干净树） | 0 | **9/9**：git-head、git-worktree-clean、source-tree-hash（167 个源码/配置跟踪文件）、build、evidence-no-dummy-key-literal（0 文件）、mock-log-authorization-redacted（224 行全 `<REDACTED>`）、license-present、third-party-notices-present、matrix-analysis-is-oracle-output（64/64） |
| 3 | `npm run fixtures:validate`（N-01 修复后） | 0 | s0 32/32、ajv-schema 32/32、manifest 32/32、hashes 32/32、mutations 8/8 |
| 4 | `npm run test:mutations`（N-01 修复后） | 0 | 8/8 检出（DROP/DUPLICATE/REWRITE/CONFLICT 各 2/2） |
| 5 | `npm run hash:replay -- --runs 100`（N-01 修复后） | 0 | 100/100 一致，canonical hash `77b309d7dd9288e18b35e9fd8ddda64a42e2fc7adfee06a093d8d3267466ee4b` 不变 |
| 6 | `npm run verify:oracle-agreement`（N-01 修复后） | 0 | s0 PASS / t009 PASS |
| 7 | `git status --porcelain`（冻结 commit、发布 commit、本报告 commit 后） | 0 | 均干净 |

注：第 2 项在发布 commit 前也跑过一次：8/9，唯一失败项 `git-worktree-clean` 是因为当时
`release/` 与 `scripts/t014/` 尚未入版（未跟踪）——预期内的自指现象，非代码/证据问题；
有效的 9/9 是干净发布树上的运行（日志见 `/tmp/t014-verify-release-post.log`）。

## N-01 的处理（已修复，非登记）

- 问题：`fixtures/mutations/` 的 8 份 `envelope.json` 的 `redaction.note` 仍含假 key 字面值
  （旧措辞，每份 1 处），与脱敏精神不符；复审定级 P2（mutation 测试输入 fixture，
  不在 P1-02 的证据/日志/报告合同范围内；note 文本不参与断言）。
- 处理：冻结前改掉——8 份文件的 note 文本改为与 P1-02 修复后一致的措辞
  （`src/capture/capture-envelope.ts` 第 69 行的 note 写法），只改 note 文本，其他字段不动。
  替换用项目自有检测常量（`src/capture/redact.ts` 的 `FAKE_KEY`）做字面值专属替换，
  改后逐份 JSON 解析校验通过。
- 验证：`fixtures/` 内假 key 字面值 0 处；`fixtures:validate` 与 `test:mutations` 修复后重跑通过
  （见上表第 3、4 项）；`hash:replay` 100/100 且 canonical hash 不变（第 5 项）；
  `fixtures/mutations` 的 mutationHash 均由 `provider-request.json` 重算，与 note 无关，
  不受本次改动影响。
- 未选择“登记不改”的原因：note 文本不参与任何断言与哈希，改动零风险，且与 P1-02 已修复的
  128 份证据 envelope 措辞统一；留着明文假值在被跟踪的测试数据里没有收益。

## N-02 的处理（已删除）

- 问题：`tmp/` 暂存目录残留约 200 余份未脱敏 provider 配置（各轮矩阵运行残留，
  各含 1 处假 key 字面值）；复审定级 P2（`tmp/` 在 `.gitignore` 首行，不被跟踪、
  不在 `evidence/` 内、不进入发布冻结包）。
- 处理：冻结前删除 `tmp/matrix-*`、`tmp/probe-*`、`tmp/s0-*`、`tmp/t009-*`——
  共 **4,977 个文件**，其中 `providers.json` **253 份**。
- 验证：删除后 `tmp/` 仅余 `api-runs/`（0 份 `providers.json`，假 key 字面值 0 处，
  系 API 运行日志，非 provider 配置）；`tmp/` 全目录假 key 字面值 0 处；
  `.gitignore` 首行即 `tmp/`；源码包按 `git ls-tree` 打包，`tmp/` 不在冻结清单内
  （source.zip 文件数 2573 与冻结 commit 跟踪文件数一致，无 tmp/ 条目）。

## 诚实说明

- T014 没有重跑完整 64 组合矩阵（约 7 分钟客户端实测）；冻结证据沿用 T009 / FIX-P1-01 /
  FIX-P1-02 的完整矩阵重跑日志与复审员的单组合实测；N-01 修复后重跑的门禁
  （fixtures:validate、test:mutations、hash:replay、verify:oracle-agreement）均为本地确定性命令。
- `scripts/t014/verify-freeze.py` 随发布 commit 入版，不在冻结 commit 内（与 P017 的
  `scripts/verify_release.py` 做法一致）；其 SHA-256（`4150932c…ed082`）已记入 REVIEW_INDEX 与
  REVIEW_PACK_02，生成后又因一处路径修正（`parent.parent` → `parent.parent.parent`）
  与一处 manifest 表头跳过而改过两版，最终版已重新生成全部 release 产物并复核一致。
- 未碰 Drive、GitHub；未给 Sam 发消息；未改规格文件（`00_spec/` 与
  `~/workspace/P018_PROJECT_BOOK.md`、`~/workspace/P018_IMPLEMENTATION_PLAN.md` 均未动）；
  未修任何其他 P2（P2-01–P2-13 原样保留，见 RELEASE_NOTES.md）。
- 32 个冻结 fixture 中没有 EXPECTED_CLIENT_HANDLED 案例；DC-032 是模拟超时（3000ms 有界延迟），
  非墙钟超时；规范化是白名单（N1–N6）；证据中保留绝对路径（`/home/hatch` 512 处，P2-04）；
  Windows / macOS 未测试；USER_VALUE_NOT_MEASURED；0 真人。
- 冻结后下一步：Muse 在 P018 立项对话提交 REVIEW_INDEX、REVIEW_PACK、32 fixtures 与 mutation suite、
  独立 Oracle、两客户端 64 组合日志、离线日志、100 次 hash、source/dist hashes 与本报告，
  由 ChatGPT 独立终审。
