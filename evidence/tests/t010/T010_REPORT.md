# T010 报告 — 本地 API 与 Dashboard

- 任务：T010（P018 双通道镜 DualChannel）
- Base commit：`c7715d0`（T009 通过 + FIX-T009 通过）
- 日期：2026-11-08（GMT）
- 构建者：T010 施工员（全新会话）
- 状态：四个验收命令全部退出码 0；回归全部通过。

## 1. 验收命令（全部退出码 0）

| 命令 | 退出码 | 关键数字 | 日志 |
| --- | --- | --- | --- |
| `npm run typecheck` | 0 | 服务器 tsconfig + UI tsconfig.ui.json 均通过 | `evidence/tests/t010/logs/typecheck.log` |
| `npm run test:ui` | 0 | Vitest **11/11**（API 8 + 渲染 3） | `evidence/tests/t010/logs/test-ui.log` |
| `npm run build` | 0 | tsc + Vite 7 构建；`dist/ui/` 含 `index.html` + 1 JS（239.84 kB）+ 1 CSS（4.12 kB） | `evidence/tests/t010/logs/build.log` |
| `npm run test:e2e:dashboard` | 0 | Playwright **2/2**（桌面键盘流 + 窄屏） | `evidence/tests/t010/logs/test-e2e-dashboard.log` |

## 2. 交付物

### API（`src/api/`，Node 内置 http，loopback only 127.0.0.1）

- `src/api/data.ts` — 只读本地证据层：`fixtures/*.json`、`evidence/clients/matrix-summary.json`、
  `evidence/clients/captures/<client>-<fixtureId>/analysis-classifier.json`。不读用户文件，不发外网请求，不计算分类。
- `src/api/server.ts` — 路由与静态 UI 服务（`dist/ui/`）。
- `src/api/runs.ts` — 本地运行记录（`tmp/api-runs/*.json`，gitignored；可经 DELETE 删除）。
- `src/api/report.ts` — 确定性 JSON/Markdown 报告：fixture SHA + run hash（canonical JSON 的 SHA-256）。
- `src/api/main.ts` — 入口：`node dist/api/main.js --port 8123`（默认 8123，仅 127.0.0.1）。

端点（PROJECT_BOOK §6.3）：

| Method | Path | 说明 |
| --- | --- | --- |
| GET | `/api/health` | 健康状态（`loopbackOnly: true`） |
| GET | `/api/clients` | 客户端矩阵（64 组合，见 §5） |
| GET | `/api/fixtures` | 32 fixtures 列表 |
| POST | `/api/runs` | 仅接受 `{client, fixtureId}`；拒绝 `url`/`providerUrl`/`mcpUrl`/`apiKey`/`key`/`token`/`endpoint`/`baseUrl` 等字段（400） |
| GET | `/api/runs`、`/api/runs/:id` | 运行记录列表 / 详情 |
| DELETE | `/api/runs/:id` | 删除本地记录 |
| GET | `/api/runs/:id/trace` | 双边捕获摘要（MCP 请求/响应 + Provider 摘要 + 关联键） |
| GET | `/api/runs/:id/analysis` | T008 分类器结果原文 + fixture SHA |
| GET | `/api/reports/:id.json`、`/api/reports/:id.md` | 导出 JSON / Markdown（含 fixture hash 与 run hash） |

Trace 端点已脱敏：不返回 envelope 的 `clientOutcome`（含绝对路径与配置快照）；Vitest 断言 trace 文本不含
`/home/hatch` 与 `<REDACTED>`。

### UI（`src/ui/`，React 19 + Vite 7，五视图）

- `src/ui/App.tsx` — 壳：客户端/fixture 选择器 + 五视图切换（按钮，键盘可达）。
- `src/ui/views.tsx` — 五视图：总览、Fixture Lab、双边时间线、Field Diff、Report。
- `src/ui/labels.ts` — 分类文字标签（仅展示用，见 §6）。
- `src/ui/api.ts` — 同源 `/api/*` 调用（不构造任何外部 URL）。
- `src/ui/styles.css` — 深色取证风格；窄屏（≤760px）表格转为带字段名的堆叠列表视图。

五视图清单：

1. **总览** — Cline/Goose fixture 覆盖 32/32、可关联捕获 32/32、符合预期 32/32、必需字段保留率（Cline 98.8% 80/81；
   Goose 30.9% 25/81）、事实总数 83/客户端、七分类统计（文字标签 + 说明 + 数量）。
2. **Fixture Lab** — 32 组、类别筛选（文本 6 / 嵌套 JSON 6 / 图片占位 6 / 结构化结果 8 / 错误响应 6）、预期字段、
   预设异常（错误响应按 `expectedDisposition` 判定；双边预期不同时注明；其余为金标准预期分类）。
