# P018 T005 — 运行关联、脱敏与临时存储报告

状态：**T005 完成，全部验收通过**。Base commit：`df78fdb`（T004 通过 + 协调员亲自重跑验收提交）。
日期：2026-11-08。真人参与者：0。用户价值：USER_VALUE_NOT_MEASURED。
施工方式：代码由施工员本人编写，未调用任何外部模型。零新依赖。

## 改动文件

| 文件 | 说明 |
|---|---|
| `src/capture/correlation.ts`（新增） | 双边关联：fixtureId + runId + clientId + requestId + toolName 组成稳定关联键（JSON 数组串，不可碰撞分隔符）；缺失 request id 显式标记 `missing-request-id`（键中为 `null`，绝不猜测）；同一 registry 内重复 request id 全部标记 `duplicate-request-id`（含首次出现者，追溯标记）；`matchSides` 只在双边 id 齐全且相等时判 matched；`correlateEnvelopes` 兼容 T004 envelope 与 S0 旧 envelope 形状 |
| `src/capture/redact.ts`（新增） | 脱敏：敏感头（Authorization / api-key / token / secret / password / auth / credential 等）与敏感 JSON 字段值不可逆替换为 `<REDACTED>`，字段名保留为存在性标记（标量整体替换，对象/数组值递归脱敏、内层字段名保留）；`Bearer`/`Basic` 凭证、敏感 `name=value` 赋值、固定假 Key 字面值、home/cwd 路径、≥8 字符环境变量值均可 scrub；`redactProviderRequest` 输出头 + body + 仅含名称与计数的 summary；`residualCount(s)` 供测试核查残留（只返回计数，不返回密钥值） |
| `src/capture/capture-store.ts`（新增） | 临时存储：默认 `os.tmpdir()` 下 `mkdtemp(dualchannel-run-*)` 新目录；`writeEnvelope` 写 envelope.json +  companion 文件，并拒绝内容含绝对存储路径的 envelope（存储路径永不进入 canonical hash 输入）；`clearRun` / `clearAll` 删除运行数据并返回只含相对名的删除日志；`scanRemaining` 递归扫描残留；run id / 文件名拒绝 `..`、绝对路径、NUL（防路径穿越） |
| `package.json` | 新增脚本 `test:correlation`、`test:redaction`、`test:retention`（均为 `npm run build && node --test tests/capture/<name>.test.mjs`，零新依赖） |
| `tests/capture/correlation.test.mjs`（新增） | 关联测试 7 个 |
| `tests/capture/redaction.test.mjs`（新增） | 脱敏测试 10 个（含 3 个合成 canary 通道） |
| `tests/capture/retention.test.mjs`（新增） | 存储/删除测试 7 个 |
| `evidence/tests/t005/`（新增） | 三个验收命令与五项回归的完整日志、本报告 |

未改动：`fixtures/`、`oracle/python/`、`src/proxy/frame-reader.ts`、`src/capture/capture-envelope.ts`（只 import，不改语义）、`src/mcp-fixture/`、`src/mock-llm/` 对外行为、`~/workspace/P018_*` 规格文件。未发任何消息，未碰 GitHub / Drive / MEMORY.md。

## 验收命令（全部退出码 0）

| 命令 | 退出码 | 关键数字 |
|---|---|---|
| `npm run test:correlation` | 0 | 7/7 通过 |
| `npm run test:redaction` | 0 | 10/10 通过 |
| `npm run test:retention` | 0 | 7/7 通过 |

## 通过标准逐项核对

### 1. 64 组合可用稳定键关联

- 真实 S0 捕获集 `evidence/s0/captures/*/envelope.json`（64 个）经 `correlateEnvelopes`：total 64、linked **64**、distinctKeys **64**、missingRequestId 0、duplicateRequestId 0、missingOther 0、unlinked 0。
- 按客户端：cline 32、goose 32；fixture 覆盖 32/32；每个键用同一 envelope 重建结果相同。
- 缺失 request id 案例（合成）：status `missing-request-id`、linkable false、`missing: ["requestId"]`、键中 id 位为 `null`，且与真实 id `"3"` 的键不碰撞。
- 重复 request id 案例（合成，同一 registry 内同一键注册 2–3 次）：第二次起 status `duplicate-request-id`、duplicate true、occurrence 2/3、linkable false；首次出现者被追溯标记为 duplicate，不再视为可链接。
- 缺失 tool name / fixture / run / client 各有独立 status（`missing-tool-name` 等），linkable 均为 false。
- `matchSides`：双边 id 齐全且相等（字符串 `"3"` 与数字 `3` 归一化后相等）才 matched；缺失任一侧或不一致分别返回 `missing-mcp-request-id` / `missing-provider-request-id` / `mismatch`。

