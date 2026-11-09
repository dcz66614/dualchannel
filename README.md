# DualChannel 双通道镜 (P018)

> MCP 工具结果与实际模型输入的字段完整性验证。
> **状态：`S0 PASS`（T001–T003，2026-11-08：fixtures 32/32，Oracle 166/166，canonical SHA `77b309d7…ee4b`，hash:replay 100/100）+ T004–T014 已完成；T013 独立审查 P0 0 / P1 3 / P2 13，FIX-P1-01 / FIX-P1-02 已通过，FIX-P1-03（补 LICENSE / THIRD_PARTY_NOTICES.md / 本文件）完成后 `verify:release` 9/9。**
> **用户价值状态：`USER_VALUE_NOT_MEASURED`**
> **真人参与者：0（全程零真人）**

权威规格：`PROJECT_BOOK.md v1.0.0` / `IMPLEMENTATION_PLAN.md v1.0.0`
（规格文件不在本仓库内，见 Drive `agent project auto/P018-dualchannel/00_spec/`）。

## 这是什么

MCP 客户端收到工具结果后，真正发给模型的是什么？DualChannel 用三条本地通道
同时取证，再逐字段路径比对：

1. **本地 MCP 测试服务器**——在工具结果里植入 canary 字段（32 个 fixtures，覆盖
   文本 / 嵌套 JSON / 图片占位 / 结构化结果 / 错误响应）；
2. **本地 JSON-RPC 代理**——原样记录服务器返回的工具结果（pass-through，不改字节）；
3. **本地 Mock LLM 端点**——捕获客户端最终提交的模型请求（Provider request body）。

比对发现四类异常：字段**丢失**（loss）、**重复**（duplication）、**改写**（rewriting）、
**矛盾**（contradiction）。每个异常都带字段路径、原值、证据文件与独立 Python
Reference Oracle 的对照结论。

非目标：不是通用 MCP 一致性测试、不是 Inspector 式结果展示、不调用任何真实模型
或网络服务、不读取真实用户会话。产品运行时完全离线（只绑 `127.0.0.1`）。

## 实测结果（S0，2026-11-08）

| 指标 | 实测 |
|---|---|
| 组合矩阵 | 32 fixtures × 2 客户端 = 64 组合，64/64 完整 |
| 字段保留（81 个必需事实 / 客户端） | Cline 80/81（98.8%）；Goose 25/81（30.9%） |
| 166 个事实分类 | PRESERVED 108 / MISSING 56 / DUPLICATED 0 / REWRITTEN 0 / CONFLICTED 2 |
| Goose 的 56 个 MISSING | 全部是 structuredContent / image / 结构化错误载荷（其工具消息只带 content 文本） |
| DC-025 源码冲突 | 两个客户端均为 CONFLICTED |
| Canonical SHA-256 | `77b309d7dd9288e18b35e9fd8ddda64a42e2fc7adfee06a093d8d3267466ee4b`（三次独立矩阵运行完全一致） |
| 重复哈希 | `hash:replay` 100/100 一致 |
| Oracle 对照 | 166/166 一致；golden 测试 45/45；变异四类各 2/2 |

客户端版本（T001 实测）：Cline CLI 3.0.74、Goose CLI 1.57.0。两者均不登录、
不接真实 API，只连本地 Mock LLM。

## 技术栈（T001 冻结）

| 层 | 技术 | 版本（见 lockfile） |
|---|---|---|
| 语言 / 运行时 | TypeScript 5.x + Node.js | Node v24.22.1（本 VM 实测；`package.json` 要求 `>=24`） |
| Oracle | Python 3.12 标准库 | Python 3.12.3（`python3`） |
| MCP 协议 | @modelcontextprotocol/sdk | 1.32.2 |
| UI | React 19.x + Vite | react / react-dom 19.3.1，vite 7.3.7 |
| 测试 | Vitest + Playwright | vitest 4.1.12，@playwright/test 1.65.0 |
| 本地存储 | SQLite（报告导出）/ JSON 证据 | — |