3. **双边时间线** — 步骤 1 MCP request → 步骤 2 MCP response → 步骤 3 Provider request（模型、消息角色/类型/摘要、
   tool calls、SHA-256、关联键）。
4. **Field Diff** — 每事实一行：来源路径、模型输入路径、原值、观察值、出现次数（观察/允许）、分类（文字标签 + 说明 +
   预期一致性）、证据（`mcp-response.json:<path>` / `provider-request.json:<path>` + witness）。
5. **Report** — 加载 JSON/Markdown 预览、导出 JSON/Markdown（下载）、fixture hash、run hash、删除本地记录。

### 构建与脚本（`package.json`）

- `build` 已扩展为 `tsc -p tsconfig.json && vite build`（API + UI；UI 输出 `dist/ui/`，`base: './'` 相对路径，可离线打开）。
- `typecheck` 已扩展为服务器 + UI 两个 tsconfig。
- 新增：`test:ui`（`vitest run -c vitest.config.ts`）、`test:e2e:dashboard`（`npm run build && playwright test -c playwright.config.ts`）、
  `serve:dashboard`（`node dist/api/main.js --port 8123`）。

## 3. E2E 步骤与截图

Playwright 键盘 E2E（`tests/e2e/dashboard.spec.ts`，2 个测试，全部键盘操作，每步断言焦点位置）：

1. 打开 `/`，桌面截图 `desktop-overview.png`。
2. 聚焦 fixture 选择器，按 `ArrowDown` 选到 DC-002（状态文案变为 `已加载 cline / DC-002`）。
3. `Tab` ×3 到“双边时间线”按钮，`Enter`：三步骤标题与关联键可见。
4. `Tab` 到“Field Diff”，`Enter`：`保留 PRESERVED` 标签与 `mcp-response.json:` 证据可见；截图 `desktop-field-diff.png`。
5. `Tab` 到“Report”，`Enter`；`Tab` 到“加载报告预览”，`Enter`：JSON 报告与 `"runHash"` 可见。
6. `Tab` 到“导出 JSON”，`Enter`：下载 `report-export.json`（SHA-256 `57422a47…`，含 `runHash` 与 DC-002）。
7. 窄屏（390×844）：总览与 Field Diff 截图，堆叠列表可读；外部请求数 0。

截图（`evidence/tests/t010/screenshots/`）：

| 文件 | SHA-256（前 16 位） |
| --- | --- |
| `desktop-overview.png` | `8ea31d30417edd75` |
| `desktop-field-diff.png` | `edbfaf193d948c94` |
| `narrow-overview.png` | `0ac35d35acce2db0` |
| `narrow-field-diff.png` | `1d9dc2a5f612cd28` |

导出报告示例：`evidence/tests/t010/report-export.json`，run hash `584ddf13280d5dab…`，
fixture DC-002 SHA-256 `84955501c4bc7658…`。

## 4. 离线核验数字

- E2E 全程请求拦截：**外部（非 `http://127.0.0.1:8123`）请求数 = 0**（两个测试均断言通过）。
- `dist/ui/index.html` 只引用相对路径 `./assets/index-*.js` / `./assets/index-*.css`；CSS 中 `http` 出现 0 次。
- UI 不加载远程字体 / CDN / 第三方脚本；API 只绑定 127.0.0.1。
- `npm ci` 验证：退出码 0，193 个包，可从 `package-lock.json` 复现。

## 5. 矩阵数字（来自 T009 已存证据，API 原样呈现）

- 组合 64/64，可关联 64/64，符合预期 64/64；事实 166。
- 分类总计：PRESERVED 108、MISSING 56、DUPLICATED 0、REWRITTEN 0、CONFLICTED 2（DC-025，双客户端各 1）、
  EXPECTED_CLIENT_HANDLED 0、CAPTURE_INCOMPLETE 0。
- Cline：保留率 98.8%（80/81 必需字段）；Goose：保留率 30.9%（25/81 必需字段），MISSING 56。
  保留率是观测指标，不代表 DualChannel 失败。

## 6. 通过标准核验

- 所有分类有文字标签和路径证据：是。七分类在总览与 Field Diff 中均以“中文名 + 英文代码 + 说明 + 路径证据”呈现；
  Vitest 渲染测试逐一断言七个标签与 `mcp-response.json:` / `provider-request.json:` 证据。
- 窄屏有可读列表视图：是。390px 截图为证；CSS 媒体查询把表格转为带字段名的堆叠列表。
- UI 不发外网请求：是。E2E 拦截统计外部请求数为 0。

## 7. 新增依赖清单（全部精确锁定）

