# P018 T001 — 客户端能力矩阵（S0）

探测时间：2026-11-07 21:31 GMT。最终完整运行：`evidence/s0/probe-runs/2026-11-07_21-31-26-150/`（`npm run probe:clients`，退出码 0）。
模型：`dualchannel-deterministic-v1`（本地 Mock，固定 canned 响应）。假 key：`<REDACTED>`。
任务提示（两客户端相同）：`Call the MCP tool get_fixture with fixture_id DC-T001, then reply with the exact value field from the tool result.`

## 矩阵

| 能力项 | Cline CLI 3.0.74 | Goose CLI 1.57.0 |
|---|---|---|
| 精确版本 | 3.0.74（`cline --version`） | 1.57.0（`goose --version` 输出 ` 1.57.0`） |
| 安装来源 | npm 官方包 `cline`（`npm install -g cline`） | 官方 stable 脚本 `download_cli.sh`（`aaif-goose/goose` releases） |
| 可不登录运行 | PASS — 未做任何 OAuth/账号登录；`cline auth --provider openai-compatible` 仅本地写配置，不向端点发请求（退出码 0） | PASS — 未做任何登录/`goose configure`；Provider 全由环境变量 + 命令行参数提供 |
| 可指本地 Provider（OpenAI-compatible） | PASS — `baseUrl http://127.0.0.1:<port>/v1`；Mock 收到 3 次 `POST /v1/chat/completions`（均 `stream: true`，模型均为 `dualchannel-deterministic-v1`） | PASS — `OPENAI_HOST=http://127.0.0.1:<port>`（不带 `/v1`，Goose 自行追加）；Mock 收到 `GET /v1/models` 1 次 + `POST /v1/chat/completions` 3 次 |
| 可加载本地 stdio MCP server | PASS — `cline mcp add dualchannel-mock --yes`（退出码 0）；运行中 stub 收到 `initialize` 1 次、`tools/list` 1 次、`tools/call` 1 次 | PASS — `goose run --no-profile --with-extension "dualchannel-mock:node <stub>"`；stub 收到 `server/discover`（回 `-32601`，Goose 容忍）、`initialize` 1 次、`tools/list` 1 次、`tools/call` 1 次 |
| 模型请求 → tool call → MCP 返回 → 第二次模型请求 往返 | PASS — 请求 #1：Mock 回 `tool_calls dualchannel-mock__get_fixture`；MCP `tools/call get_fixture {fixture_id: DC-T001}` 返回 canary；请求 #2：tool 消息含 `SYNTHETIC-VALUE-T001`（MCP 原始结果 JSON 序列化，含 `content` + `structuredContent`）；请求 #3：Mock 回 `submit_and_exit`，运行结束 | PASS — 请求序列含 `tool_calls dualchannel-mock__get_fixture`；MCP `tools/call get_fixture {fixture_id: DC-T001}` 返回 canary；随后的 `POST /v1/chat/completions` 中 tool 消息为 `Found 1 synthetic record. SYNTHETIC-VALUE-T001`；最终输出含 canary，退出码 0 |
| Smoke test 结果 | **PASS** — `run_result finishReason: completed`，3 次迭代，退出码 0（单独运行）；最终完整运行中 `run_result` 发出后进程间歇滞留，probe 以 `run_result` 为准 kill 进程（`killedAfterResult: true`，见备注） | **PASS** — 退出码 0，运行 1,538 ms，最终输出含 `SYNTHETIC-VALUE-T001` |
| 失败原因原文 | 无（最终状态）。中间失败见 environment.md §6：`AI_NoSuchToolError`（工具名未加命名空间）、`submit_and_exit` 缺失导致的 1,753 次迭代循环 | 无（最终状态）。中间失败见 environment.md §6：`Request failed: Resource not found (404) at http://127.0.0.1:43365/v1/v1/chat/completions: not found.`（`OPENAI_HOST` 带 `/v1` 后缀） |