### 2. 合成 secret canary 全部脱敏

- 三个合成 canary（仅本测试虚构，永非真实凭证）：`CANARY-BEARER-*`（Authorization: Bearer）、`CANARY-APIKEY-*`（x-api-key 头 + 嵌套 `api_key` 字段）、`CANARY-TOKEN-*`（body `token` 字段）。构造 Provider 请求样本含三者 + 固定假 Key 字面值。
- 脱敏后输出（headers + body + summary 全量 JSON）中 canary 残留：**0 处**（`residualCounts` = [0, 0, 0]）；假 Key 字面值残留：**0 处**。
- 脱敏是替换不是删除：`authorization` / `x-api-key` / `token` / `nested.api_key` / `auth.access_token` 五处值均为 `<REDACTED>`，字段名与非敏感值（model 名、message 文本、`nested.count: 2`）全部保留；数组型敏感头值按长度逐项替换。
- 补充：`Bearer`/`Basic` 方案、`api_key=...` 赋值、home 路径（→`<HOME>`）、≥8 字符环境变量值在自由文本日志行中同样被 scrub；SHA-256 证据哈希（64 位 hex）按设计不脱敏，仍保留在输出中。
- 证据日志核查：`evidence/tests/t005/*.log` 中 `CANARY-` 出现 **0 次**，假 Key 字面值出现 **0 次**（日志只含测试名与计数）。

### 3. 清空后无残留运行数据

- `clearAll`：写入 6 个文件后删除，rootRemoved true、remainingFiles **0**、删除日志列出 6 个相对名、删除后递归扫描 `{ files: [], count: 0 }`。
- `clearRun`：只删指定 run（4 个文件），remainingFiles **0**，另一 run 的 4 个文件完好；重复清空不存在的 run 为无操作（removed 0），不报错。
- 删除日志只含相对名：日志 JSON 中不含绝对存储路径（断言通过），故不泄露用户路径。
- 存储路径不进入 hash：同一 envelope 写入两个不同 store 根目录，写出的 envelope.json 字节完全相同、canonicalSha256 相同、内容不含任一绝对路径；内容含绝对存储路径的 envelope 被 store 直接拒绝写入（0 文件落盘）。
- 路径穿越：run id `../escape`、`a/b`、空串，文件名 `../evil.txt`、绝对路径、`sub/../../evil.txt` 均抛错，store 内 0 文件。

## 回归（全部退出码 0）

| 命令 | 退出码 | 数字 |
|---|---|---|
| `npm run build` | 0 | tsc 通过 |
| `npm run test:proxy` | 0 | 14/14 通过（与 T004 相同） |
| `npm run test:capture` | 0 | 33/33 通过（T004 的 9 个 + T005 新增 24 个：7 关联 + 10 脱敏 + 7 存储） |
| `npm run fixtures:validate` | 0 | 32/32 fixtures 通过 |
| `python3 oracle/python/oracle_tests.py` | 0 | golden tests 45/45 通过 |

## 诚实说明

- 关联键把 JSON-RPC id 数字 `3` 与字符串 `"3"` 归一化为同一键位，与 T004 envelope 的 `String(id)` 转换一致；若未来某客户端用数字 id 而另一侧用字符串 id，二者仍视为同一 id——这是与 envelope 已有行为一致的有意选择，不是静默猜测（缺失与重复仍显式标记）。
- 缺失 request id 的条目在同一 fixture/run/client/tool 下共享含 `null` 的键位，但 status 恒为 `missing-request-id` 且 linkable false；键相同不等于可链接，调用方必须以 status 为准。
- 脱敏是按名 + 按模式的定向 scrub，不做通用“长 hex 串” scrub：SHA-256 证据哈希会被保留，这是设计（哈希是证据不是密钥）。若某密钥恰好是纯 64 位 hex 且不在敏感名下，它不会被通用规则捕获；项目内密钥只经 Authorization / api-key / token 类通道出现，均已覆盖。
- `redactText` 的环境变量 scrub 只处理调用方显式传入的 ≥8 字符值；本模块从不自行读取 `process.env`。
- 临时存储默认在系统 tmp 目录（`os.tmpdir()`），不在仓库内；`tmp/`（仓库内 S0 矩阵残留）未被触碰。未测：Windows/macOS；真实客户端端到端关联（T005 只用 S0 已有捕获 + 合成样本验证，64 组合全矩阵实测仍是 T012 的工作）。
