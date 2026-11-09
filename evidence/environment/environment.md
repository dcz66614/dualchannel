# P018 T001 — 环境与版本证据

任务：T001 环境与客户端能力探测（S0 前置硬门的一部分）。
执行时间：2026-11-07 20:42–21:41 GMT。真人参与者：0。
本文件记录实测环境、安装来源、隔离配置路径与每次关键命令的输出/退出码。

## 1. 精确版本（实测，见 §5 命令记录）

| 组件 | 精确版本 | 命令 |
|---|---|---|
| Node.js | v24.22.1 | `node --version` |
| npm | 10.9.4 | `npm --version` |
| Python | 3.12.3（仅 `python3`；见 §2） | `python3 --version` |
| Git | 2.43.0 | `git --version` |
| Cline CLI | 3.0.74 | `cline --version` |
| Goose CLI | 1.57.0（`goose --version` 输出为 ` 1.57.0`，前导空格为原样） | `goose --version` |

冻结清单见 `versions-frozen.md`。客户端版本冻结后不自动更新。

## 2. 文档差异：本机没有裸 `python` 命令

- `python --version` → `bash: python: command not found`（退出码 127）。
- 规格 IMPLEMENTATION_PLAN §9 验收命令写的是 `python --version`；在本 VM 上等价命令是 `python3 --version`（Python 3.12.3）。
- T004+ 任务凡遇规格中的裸 `python` 命令，一律改用 `python3`；Oracle 脚本调用亦然。
- 其余规格命令（`node/npm/git/cline/goose --version`、`npm run probe:clients`）均可直接执行。

## 3. 安装来源（官方渠道，安装前已核验官方 README/文档）

### Cline CLI 3.0.74

- 官方来源：`github.com/cline/cline` 仓库 `apps/cli/README.md`（2026-11-07 实测读取），安装命令 `npm install -g cline`。
- 执行：`npm install -g cline`，退出码 0，53 秒，added 321 packages（有 deprecation 警告，无错误）。
- npm 校验：`npm view cline version` → `3.0.74`；tarball `https://registry.npmjs.org/cline/-/cline-3.0.74.tgz`。
- 落盘：`/home/hatch/.npm-global/lib/node_modules/cline`，可执行文件 `/home/hatch/.npm-global/bin/cline`。
- 注意：`~/.npm-global/bin` 不在 VM 默认 `PATH` 中，probe 脚本与手工命令均需显式加入 PATH（见 `scripts/probe/probe-clients.mjs` 的 `extraPath`）。
- 许可证：Apache-2.0（Cline 仓库声明）。

### Goose CLI 1.57.0

- 官方来源：Goose 官方安装文档（仓库已由 `block/goose` 迁移至 `aaif-goose/goose`，文档站为 `goose-docs.ai`；2026-11-07 实测读取 `aaif-goose/goose` 主分支 `documentation/docs/getting-started/providers.md` 与 `using-extensions.md`）。
- 安装命令（官方）：`curl -fsSL https://github.com/aaif-goose/goose/releases/download/stable/download_cli.sh | CONFIGURE=false bash`。
- 执行方式：先下载脚本到 `/tmp/goose-download_cli.sh` 审阅其头注释（确认支持 `CONFIGURE=false`、`GOOSE_BIN_DIR` 等变量）后再以 `CONFIGURE=false bash` 运行，退出码 0。
- 安装产物：`goose-x86_64-unknown-linux-gnu.tar.bz2`（stable 通道）→ `/home/hatch/.local/bin/goose`（208,210,048 字节）。
- 注意：`~/.local/bin` 不在 VM 默认 `PATH` 中，probe 脚本与手工命令均需显式加入 PATH。
- 许可证：Apache-2.0（Goose 项目声明）。

## 4. 隔离配置路径（未读取/改写任何用户日常配置）