## 关键证据行（最终完整运行）

Cline（`cline-run.stdout` 末行）：

```json
{"ts":"2026-11-07T21:31:32.822Z","type":"run_result","finishReason":"completed","iterations":3,"usage":{"inputTokens":0,"outputTokens":0,"cacheReadTokens":0,"cacheWriteTokens":0,"totalCost":0},"aggregateUsage":{"inputTokens":0,"outputTokens":0,"cacheReadTokens":0,"cacheWriteTokens":0,"totalCost":0},"durationMs":321,"text":"Submission recorded (verified): Tool get_fixture returned value SYNTHETIC-VALUE-T001. Task complete.","model":{"id":"dualchannel-deterministic-v1","provider":"openai-compatible"}}
```

Cline Mock 日志（`mock-requests-cline.jsonl`，3 行）：`POST /v1/chat/completions` ×3；第 2 次请求含 tool 消息（MCP 原始结果 JSON）；第 3 次请求后 Mock 回 `submit_and_exit`。

Goose（`goose-run.stdout` 末段）：

```
  ▸ get_fixture dualchannel-mock
    fixture_id: DC-T001

Found 1 synthetic record. SYNTHETIC-VALUE-T001The tool returned value SYNTHETIC-VALUE-T001. DUALCHANNEL-T001-DONE.
```

Goose Mock 日志（`mock-requests-goose.jsonl`，4 行）：`GET /v1/models` ×1，`POST /v1/chat/completions` ×3；其中 1 次请求的 tool 消息含 canary。
Goose MCP 日志（`mcp-requests-goose.jsonl`）：`tools/call` 1 次，`params.name: get_fixture`，`arguments: {fixture_id: DC-T001}`。

`summary.json`（最终运行）：`overall: PASS`；cline `mockReceivedChatCompletions: 3`，`mockReceivedToolResultPost: 2`，`mcpReceivedToolsCall: 1`；goose `mockReceivedChatCompletions: 3`，`mockReceivedToolResultPost: 1`，`mcpReceivedToolsCall: 1`。

## 备注与后续注意

1. **工具名命名空间**：两客户端在 Provider tools 列表中均把 MCP 工具暴露为 `dualchannel-mock__get_fixture`（`<server>__<tool>`），MCP 线上名字保持裸 `get_fixture`。T002 的 Mock 与 T009 的适配器必须按客户端实际暴露的工具名发 tool_call，不得假设裸名。
2. **工具结果形态不同**：Cline 把 MCP 原始结果以 JSON 序列化形式放入 tool 消息（含 `content` + `structuredContent`）；Goose 把它扁平化为纯文本。T007 投影适配器需分别处理。
3. **Goose 额外请求**：Goose 每次运行先发一次会话标题生成请求（`tools: []`）与一次 `GET /v1/models`；T002 的 Mock 须容忍此类附带请求。
4. **Goose 的 `OPENAI_HOST` 不带 `/v1`**：带后缀会导致 `/v1/v1/chat/completions` 404。
5. **Cline 进程滞留**：`run_result` 发出后 CLI 进程有时不立即退出（与常驻 hub daemon 有关；daemon 监听 127.0.0.1 随机端口）。probe 以 `run_result` 出现为准判定完成。T009 适配器应同样以 `run_result` 为完成信号并设超时 kill，不得无限等待进程退出。
6. **Cline hub daemon 会写默认家目录**：见 `environment.md` §4 隔离偏差记录；T002/T009 需处理。
7. **MCP 协议版本**：Cline `2024-11-05`，Goose `2025-11-25`（另发 `server/discover`）；T002 的 fixture server 须同时兼容。
8. 本矩阵只覆盖 T001 的最小往返（1 个 fixture、1 个工具、固定脚本响应）。32 fixtures 闭环、Oracle 对照与 100 次 hash 是 T002/T003 的事，不在本矩阵断言范围内。