| 包 | 版本 | 用途 |
| --- | --- | --- |
| `react` | 19.3.1 | UI |
| `react-dom` | 19.3.1 | UI |
| `vite` | 7.3.7 | UI 构建（按规格用 Vite 7，未用最新 Vite 8.3.6） |
| `@vitejs/plugin-react` | 5.2.0 | Vite React 插件 |
| `vitest` | 4.1.12 | UI/API 测试 |
| `@playwright/test` | 1.65.0 | 键盘 E2E |
| `@types/react` | 19.3.0 | 类型 |
| `@types/react-dom` | 19.3.0 | 类型 |

`package-lock.json` 已随提交归档；`npm ci` 验证通过。

Playwright 浏览器：**未下载**。复用本 VM 已有缓存 `~/.cache/ms-playwright/chromium-1254/chrome-linux64/chrome`
（Chrome for Testing 158.0.8127.18），`playwright.config.ts` 以 `executablePath` 指向它，并在配置加载时校验可执行；
`PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1` 安装。P017 同样用过该缓存的 headless Chromium。

## 8. 回归（全部退出码 0）

| 命令 | 结果 |
| --- | --- |
| `npm run test:proxy` | 14/14 pass |
| `npm run test:capture` | 33/33 pass |
| `npm run test:correlation` | 7/7 pass |
| `npm run test:redaction` | 10/10 pass |
| `npm run test:retention` | 7/7 pass |
| `npm run test:path-extractor` | 10/10 pass |
| `npm run test:projection` | 11/11 pass |
| `npm run test:representations` | 14/14 pass |
| `npm run test:classify` | 27/27 pass |
| `npm run test:mutations` | 8/8 mutations detected |
| `npm run fixtures:validate` | 32/32 PASS |
| `npm run fixtures:coverage` | PASS |
| `npm run fixtures:hash` | 32/32 stable PASS |
| `npm run verify:oracle-agreement` | 64/64，canonical hash `77b309d7…ee4b` 一致 |
| `python3 oracle/python/oracle_tests.py` | 45 passed, 0 failed |

小计：node 单元测试 133/133，失败 0。完整日志见 `evidence/tests/t010/logs/regression.log` 与
`regression-<command>.log`。

## 9. 改动文件清单

新增：`src/api/`（data.ts、server.ts、runs.ts、report.ts、main.ts）、`src/ui/`（App.tsx、views.tsx、api.ts、labels.ts、
main.tsx、styles.css、index.html、vite-env.d.ts）、`tests/ui/`（api.test.ts、render.test.tsx）、`tests/e2e/dashboard.spec.ts`、
`vite.config.ts`、`vitest.config.ts`、`tsconfig.ui.json`、`playwright.config.ts`、`evidence/tests/t010/`（本报告、日志、截图、导出示例）。

修改：`package.json`（依赖 + 5 个脚本）、`package-lock.json`（锁定）、`tsconfig.json`（排除 `src/ui`）、
`.gitignore`（新增 `test-results/`）。

未改动：`fixtures/`、`oracle/python/`、`src/proxy/`、`src/capture/`、`src/analysis/`、`src/adapters/`、`src/mcp-fixture/`、
`src/mock-llm/`（`git diff` 对这些路径为空）；未碰 GitHub、Drive、MEMORY.md、P018 规格文件；未给 Sam 发消息。

## 10. 诚实说明

1. `POST /api/runs` **不重新运行 Cline/Goose**：它只为已有的 T009 捕获证据建立一个本地查看记录（状态恒为
   `complete`）。重新运行 64 组合是 T009 适配器的职责；T010 的 API/UI 只展示已冻结证据。这一点在
   `src/api/runs.ts` 注释与本报告中明写，未冒充“启动本地测试”去执行客户端。
2. `npm install vitest@4.1.12` 首次失败：npm 10.9.4 arborist 内部错误（`Cannot read properties of null (reading 'edgesOut')`，
   解析 vitest 对等依赖时触发）。改用 `--legacy-peer-deps` 后一次装上；lockfile 随后经 `npm ci` 验证可复现。
   该标志只影响本次安装解析，不改变锁定版本。
3. 构建产物 JS 中含有 `http://www.w3.org/…`（XML 命名空间常量）与 `https://react.dev/errors/`（React 错误文档 URL 字符串），
   均为从不发起请求的字面量；E2E 请求拦截证明实际外部请求数为 0。
4. `dist/` 未入 git（仓库 `.gitignore` 既有规则）；构建产物可由 `npm run build` 从锁定依赖复现，未随 commit 归档源码树之外的产物。
5. E2E 的 `webServer.reuseExistingServer: true`：若 8123 端口已有同源服务在跑，测试会复用它；本任务中每次均为测试自己启动的新服务。
6. 未测：真实浏览器文件协议（`file://`）直接打开 `dist/ui/index.html`——UI 需同源 `/api/*`，离线使用方式为本地 loopback 服务，
   不承诺 `file://` 可用。