- Cline：`cline auth` 与 `cline --yolo --json` 使用 `--config <隔离目录>/config --data-dir <隔离目录>/data`；MCP 设置文件路径通过官方文档记载的环境变量 `CLINE_MCP_SETTINGS_PATH` 覆盖到隔离目录（`cline mcp add` 子命令不接受 `--config`/`--data-dir`，实测均报 `unknown option`）。
  - 隔离根目录（每次 probe 运行新建）：`<项目>/tmp/probe-<runId>/cline/`（gitignored）。
  - Provider 配置落盘：`<隔离>/data/settings/providers.json`（`openai-compatible`，baseUrl 指向 127.0.0.1 Mock，假 key `<REDACTED>`）。
  - MCP 配置落盘：`<隔离>/data/settings/cline_mcp_settings.json`（stdio server `dualchannel-mock` → 本地 stub）。
- Goose：通过 `XDG_CONFIG_HOME` / `XDG_DATA_HOME` / `XDG_STATE_HOME` 指向隔离目录（`goose info` 实测确认三条路径均随 XDG 变量移动）；Provider 通过环境变量 `GOOSE_PROVIDER=openai`、`GOOSE_MODEL=dualchannel-deterministic-v1`、`OPENAI_API_KEY=<REDACTED>`、`OPENAI_HOST=http://127.0.0.1:<port>`（不带 `/v1`，见 §6）；MCP 通过 `goose run --no-profile --with-extension "dualchannel-mock:node <stub> --log <log>"` 传入，不写任何 config.yaml。
  - 隔离根目录（每次 probe 运行新建）：`<项目>/tmp/probe-<runId>/goose/`（gitignored）。
- 脱敏配置样例见 `evidence/s0/`（`cline-providers.example.json`、`cline-mcp-settings.example.json`、`goose-env.example.sh`），其中端口与绝对路径均为占位符。

### 隔离偏差记录（已清理，已恢复到 T001 前状态）

T001 开始前 `~/.cline`、`~/.config/goose`、`~/.local/share/goose` 均不存在。探测过程中两个客户端仍在默认家目录留下了**自身生成的运行时状态**（不含任何既有用户配置的读取或修改，当时也不存在此类配置）：

1. `~/.cline/`：`cline --version`/`--help`（未加隔离参数的早期手工命令）创建了 `cli-node-extra-ca-certs.pem`；Cline Hub daemon（见下）在 `~/.cline/data/db/` 写了 session/tasks/cron 等 sqlite 运行时库。`~/.cline` 下从未出现 `providers.json` 或 MCP 设置文件——Provider/MCP 配置始终在隔离目录。
2. `~/.local/state/goose/logs/`：早期未加 XDG 隔离的 `goose --help`/`goose --version`/`goose info` 创建了空日志目录；另有一次未加 XDG 的 `goose --version`（版本核对时）写了一个 0 字节日志文件。
3. Cline Hub daemon：`cline` 首次运行会启动一个常驻 hub daemon（实测进程：`/home/hatch/.npm-global/lib/node_modules/cline/bin/.cline --cline-hub-daemon --cwd <项目> --host 127.0.0.1 --port 25463 --pathname /hub`，PID 90955，2026-11-07 20:56 启动）。它也是 `cline --json` 有时在 `run_result` 发出后进程不立即退出的原因（probe 以 `run_result` 出现为准绳，见 §6）。
4. 清理：T001 结束时已 kill 该 hub daemon 进程，并删除 `~/.cline/` 与 `~/.local/state/goose/`（两者均为 T001 期间由客户端自身生成、无既有用户内容）。清理后核验：`ls ~/.cline`、`ls ~/.config/goose`、`ls ~/.local/share/goose`、`ls ~/.local/state/goose` 均报不存在，与 T001 前一致。
5. 后续任务（T002/T009）注意：`cline mcp add` 无法用 `--data-dir` 隔离；hub daemon 的默认家目录写入行为需在适配器中处理（例如启动前显式 kill 残留 daemon、或核查是否有官方方式重定向 hub 状态目录）。

## 5. 关键命令记录（stdout/stderr 摘要与退出码）

