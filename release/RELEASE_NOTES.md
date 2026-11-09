# P018 DualChannel 双通道镜 — Release Notes

- 版本：`0.1.0`（`package.json`）
- 冻结 commit：`149a7fe78b24e271db29fc392df88cd20c9d36e7`
- 冻结日期：2026-11-08（UTC）
- 发布状态：冻结候选，等待 ChatGPT 在 P018 立项对话内独立终审
  （FINAL_VERDICT: PASS / FAIL / EVIDENCE_INCOMPLETE）。本发布不等于已验收。
- 用户价值状态：`USER_VALUE_NOT_MEASURED`
- 真人参与者：0

## 构建方式

- 源码包 `P018-dualchannel-source.zip`：从冻结 commit 的 `git ls-tree -r`
  逐文件取 blob 构建，ZIP 内前缀 `P018-dualchannel-source/`；条目按路径排序，
  时间戳统一为冻结 commit 时间（2026-11-08 04:14:00 UTC），可从同一 commit
  逐字节复现。排除：`.git`、`node_modules/`、`dist/`（构建产物，另见 dist.zip）、
  `tmp/`、`__pycache__/`、`test-results/`、`release/` 自身（完整清单见 `source-manifest.csv`
  顶部说明）。
- 构建包 `P018-dualchannel-dist.zip`：冻结 commit 上 `npm run build`（tsc + Vite）
  的 `dist/` 全量（28 个文件），ZIP 内前缀 `P018-dualchannel-dist/`。
  本地运行：`npm run serve:dashboard`（即 `node dist/api/main.js --port 8123`，仅绑定 loopback）。
- 校验：`python3 scripts/t014/verify-freeze.py`（须退出码 0；解压两包到临时目录，
  逐文件核对 SHA-256 与冻结 commit / 当前 `dist/` 构建一致，并核对
  `SHA256SUMS.txt` 与 `source-manifest.csv`）与 `npm run verify:release`（9/9）。

## 关键结果

- S0（2026-11-08 ~00:10 GMT，9/9）：fixtures 32/32、Oracle 166/166、
  canonical SHA-256 `77b309d7dd9288e18b35e9fd8ddda64a42e2fc7adfee06a093d8d3267466ee4b`、
  hash:replay 100/100、oracle_tests 45/45、变异 4×2/2、verify:offline PASS。
  字段保留率：Cline 80/81（98.8%）、Goose 25/81（30.9%，56 项 MISSING 均为
  structuredContent / image / structured-error 载荷）；DC-025 在两侧均为 CONFLICTED；
  两客户端均把 JSON-RPC 协议错误转发给模型。
- T012 全量门禁：`npm test` 12/12 套件退出码 0；矩阵 64/64；Oracle 两集对照 PASS；
  报告哈希 385/385；性能与离线门禁通过。
- T013：独立评审 P0 0 / P1 3 / P2 13，NOT PASS；三项 P1 全部修复并经复审逐项重跑清零；
  复审 PASS（2026-11-08 ~04:07 GMT，P0 0 / P1 0 / P2 15，commit `1de76a3`）。
  复审员独立重跑：oracle-agreement 两集 PASS、evidence/ 2,395 文件 grep 假 key 字面值 0 处、
  LICENSE 哈希与 P017 逐字节相同、全部回归套件通过。

## 已知限制（P2，15 项，均不阻断发布）

- P2-01 `decodes()` 丢弃声明路径候选；P2-02 `carriedValue` 携带整条镜像串；
  P2-03 Oracle 与分类器 fact schema 漂移（缺 `evidence` 等四字段，`representation` 为
  `"json"` vs `"text"`）；P2-04 原始证据保留绝对路径（`/home/hatch` 512 处）；
  P2-05 入口无 JSON 深度/数组长度 guard；P2-06 Mock `redactHeaders` 只脱敏 Authorization；
  P2-07 `CaptureStore` 校验只被测试使用；P2-08 `pkill -f 'cline-hub-daemon'`；
  P2-09 `envBase` 继承全部父进程环境变量；P2-10 规范化白名单 N1–N6；
  P2-11 `test-e2e.mjs` 残留未使用 `extMatch`；P2-12 goose-DC-023 与 goose-DC-031
  共用 config hash（说明在 `evidence/clients/client-versions.json:128`）；
  P2-13 `verify:offline:full` 重写已跟踪的 `offline-report.json`。
- N-01（复审新发现，已在 T014 冻结前修复）：`fixtures/mutations/` 的 8 份 envelope 的
  `redaction.note` 曾含假 key 字面值；已改为与修复后一致的脱敏措辞（只改 note 文本，
  其他字段不动）；`fixtures:validate` 32/32×5 与 `test:mutations` 8/8 修复后重跑通过，
  canonical hash 仍为 `77b309d7…ee4b`。
- N-02（复审新发现，已在 T014 冻结前处理）：`tmp/` 下约 200 余份未脱敏 provider 配置
  （4,977 个暂存文件，含 253 份 `providers.json`）已删除；`tmp/` 在 `.gitignore` 首行，
  不进入冻结清单与源码包；删除后 `tmp/` 仅余 `api-runs/`（0 份 `providers.json`，无假 key 字面值）。

## 诚实说明

- 32 个冻结 fixture 中没有 EXPECTED_CLIENT_HANDLED 案例（两客户端均把协议错误转发给模型，
  故该类别只有 Oracle golden 测试覆盖）；DC-032 是模拟超时（3000ms 有界延迟），非墙钟超时；
  规范化是白名单（N1–N6），新客户端版本注入新易变字段会改变哈希并暴露问题。
- 证据中保留绝对路径（见 P2-04）；Mock 日志的 Authorization 值全部为 `"<REDACTED>"`。
- Windows / macOS 未测试；浏览器版本未盘点（T001 不涉 UI）。
- 许可证：Apache-2.0；依赖清单 `THIRD_PARTY_NOTICES.md`（243 个包，lockfile 核对，
  无 GPL / LGPL / AGPL / 专有许可证）。