## 目录结构（项目书 §9.2）

```text
p018-dualchannel/
├── README.md                   # 本文件（运行指南）
├── LICENSE                     # Apache-2.0（项目书 §11.3 建议）
├── THIRD_PARTY_NOTICES.md      # 依赖许可证清单（243 个包，lockfile 逐项核对）
├── package.json / package-lock.json
├── src/                        # proxy / mcp-fixture / mock-llm / capture /
│                               # analysis / adapters/{cline,goose} / api / ui
├── fixtures/                   # DC-001…DC-032 + mutations/
├── oracle/python/              # 独立 Python Reference Oracle
├── scripts/                    # s0 / t004…t013 各任务脚本
├── tests/                      # proxy / capture / analysis / e2e
└── evidence/                   # s0 / clients / tests / review / offline / …
```

## 快速开始

```bash
npm ci            # 按 lockfile 安装 193 个包（linux-x64；另有 50 个可选平台包）
npm run build     # tsc + vite build，产物在 gitignored 的 dist/
```

本地 Dashboard（只绑 loopback）：

```bash
npm run serve:dashboard   # node dist/api/main.js --port 8123
# 打开 http://127.0.0.1:8123
```

完整客户端矩阵（需另行安装 Cline CLI 与 Goose CLI，约 8 分钟，全部走本地 Mock）：

```bash
npm run test:client-matrix   # 64 组合；随后用 Oracle 对照
npm run verify:oracle-agreement
```

## 关键验收命令

| 命令 | 说明 |
|---|---|
| `npm run verify:release` | T013 发布门禁：git 状态、源码树 hash、构建、脱敏扫描、许可证文件、矩阵分析须为 Oracle 输出（9/9 通过） |
| `npm run test:client-matrix` | 新鲜 64 组合矩阵 |
| `npm run test:s0:matrix` | S0 64 组合矩阵（32 fixtures） |
| `npm run verify:oracle-agreement` | 两集 Oracle 对照（各 166/166） |
| `npm run hash:replay -- --runs 100` | 100 次重复运行哈希一致 |
| `npm run verify:offline` | S0 离线检查（外网请求 0） |
| `npm run verify:report-hashes` | 报告哈希 385/385 |
| `python3 oracle/python/oracle_tests.py` | Oracle golden 测试 45/45 |

## 证据

- S0 定稿报告：`evidence/s0/S0_REPORT.md`（9/9 门禁、诚实说明全文）
- 独立审查报告：`evidence/review/independent-review.md`（T013：P0 0 / P1 3 / P2 13）
- 修复报告：`evidence/review/FIX_T013_P1-01_REPORT.md`、`FIX_T013_P1-02_REPORT.md`、
  `FIX_T013_P1-03_REPORT.md`
- 捕获证据：`evidence/clients/captures/`（64 组合，每组 envelope / provider-request /
  analysis.json 三件套）

## 诚实说明（S0 报告原文要点）

- 冻结的 32 个 fixtures 中**没有 EXPECTED_CLIENT_HANDLED 案例**——两个客户端都会把
  协议错误转发给模型，所以 DC-029/030/032 的处置在冻结前已修正为 MODEL_VISIBLE；
  该类别只有 Oracle golden 测试（1 个人工案例）+ 处置规则覆盖。
- DC-032 是**模拟超时**（3000ms 有界服务器延迟 → -32000），不是墙钟超时。
- Canonical hash 规范化是白名单规则（N1–N6）：未来客户端版本若注入新的易变字段，
  hash 会变化并暴露问题，需审计追加编号规则。
- Windows / macOS 未测试；USER_VALUE_NOT_MEASURED（未做真实用户价值测量）。

## 许可证

本项目采用 **Apache License 2.0**（见根目录 `LICENSE`）。
第三方依赖的许可证清单见 `THIRD_PARTY_NOTICES.md`（243 个包，版本与许可证
均按 `package-lock.json` 逐项核对，无 GPL / LGPL / AGPL / 专有许可证）。