| # | 命令 | 退出码 | 输出摘要 |
|---|---|---|---|
| 1 | `node --version` | 0 | `v24.22.1` |
| 2 | `npm --version` | 0 | `10.9.4` |
| 3 | `python3 --version` | 0 | `Python 3.12.3` |
| 4 | `python --version` | 127 | `bash: python: command not found`（见 §2） |
| 5 | `git --version` | 0 | `git version 2.43.0` |
| 6 | `npm install -g cline` | 0 | `added 321 packages in 53s` |
| 7 | `cline --version` | 0 | `3.0.74` |
| 8 | `npm view cline version` | 0 | `3.0.74` |
| 9 | `CONFIGURE=false bash /tmp/goose-download_cli.sh` | 0 | `Moving goose to /home/hatch/.local/bin/goose`；提示 `CONFIGURE` 已跳过 |
| 10 | `goose --version` | 0 | ` 1.57.0` |
| 11 | `goose info`（XDG 隔离） | 0 | Config/Sessions/Logs 三路径均指向隔离目录 |
| 12 | `cline auth --provider openai-compatible --apikey <REDACTED> --modelid dualchannel-deterministic-v1 --baseurl http://127.0.0.1:<port>/v1 --config <隔离> --data-dir <隔离>` | 0 | `Provider configured: openai-compatible (dualchannel-deterministic-v1)`；auth 本身不向端点发请求（Mock 当时收到 0 请求） |
| 13 | `cline mcp add dualchannel-mock --yes -- node <stub> --log <log>`（`CLINE_MCP_SETTINGS_PATH` 指向隔离文件） | 0 | `Installed MCP server dualchannel-mock.` |
| 14 | `cline mcp add ... --config/--data-dir` | 1 | `error: unknown option '--config'` / `'--data-dir'`（子命令不支持，改用环境变量覆盖，见 §4） |
| 15 | `npm run probe:clients`（最终完整运行） | 0 | `=== probe:clients PASS ===`，cline PASS，goose PASS（见 §6） |

Mock 与 MCP stub 的手工验证（probe 编排之前）：

- Mock LLM：`GET /v1/models` 返回 `dualchannel-deterministic-v1`；`POST /v1/chat/completions`（`stream:false` 与 `stream:true`）分别返回固定 tool_call 与固定结束文本；`Authorization` 头在日志中记为 `<REDACTED>`。
- MCP stub：`initialize` / `tools/list`（1 个工具 `get_fixture`）/`tools/call` 均返回 canned 响应，stdout 仅含 JSON-RPC。

## 6. Probe 过程：三次失败与修复（均在 probe 脚本内解决，未改客户端源码）

最终完整运行：`evidence/s0/probe-runs/2026-11-07_21-31-26-150/`，`npm run probe:clients` 退出码 0。

1. **工具名命名空间（Cline，第一次运行）**：Mock 最初返回裸工具名 `get_fixture` 的 tool_call；Cline 拒绝执行，Mock 收到 1,746 次请求后超时。报错原文：`{"error":"Tool call get_fixture was rejected before execution: AI_NoSuchToolError: Model tried to call unavailable tool 'get_fixture'. Available tools: read_files, run_commands, editor, submit_and_exi...`。原因：Cline 在 Provider tools 列表中把 MCP 工具暴露为 `<server>__<tool>`（实测 `dualchannel-mock__get_fixture`）。修复：Mock 改为从请求体 `tools` 列表中选取客户端实际暴露的工具名（等于 `get_fixture` 或以 `__get_fixture` 结尾）；MCP 线上名字保持裸 `get_fixture`。
2. **缺少终止工具调用（Cline，第二次运行）**：往返已通（Mock 收到 tool result 1,788 次、MCP tools/call 1 次），但 Mock 在 tool result 之后永远只回固定结束文本，Cline 因 `[SYSTEM] This run is not complete until you call one of these terminal completion tools: submit_and_exit` 而循环 1,753 次迭代直至 150 秒超时。修复：Mock 改为三态脚本——tool result 之后回固定文本；历史中已出现固定文本且 `submit_and_exit` 在 tools 列表中时，回 `submit_and_exit` tool_call（`{summary, verified:true}`）。此后 Cline 3 次请求、3 次迭代、`finishReason: completed`、退出码 0。
3. **Goose 的 `/v1` 双写（第一次 Goose 运行）**：`OPENAI_HOST=http://127.0.0.1:<port>/v1` 时 Goose 请求 `http://127.0.0.1:<port>/v1/v1/chat/completions`，Mock 回 404。报错原文：`error: Ran into this error: Request failed: Resource not found (404) at http://127.0.0.1:43365/v1/v1/chat/completions: not found.`。修复：`OPENAI_HOST` 不带 `/v1` 后缀（Goose 自行追加 `/v1/chat/completions`）。此后 Goose 3 次 chat completions、1 次 MCP tools/call、退出码 0。
4. **Probe 自身的日志爆炸（第一、二次运行）**：上述两次循环使 Mock 请求日志分别膨胀到约 595 MB 与 625 MB，并触发 Node 字符串长度上限（`Cannot create a string longer than 0x1fffffe8 characters`，因整文件读入内存）。修复：probe 改为 stdout/stderr 流式落盘（内存只保留 256 KB 尾部）、JSONL 流式逐行统计。两次失败运行的证据目录已删除（其失败原因记录在本节）；最终运行的 Mock 日志仅 45,268 字节（Cline）与 10,917 字节（Goose）。

补充观察（非失败）：

- Goose 每次运行先发一次“生成会话标题”的 chat completions 请求（`tools: []`，system prompt 为 `Generate a short title (four words or less)...`），Mock 按脚本回 tool_call 后 Goose 直接丢弃并继续主流程；另发一次 `GET /v1/models`。
- Goose 的 MCP 客户端使用协议版本 `2025-11-25`，并先发 `server/discover`（stub 回 `-32601 method not found`，Goose 容忍并继续 `initialize`）；Cline 使用 `2024-11-05`，无 `server/discover`。
- 两个客户端均以 `stream: true` 调用 Mock；Mock 的 SSE 分块对两者均有效。
- Cline 在最终完整运行中 `run_result` 发出后进程未立即退出（`killedAfterResult: true`，probe 按 `run_result` 判定完成并 kill 进程）；而在前一次单独 Cline 运行中同一命令自行退出码 0。该滞留为间歇性，与 hub daemon 有关（见 §4.3）。
- 两客户端收到的工具结果形态不同：Cline 的 Provider 请求中 tool 消息为 MCP 原始结果的 JSON 序列化（含 `content` + `structuredContent`）；Goose 的 tool 消息为纯文本 `Found 1 synthetic record. SYNTHETIC-VALUE-T001`（Goose 把 MCP content 扁平化为文本）。此为观测事实，供 T007 投影适配器参考。

## 7. 网络与真实服务

- 本次安装使用的唯一外网访问：npm registry（`cline` 包）与 GitHub releases（`goose` 二进制），均为首次安装依赖的官方免费开源源。
- Smoke test 期间所有模型请求只发往 `127.0.0.1` 的本地 Mock；MCP 只连本地 stdio stub；未使用真实账号、真实 key、OAuth 或任何真实模型/MCP 服务。假 key 全程为固定值 `<REDACTED>`。
- 证据文件不含任何真实 key、真实绝对路径以外的绝对路径、环境变量值（Mock 日志中的 `Authorization` 头已脱敏为 `<REDACTED>`；`evidence/s0/` 下的样例配置用占位符替代端口与绝对路径）。`evidence/s0/probe-runs/<runId>/` 中的 `cline-providers.json` / `cline-mcp-settings.json` 为隔离配置的逐字快照（供复核），其中保留项目本地绝对路径；发布报告（T011）中须按脱敏规则处理。

## 8. 交付文件索引

- `evidence/environment/environment.md`（本文件）
- `evidence/environment/versions-frozen.md`
- `evidence/s0/client-capability-matrix.md`
- `evidence/s0/cline-providers.example.json`、`evidence/s0/cline-mcp-settings.example.json`、`evidence/s0/goose-env.example.sh`（脱敏样例）
- `evidence/s0/probe-runs/2026-11-07_21-31-26-150/`（最终完整运行原始证据：双方 stdout/stderr、Mock 请求日志、MCP 请求日志、provider/MCP 配置快照、`summary.json`）
- `scripts/probe/mock-llm.mjs`、`scripts/probe/mcp-stub.mjs`、`scripts/probe/probe-clients.mjs`（`npm run probe:clients` 入口）
- `package.json`（仅含 `probe:clients` 一个脚本；T002+ 脚本/依赖均未提前写入）
