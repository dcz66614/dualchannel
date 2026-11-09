\# P018 双通道镜 DualChannel｜实施计划

PROJECT\_ID: P018    
SPEC\_VERSION: 1.0.0    
STATUS: READY\_FOR\_S0\_ONLY / NOT\_IMPLEMENTED    
技术主栈：TypeScript \+ Node.js    
目标客户端：Cline CLI、Goose CLI    
硬约束：ZERO\_HUMAN\_PARTICIPANTS / LOCAL\_ONLY / NO\_REAL\_MODEL / NO\_REAL\_MCP

\> 本文件是冻结计划，不是施工完成证明。S0 尚未执行；所有测试命令和验收数字均为未来门槛。

\#\# 0\. 执行规则与不可变约束

\#\#\# 0.1 Muse / Coding Agent 边界

Muse 是项目 Owner 代理、调度员、进度追踪员、质量门禁和归档负责人；Muse 不写业务代码、不写测试脚本、不直接实施开发。所有编码、修复、集成、测试脚本、文档排版与构建工作均由 Muse 在 VM 上调度的既有免费模型平台执行。

每个代码、修复、测试脚本、集成、审查和文档任务都在模型平台开启全新会话。Muse 传入任务包、base commit、接口契约、文件归属、验收命令和上一步交接结果。不得依赖旧聊天隐式记忆。任务先验收后合并；构建者与审查者尽量使用不同模型/独立会话。Muse 不臆造模型名称、免费额度或账号，只从已实测可用清单分配。

\#\#\# 0.2 零真人参与

参与者固定为 0。禁止招募、访谈、问卷、真人试用、真人评审、真人对照实验、真人标注真值或要求用户确认算法结果。全部 S0–S5、修复、发布与终审证据只能来自合成数据、确定性算法、独立 Oracle、自动化客户端运行、断言、日志、哈希和截图。用户价值始终标记 USER\_VALUE\_NOT\_MEASURED。

\#\#\# 0.3 本地离线硬约束

\- 不调用真实模型，不访问真实 MCP 服务，不使用真实账号、真实 key、OAuth 或付费 API。  
\- MCP 服务均为本地合成服务器；模型端点是本地 Mock LLM HTTP 服务。  
\- 代理、Mock LLM、控制 API、UI 仅绑定 127.0.0.1。  
\- 测试期间阻断外网；外网成功请求必须为 0。  
\- 不读取真实聊天、真实浏览器资料、真实图片或用户项目数据。  
\- 假 Key 固定为 DUALCHANNEL\_LOCAL\_ONLY，日志中脱敏。  
\- 首次依赖安装可使用免费开源包源；锁定依赖后构建、运行、测试、演示必须离线完成。

\#\#\# 0.4 S0 前置硬门

S0 仅含 T001–T003。S0 通过前 T004–T014 不得启动、不得并行预做。

S0 必须形成：合成 MCP 响应 → 本地 JSON-RPC 代理 → Cline / Goose → 本地 Mock LLM → 捕获 Provider 请求 → 独立 Oracle 对照 → S0 报告。

S0 必须证明：  
1\. Cline CLI 与 Goose CLI 均可不登录、不使用真实 API 连接本地 Mock LLM；  
2\. 两客户端均经本地代理调用合成 MCP 工具；  
3\. 捕获代理看到的原始 MCP 工具结果；  
4\. 捕获客户端提交给模型接口的完整 HTTP 请求体；  
5\. 32 组 fixtures 均通过两个客户端路径并得到可关联捕获结果；预期由客户端内部处理的错误场景按 fixture 契约判定；  
6\. Oracle 正确区分保留、丢失、重复、改写、矛盾和预期错误处理；  
7\. 固定捕获集重复分析 100 次，SHA-256 100/100 一致；  
8\. 真实模型、真实 MCP、账号、key、成功外网请求均为 0；  
9\. 真人参与者为 0。

任一客户端无法可靠捕获最终模型请求，或必须修改客户端源码、接入真实服务/模型才可完成，S0=FAIL/STOP。

\#\#\# 0.5 冻结停表条件

若首版不能在至少两个开放客户端路径可靠捕获模型最终输入、证明字段丢失/重复/改写/矛盾，项目停止。若退化成通用 MCP 协议一致性测试或 Inspector 式结果展示，项目停止。不得通过加 UI、加协议功能或更换名称挽救。

\#\#\# 0.6 统一任务包

每张任务卡必须包含：

TASK\_ID / 目标 / 输入 / base commit / 输出路径 / 允许修改 / 禁止修改 / 验收命令 / 预期证据 / 完成定义 / 失败回退。

每个任务由 Muse 派发全新会话。验收必须由 Muse 运行命令、检查退出码和证据后完成；执行者自评不构成验收。

\#\# 1\. 固定工程决策

1\. 产品运行时 TypeScript \+ Node.js；Python 仅用于独立测试 Oracle。  
2\. Node.js 24 LTS（或 T001 实测可用的当前 LTS）、TypeScript 5.9.x；patch 在 T001 冻结。  
3\. React 19 \+ Vite 7 用于本地 Dashboard；版本由 package-lock.json 锁定。  
4\. MCP fixture server 使用 @modelcontextprotocol/sdk，精确版本锁定。  
5\. JSON Schema 使用 Ajv 2020-12。  
6\. HTTP 使用 Node.js built-in http；不引入 Express 等非必要运行时框架。  
7\. 测试使用 Vitest、Playwright；独立 Oracle 使用 Python 3.12+ 标准库。  
8\. 本地 JSON-RPC 代理采用 stdio-to-stdio，原始消息 pass-through，不修改语义。  
9\. Mock LLM 提供 OpenAI-compatible /v1/models 和 /v1/chat/completions，固定脚本响应，不做推理。  
10\. 首版客户端固定 Cline CLI、Goose CLI；精确版本由 T001 实测冻结。  
11\. 两客户端配置必须使用临时隔离配置目录，不得读取或改写用户日常配置。  
12\. 不支持任意远程 MCP URL、任意 Provider URL 或任意 key 输入。  
13\. 32 组原始 fixtures；另有 mutation suite，不计入 32 组。  
14\. 所有运行只绑定 loopback；OS 层网络隔离，外网成功请求为 0。  
15\. 所有结论由确定性算法和独立 Oracle 产生，不使用 LLM 评分或语义判断。

\#\# 2\. S0–S5 阶段门槛

\| 阶段 \| 任务 \| 范围 \| 退出门槛 \|  
\|---\|---\|---\|---\|  
\| S0 \| T001–T003 \| 环境/客户端能力探测、最小代理、Mock LLM、Oracle 与 fixtures 闭环 \| 两客户端可运行、双边可捕获、32 fixtures 对照、100 次 hash、离线和零真人全部通过，否则 STOP \|  
\| S1 \| T004–T005 \| 完整 pass-through、双边 capture envelope、run correlation \| 原始请求响应不变；source/provider trace 可靠关联；敏感头脱敏 \|  
\| S2 \| T006–T008 \| 32 fixtures、字段路径抽取、确定性分类、独立 Oracle \| 字段保留/丢失/重复/改写/矛盾全覆盖；误报 0；Oracle 100% \|  
\| S3 \| T009–T011 \| 两客户端适配器、API、Dashboard、报告导出 \| 64 组合自动运行；UI 展示双边证据；JSON/MD 报告可复算 \|  
\| S4 \| T012 \| 全量自动化、离线、隐私、性能、重复哈希门禁 \| 所有指标达标；外网成功请求 0；32×2 矩阵完整 \|  
\| S5 \| T013–T014 \| 独立审查、修复复审、冻结打包、哈希和终审交接 \| P0/P1=0；发布包与冻结 commit 一致；Review Pack 覆盖完整 \|

S0 是不可跳过前置硬门；S1–S5 是 S0 通过后的实施阶段。

\#\# 3\. 依赖图与集成顺序

\~\~\~mermaid  
flowchart TD  
  T001\[T001 环境与客户端能力探测\] \--\> T002\[T002 最小 JSON-RPC 代理与 Mock LLM\]  
  T002 \--\> T003\[T003 32 fixtures、独立 Oracle、S0 报告\]  
  T003 \--\> GATE{S0 PASS?}  
  GATE \--\>\|FAIL / STOP\| STOP\[停止项目，不启动 T004-T014\]  
  GATE \--\>\|PASS\| T004\[T004 原始 pass-through 与 capture envelope\]  
  T004 \--\> T005\[T005 请求关联、脱敏与存储\]  
  T005 \--\> T006\[T006 fixtures 完整冻结与 Schema\]  
  T006 \--\> T007\[T007 字段路径提取与客户端投影\]  
  T007 \--\> T008\[T008 确定性分类与 Oracle 对照\]  
  T008 \--\> T009\[T009 Cline / Goose 自动化适配器\]  
  T009 \--\> T010\[T010 本地 API 与 Dashboard\]  
  T010 \--\> T011\[T011 JSON/Markdown 报告与导出\]  
  T011 \--\> T012\[T012 全量 E2E、离线、性能、100 次 hash\]  
  T012 \--\> T013\[T013 独立审查、修复与复审\]  
  T013 \--\> T014\[T014 冻结、打包、归档、终审交接\]  
\~\~\~

依赖规则：  
\- T001–T003 严格顺序执行；不得并行开发后续 UI 或分类引擎。  
\- T004–T008 依赖 S0 PASS；每项先冻结接口再交给下游。  
\- T007 的两个客户端投影适配器可在不同工作树并行，但不得同时修改共享 schema 或同一文件。  
\- T009 按 Cline、Goose 顺序集成验收。  
\- T012 发现缺陷时另开 FIX 任务；不得边测边改。  
\- T013 审查者只读；修复由独立新会话执行；复审者与构建者尽量不同。  
\- 合并由施工/集成 Agent 执行；Muse 只协调、跑门禁、核验和归档。

\#\# 4\. 工作区布局与文件归属

\~\~\~text  
P018-dualchannel/  
  00\_spec/  
    PROJECT\_BOOK.md  
    PROJECT\_BOOK.docx  
    IMPLEMENTATION\_PLAN.md  
    IMPLEMENTATION\_PLAN.docx  
    SPEC\_BUNDLE.zip  
    SPEC\_SHA256SUMS.txt  
  package.json  
  package-lock.json  
  tsconfig.json  
  README.md  
  LICENSE  
  THIRD\_PARTY\_NOTICES.md  
  src/  
    proxy/  
    mcp-fixture/  
    mock-llm/  
    capture/  
    analysis/  
    adapters/cline/  
    adapters/goose/  
    api/  
    ui/  
  fixtures/  
    DC-001.json ... DC-032.json  
    mutations/  
  oracle/python/  
    oracle.py  
    oracle\_tests.py  
  tests/unit/  
  tests/integration/  
  tests/e2e/  
  scripts/  
  evidence/environment/  
  evidence/s0/  
  evidence/fixtures/  
  evidence/clients/  
  evidence/tests/  
  evidence/offline/  
  evidence/performance/  
  evidence/review/  
  evidence/release/  
\~\~\~

\| 路径 \| 主责任务 \| 修改约束 \|  
\|---\|---\|---\|  
\| src/proxy/\*\* \| T002、T004 \| pass-through 语义冻结后只能由修复卡修改 \|  
\| src/mcp-fixture/\*\* \| T002、T006 \| 仅合成工具和固定结果 \|  
\| src/mock-llm/\*\* \| T002 \| 不引入真实推理或外网 \|  
\| src/capture/\*\* \| T003、T004、T005 \| 原始 body 先保存再解析；密钥脱敏 \|  
\| src/analysis/\*\* \| T007、T008 \| 确定性纯函数，不访问网络/进程 \|  
\| src/adapters/cline/\*\* \| T009 \| 临时配置目录，不改客户端源码 \|  
\| src/adapters/goose/\*\* \| T009 \| 临时配置目录，不改客户端源码 \|  
\| src/api/\*\* \| T010 \| loopback only \|  
\| src/ui/\*\* \| T010 \| 不实现分类算法 \|  
\| fixtures/\*\* \| T003、T006 \| golden expected 独立编写；冻结后变更需 ADR \+ 新修复卡 \|  
\| oracle/python/\*\* \| T003、T008 \| 不导入生产代码，不共享生产分类函数 \|  
\| tests/\*\* \| 各任务 \| 测试真值不可由被测代码动态生成 \|  
\| evidence/\*\* \| 各任务 \| 保存原始 stdout/stderr、退出码、hash 和脱敏配置 \|

\#\# 5\. T001–T014 原子任务卡

所有任务必须开全新模型会话。以下命令从项目根目录执行；若 VM 不是 Windows，则保留相同验收语义并记录环境差异。

\#\#\# T001 — S0 环境、客户端与 Provider 能力探测

\- \*\*目标：\*\* 记录 VM、Node、npm、Python、Git、Cline CLI、Goose CLI 精确版本；用隔离配置证明两个客户端可把 OpenAI-compatible Provider 指向本地 Mock HTTP 端点，并配置本地 stdio MCP server。  
\- \*\*输入：\*\* PROJECT\_BOOK.md v1.0.0、VM 当前环境；不需要真实账号或 key。  
\- \*\*输出：\*\* evidence/environment/environment.md、evidence/s0/client-capability-matrix.md、脱敏临时配置样例、版本冻结清单。  
\- \*\*允许修改：\*\* 环境探测脚本、证据文件、临时测试配置。  
\- \*\*禁止修改：\*\* 不创建完整 UI；不写生产分类算法；不连接真实模型/MCP；不读取或覆盖用户日常配置。  
\- \*\*验收命令：\*\*  
  \~\~\~powershell  
  node \--version  
  npm \--version  
  python \--version  
  git \--version  
  cline \--version  
  goose \--version  
  npm run probe:clients  
  \~\~\~  
\- \*\*预期证据：\*\* 每个命令 stdout/stderr、退出码、客户端版本、Provider Base URL 指向 127.0.0.1、MCP server 指向本地测试入口、无外连记录。  
\- \*\*通过标准：\*\* 两客户端都可不登录、不提供真实 key 完成本地 Provider smoke test；可加载本地 MCP server；隔离配置不触碰用户日常配置。  
\- \*\*完成定义：\*\* 冻结精确客户端版本和自动化配置方式；若任一客户端做不到，S0 记录失败。  
\- \*\*失败回退：\*\* 只允许查明官方支持的本地配置路径并重试一次；仍需真实服务、真实 key 或客户端源码补丁，则 S0 FAIL / STOP。

\#\#\# T002 — S0 最小 JSON-RPC 代理与 Mock LLM 闭环

\- \*\*目标：\*\* 建立最小 Node.js 本地 Mock LLM、合成 MCP fixture server 和 stdio JSON-RPC pass-through 代理；让 Cline 与 Goose 分别完成一次 tool call 往返。  
\- \*\*输入：\*\* T001 冻结的客户端版本和配置样例。  
\- \*\*输出：\*\* src/proxy/stdio-proxy.ts、src/mcp-fixture/server.ts、src/mock-llm/server.ts、evidence/s0/minimal-loop-cline.log、evidence/s0/minimal-loop-goose.log。  
\- \*\*允许修改：\*\* S0 最小核心文件和 smoke tests。  
\- \*\*禁止修改：\*\* 不实现完整 32 fixtures；不做 UI；不改 Cline/Goose 源码；不连接外网。  
\- \*\*验收命令：\*\*  
  \~\~\~powershell  
  npm ci  
  npm run build  
  npm run test:s0:cline  
  npm run test:s0:goose  
  npm run verify:loopback  
  \~\~\~  
\- \*\*预期证据：\*\* 两客户端各完成本地模型请求、tools/call、MCP 返回、第二次模型请求；Mock LLM 记录请求体；代理 stdout 无诊断日志污染。  
\- \*\*通过标准：\*\* 两客户端 exit code 0；MCP 原始请求/响应与 Provider 请求均有捕获；端点均为 loopback；真实模型、MCP、key 和外网成功请求为 0。  
\- \*\*完成定义：\*\* 双客户端最小往返可重复运行；原始 MCP 结果字节或协议帧可留存。  
\- \*\*失败回退：\*\* 回滚 T002；若任一客户端不能满足闭环，S0 FAIL / STOP，不得伪造第二客户端路径。

\#\#\# T003 — S0 32 fixtures 最小闭环、独立 Oracle 与 S0 报告

\- \*\*目标：\*\* 冻结 DC-001–DC-032 合成响应合同；在两个客户端路径运行；建立独立 Python Oracle；完成 100 次固定捕获集 hash 重放。  
\- \*\*输入：\*\* T001 客户端能力矩阵、T002 最小往返、PROJECT\_BOOK 第 5–7 节。  
\- \*\*输出：\*\* fixtures/DC-001.json–DC-032.json、oracle/python/oracle.py、evidence/s0/oracle-report.md、evidence/s0/S0\_REPORT.md、fixture hashes。  
\- \*\*允许修改：\*\* 32 fixtures、独立 Oracle、S0 自动化脚本和证据。  
\- \*\*禁止修改：\*\* 不修改 T002 代理语义；不提供真实模型；不开始 T004+；Oracle 作者不得取得生产分类实现。  
\- \*\*验收命令：\*\*  
  \~\~\~powershell  
  npm run fixtures:validate  
  npm run test:s0:matrix  
  python oracle/python/oracle.py \--verify fixtures/ captures/  
  npm run hash:replay \-- \--runs 100  
  npm run verify:offline  
  \~\~\~  
\- \*\*预期证据：\*\* 32/32 fixture schema；两客户端捕获摘要；source/provider 关联报告；Oracle 结果；100 次 hash；外网隔离日志；S0 报告。  
\- \*\*通过标准：\*\* 两客户端预期路径可捕获；Oracle 与预设真值 100% 一致；丢失、重复、改写、矛盾各有独立 mutation golden；clean fixtures 误报 0；hash 100/100 一致；零真人、零真实服务、零外网成功请求。  
\- \*\*完成定义：\*\* Muse 亲自运行全部命令并核验日志、退出码、fixture 哈希和 Oracle 独立性，方可记录 S0=PASS。  
\- \*\*失败回退：\*\* S0 FAIL / STOP；T004–T014 全部锁定。不得以单客户端成功、模拟 Provider 或人工判断替代。

\#\#\# T004 — S1 原始 JSON-RPC pass-through 与双边 Capture Envelope

\- \*\*目标：\*\* 将最小代理升级为稳健 pass-through 捕获器，记录 MCP 原始请求/响应和 Provider 原始 body。  
\- \*\*输入：\*\* S0 PASS commit、协议帧边界、Capture Envelope schema。  
\- \*\*输出：\*\* src/proxy/frame-reader.ts、src/capture/capture-envelope.ts、代理原始 trace 测试。  
\- \*\*禁止修改：\*\* 不改 MCP 语义、不规范化原始 body、不接外部 URL。  
\- \*\*验收命令：\*\* npm run test:proxy；npm run test:capture；npm run verify:pass-through。  
\- \*\*预期证据：\*\* 原始帧 hash 前后相同、request id 关联、Provider 原始 body、stderr/stdout 分离。  
\- \*\*通过标准：\*\* pass-through goldens 原始内容完全一致；未知帧或无效 JSON-RPC 作为捕获错误记录，不得静默改写。  
\- \*\*失败回退：\*\* 回退 T004 分支；若无法保持原始消息，提交停止评估。

\#\#\# T005 — S1 运行关联、脱敏与临时存储

\- \*\*目标：\*\* 以 fixtureId、runId、clientId、requestId 和工具名关联双边 trace；Authorization 等敏感头脱敏；临时运行结束后可删除。  
\- \*\*输入：\*\* T004 Capture Envelope、临时客户端配置。  
\- \*\*输出：\*\* src/capture/correlation.ts、src/capture/redact.ts、src/capture/capture-store.ts。  
\- \*\*禁止修改：\*\* 不记录真实密钥、用户路径、环境变量或真实聊天；不写云端或遥测。  
\- \*\*验收命令：\*\* npm run test:correlation；npm run test:redaction；npm run test:retention。  
\- \*\*预期证据：\*\* 缺失/重复 request id 案例、脱敏 canary 报告、临时目录删除日志。  
\- \*\*通过标准：\*\* 64 组合可用稳定键关联；合成 secret canary 全部脱敏；清空后无残留运行数据。  
\- \*\*失败回退：\*\* 回退 T005；不得降低脱敏要求。

\#\#\# T006 — S2 冻结 32 组 Golden Fixtures 与 Schema

\- \*\*目标：\*\* 完成五类 32 fixtures 的原始 MCP response、facts、expectedDisposition、clientProjection 和预期分类。  
\- \*\*输入：\*\* T003 fixtures、PROJECT\_BOOK 第 7 节。  
\- \*\*输出：\*\* 32 个 fixture 文件、fixture manifest、JSON Schema、每个 fixture SHA-256。  
\- \*\*禁止修改：\*\* 不从生产分类器自动生成 expected；不使用真实服务数据。  
\- \*\*验收命令：\*\* npm run fixtures:validate；npm run fixtures:coverage；npm run fixtures:hash。  
\- \*\*预期证据：\*\* 32/32 清单、五类数量、必需字段路径、mutation suite 索引。  
\- \*\*通过标准：\*\* 恰好 32 组原始 fixtures；五类全覆盖；每组有独立 expected facts 和稳定 hash。  
\- \*\*失败回退：\*\* 修复 fixture 另开任务；不得静默替换 S0 样本。

\#\#\# T007 — S2 字段路径抽取与客户端投影适配器

\- \*\*目标：\*\* 实现 JSONPath 子集提取器、Cline/Goose Provider body 投影适配器和 allowedRepresentations 解码。  
\- \*\*输入：\*\* T006 冻结 schema、64 组合捕获样本。  
\- \*\*输出：\*\* src/analysis/path-extractor.ts、src/analysis/fact-matcher.ts、两个 adapter extractor。  
\- \*\*禁止修改：\*\* 不用 LLM 判断语义；不忽略类型差异；不猜测未知路径。  
\- \*\*验收命令：\*\* npm run test:path-extractor；npm run test:projection；npm run test:representations。  
\- \*\*预期证据：\*\* 嵌套 JSON、数组、null/missing、content JSON 文本、图片占位字段路径测试。  
\- \*\*通过标准：\*\* 每个 fixture 声明路径精确提取；未声明路径返回 unresolved；两客户端投影分别冻结。  
\- \*\*失败回退：\*\* 收窄 JSONPath 子集或提交新增 adapter profile；不得静默吞字段。

\#\#\# T008 — S2 确定性分类器与独立 Oracle 全量对照

\- \*\*目标：\*\* 实现 PRESERVED、MISSING、DUPLICATED、REWRITTEN、CONFLICTED、EXPECTED\_CLIENT\_HANDLED、CAPTURE\_INCOMPLETE 分类；独立 Python Oracle 对照全部 goldens 和 mutation suite。  
\- \*\*输入：\*\* T006 fixture truth、T007 提取结果。  
\- \*\*输出：\*\* src/analysis/classify.ts、src/analysis/canonicalize.ts、oracle 更新、差异证据。  
\- \*\*禁止修改：\*\* Oracle 不导入生产代码；生产分类器不导入 Oracle；不把冲突归并成一个正确值。  
\- \*\*验收命令：\*\* npm run test:classify；npm run test:mutations；python oracle/python/oracle.py \--verify fixtures/ captures/；npm run verify:oracle-agreement。  
\- \*\*预期证据：\*\* 四类 mutation 检测报告、clean golden 误报报告、Oracle 独立实现说明。  
\- \*\*通过标准：\*\* mutation 检出率 100%；clean golden 误报率 0%；分类结果与 Oracle 100% 一致；每项异常附字段路径和原始证据位置。  
\- \*\*失败回退：\*\* 不得放宽分类；开新修复卡并重跑 T008 全套。

\#\#\# T009 — S3 Cline / Goose 自动化客户端适配器

\- \*\*目标：\*\* 完成隔离配置生成、客户端进程启动、固定 tool call 驱动、Provider 请求捕获与结果收集。  
\- \*\*输入：\*\* T001 冻结版本、T004–T008 稳定接口。  
\- \*\*输出：\*\* 两个 adapter、64 组合运行器、版本矩阵证据。  
\- \*\*禁止修改：\*\* 不改客户端源码；不读取用户日常配置；不调用真实 Provider；不使用真实 key。  
\- \*\*验收命令：\*\* npm run test:client:cline；npm run test:client:goose；npm run test:client-matrix。  
\- \*\*预期证据：\*\* 两客户端版本、临时配置 hash、64 组合日志、Provider 原始 body。  
\- \*\*通过标准：\*\* 64/64 组合达到 fixture 预期 disposition；所有必需路径有 MCP 和 Provider 双边证据；外网请求 0。  
\- \*\*失败回退：\*\* 若任一客户端路径无法稳定运行，回退并提交 STOP 评估；不得以模拟适配器冒充真实客户端。

\#\#\# T010 — S3 本地 API 与 Dashboard

\- \*\*目标：\*\* 提供 loopback API 和五视图 UI：总览、Fixture Lab、双边时间线、Field Diff、Report。  
\- \*\*输入：\*\* T008 分析合同、T009 客户端矩阵。  
\- \*\*输出：\*\* src/api/\*\*、src/ui/\*\*、本地静态构建产物。  
\- \*\*禁止修改：\*\* UI 不计算分类；不添加远程资源、真实 MCP URL 输入、自动修复功能。  
\- \*\*验收命令：\*\* npm run typecheck；npm run test:ui；npm run build；npm run test:e2e:dashboard。  
\- \*\*预期证据：\*\* 双边 trace、四类差异视图、键盘 E2E、截图。  
\- \*\*通过标准：\*\* 所有分类有文字标签和路径证据；窄屏有可读列表视图；UI 不发外网请求。  
\- \*\*失败回退：\*\* 简化动画与装饰，不删字段路径、原值和证据。

\#\#\# T011 — S3 JSON / Markdown 报告与导出

\- \*\*目标：\*\* 导出 Capture Envelope、分析结果、fixture/client 版本矩阵、hash 和 Markdown 取证报告。  
\- \*\*输入：\*\* T005–T010 冻结输出合同。  
\- \*\*输出：\*\* src/analysis/report.ts、报告模板、round-trip tests。  
\- \*\*禁止修改：\*\* 报告不暴露假 Key、真实路径、绝对路径或临时端口；不伪造证据 hash。  
\- \*\*验收命令：\*\* npm run test:report；npm run test:export；npm run verify:report-hashes。  
\- \*\*预期证据：\*\* JSON round-trip、Markdown 字段覆盖、报告 hash 独立复算。  
\- \*\*通过标准：\*\* 报告可脱离 UI 独立阅读；每个结论可回溯 source/provider 原始 trace。  
\- \*\*失败回退：\*\* 保留 JSON 和最小 Markdown，不删证据链。

\#\#\# T012 — S4 全量自动化、离线、隐私与性能门禁

\- \*\*目标：\*\* 集成 32×2 客户端矩阵、fixtures、mutation、Oracle、API、UI、E2E、网络隔离、性能和 100 次 hash。  
\- \*\*输入：\*\* T001–T011 集成候选 commit。  
\- \*\*输出：\*\* evidence/tests、evidence/offline、evidence/performance、总门禁报告。  
\- \*\*禁止修改：\*\* 门禁任务只执行测试；不得边测边改；不得用真人补测。  
\- \*\*验收命令：\*\*  
  \~\~\~powershell  
  npm ci  
  npm run typecheck  
  npm run build  
  npm test  
  npm run test:client-matrix  
  npm run test:e2e  
  npm run verify:oracle-agreement  
  npm run verify:offline  
  npm run hash:replay \-- \--runs 100  
  npm run benchmark  
  \~\~\~  
\- \*\*预期证据：\*\* stdout/stderr、退出码、64 组合矩阵、Oracle 对照、网络拦截日志、性能 CSV、100 次 hash。  
\- \*\*通过标准：\*\* 32/32 fixtures；64/64 组合达到预期；Oracle 100%；mutation 检出 100%；clean 误报 0%；外网成功请求 0；hash 100/100；P0/P1=0。  
\- \*\*失败回退：\*\* 每个问题开新 FIX 任务；修复后重跑受影响任务和 T012 全量门禁。

\#\#\# T013 — S5 独立代码审查、修复与复审

\- \*\*目标：\*\* 独立模型新会话只读审查代理、捕获边界、客户端适配器、脱敏、离线、安全、许可证、Oracle 独立性和证据覆盖；修复由其他新会话执行。  
\- \*\*输入：\*\* 冻结候选 commit、项目书、任务 handoff、32 fixtures、64 组合日志、Oracle 报告。  
\- \*\*输出：\*\* evidence/review/independent-review.md、修复任务包、复审报告。  
\- \*\*允许：\*\* 只读审查；发现问题后另开修复会话。  
\- \*\*禁止：\*\* 审查者直接修改源码；真人评审；以施工者自评替代。  
\- \*\*验收命令：\*\* npm run verify:release；npm run verify:oracle-agreement；npm run verify:offline；npm run hash:replay \-- \--runs 100。  
\- \*\*预期证据：\*\* 逐文件审查清单、P0/P1/P2 分类、复现步骤、修复 commit、独立复审日志。  
\- \*\*通过标准：\*\* P0=0、P1=0；P2 有非阻断记录；T012 全量门禁仍通过。  
\- \*\*失败回退：\*\* 新开修复卡；修复后回到 T012 全量回归，再由独立会话复审。

\#\#\# T014 — S5 冻结、打包、哈希与终审交接

\- \*\*目标：\*\* 从冻结 commit 重建 source/dist、依赖清单、SHA256SUMS、Review Index 和分批审查包；完成 Drive 归档。  
\- \*\*输入：\*\* T012、T013 通过版本。  
\- \*\*输出：\*\* source.zip、dist.zip、SHA256SUMS.txt、source-manifest.csv、RELEASE\_NOTES.md、REVIEW\_INDEX.md、REVIEW\_PACK\_XX.md、测试日志和截图。  
\- \*\*禁止修改：\*\* 打包后不修改源码；不将未验证结果标记 PASS；不上传真实密钥或用户数据。  
\- \*\*验收命令：\*\* npm run build；npm run verify:release；npm run verify:hashes；npm run verify:review-coverage。  
\- \*\*预期证据：\*\* commit id、源码树 hash、source/dist hash、ZIP 解压逐文件 hash、文件清单、review coverage、Drive 回读 hash。  
\- \*\*通过标准：\*\* source.zip 与冻结 commit 逐文件一致；dist 可离线运行；交付齐全；Review Pack 覆盖关键源码和配置；等待 ChatGPT 在本 P018 立项对话独立终审。  
\- \*\*失败回退：\*\* hash 不一致即丢弃发布包，从冻结 commit 重建；不得手工修改 ZIP 内容。

\#\# 6\. Fixtures 与 Oracle 交付合同

\#\#\# 6.1 32 fixtures 固定分组

\- DC-001–006：文本；  
\- DC-007–012：嵌套 JSON；  
\- DC-013–018：图片占位；  
\- DC-019–026：结构化结果；  
\- DC-027–032：错误响应。

每组包含 fixture JSON、预期 facts、expectedDisposition、客户端投影合同、预期分类和 SHA-256。

\#\#\# 6.2 Mutation Suite

至少覆盖：  
\- DROP\_FIELD；  
\- DUPLICATE\_FACT；  
\- REWRITE\_VALUE；  
\- CONFLICT\_VALUE。

每个变异记录 mutation id、parent fixture id、变异操作、受影响 factId、预期分类和 mutation hash。Mutation Suite 不替代 32 组原始 golden fixtures。

\#\#\# 6.3 独立 Oracle 要求

\- Python 3.12+ 标准库独立实现；  
\- 不导入 TypeScript 生产代码、不调用生产 HTTP API 获取分类；  
\- 不共享生产 canonicalize、path-extractor、fact-matcher 或 classify；  
\- Oracle 自己读取 fixture truth 和捕获文件，独立提取、比较、分类；  
\- Oracle 自身必须有 golden tests，expected 不得由生产分类器生成；  
\- 两者结果不一致即 FAIL，不得取平均或人工选择。

\#\# 7\. 接口与文件交接格式

\#\#\# 7.1 标准任务交接包

每个 TASK handoff 至少包含 TASK\_ID、目标、非目标、base commit、输入文件及 SHA-256、允许修改文件、禁止修改文件、接口契约版本、执行命令、预期退出码、输出文件列表、测试日志路径、变更文件清单、失败回退 commit、完成定义和未解决问题。

\#\#\# 7.2 Capture Envelope

至少包含 schemaVersion、runId、fixtureId、client id/version、protocol version、MCP request id/method/tool name、原始 MCP response hash 与文件、Provider endpoint/path/request index、Provider raw body hash 与文件、redaction summary 和 analysis file。

runId 可随机生成，但不得进入确定性分析 hash 输入。临时端口、进程 ID、绝对路径不得进入 canonical report hash。

\#\#\# 7.3 分析报告

每个 fact 记录 factId、sourcePaths、providerPaths、expectedValue、observedValues、multiplicity、classification、witness、fixture hash、source trace hash、provider trace hash 和 oracle verdict。

\#\# 8\. 测试、审查与确定性策略

\#\#\# 8.1 测试层级

1\. 单元：代理帧处理、JSONPath 子集、规范化、分类；  
2\. Fixture：32 组 schema 和 expected truth；  
3\. Mutation：四类字段异常；  
4\. 客户端集成：Cline CLI、Goose CLI；  
5\. E2E：Dashboard 选 fixture 到报告导出；  
6\. Offline：OS 网络隔离、loopback 白名单、外网成功请求 0；  
7\. Determinism：固定捕获集 100 次 hash；  
8\. Performance：离线分析 P95 和 UI 交互基准；  
9\. License/Security：依赖许可、假 key 脱敏、路径与 URL 限制。

\#\#\# 8.2 确定性与 hash

Hash 仅基于固定 fixture、冻结 client version、协议 profile、原始 MCP response hash、原始 Provider body hash、canonical analysis output。

排除时间戳、随机 runId、临时端口、进程 ID、绝对路径、非确定性排序和 UI 状态。

\#\#\# 8.3 64 组合矩阵

每个 fixture 对 Cline 和 Goose 分别运行一次。预期客户端内部处理的错误场景必须明确 expectedDisposition。客户端不能按预期处理不自动算字段丢失；若证据不足，标 CAPTURE\_INCOMPLETE，不得猜测。

\#\#\# 8.4 关键指标

\- fixture coverage 32/32；  
\- client-fixture coverage 64/64；  
\- 字段状态与 Oracle 一致率 100%；  
\- mutation 检出率 100%；  
\- clean golden 误报率 0%；  
\- 字段保留率按客户端分别报告，不把低保留率本身视为 DualChannel 失败；  
\- 100 次 hash 100/100；  
\- 外网成功请求 0；  
\- 真人参与者 0；  
\- USER\_VALUE\_NOT\_MEASURED 保留。

\#\# 9\. 建议命令契约

实际脚本必须在 T001/T002 创建并冻结。以下是命令名称契约；若实现采用不同命令名，须在 T001 记录等价映射并经 Muse 核准。

\~\~\~powershell  
\# Environment  
node \--version  
npm \--version  
python \--version  
cline \--version  
goose \--version  
npm run probe:clients

\# Build and unit tests  
npm ci  
npm run typecheck  
npm run build  
npm test

\# S0  
npm run test:s0:cline  
npm run test:s0:goose  
npm run fixtures:validate  
npm run test:s0:matrix  
python oracle/python/oracle.py \--verify fixtures/ captures/  
npm run hash:replay \-- \--runs 100  
npm run verify:offline

\# Full matrix and E2E  
npm run test:client-matrix  
npm run test:e2e  
npm run verify:oracle-agreement  
npm run benchmark

\# Release  
npm run verify:release  
npm run verify:hashes  
npm run verify:review-coverage  
\~\~\~

\#\# 10\. 模型工种分配建议

Muse 仅根据已实测免费模型清单分配，不预设模型名称或额度。

\| 工种 \| 适合任务 \| 隔离要求 \|  
\|---\|---\|---\|  
\| Node/TypeScript 工程构建者 \| T002、T004、T005、T009、T010、T011 \| 每任务新会话、独立工作树 \|  
\| 测试数据设计者 \| T003、T006 \| 不从生产分类器生成 expected \|  
\| Python Oracle 作者 \| T003、T008 \| 不得看到生产分类代码；独立会话 \|  
\| 协议/客户端集成者 \| T001、T009 \| 临时客户端配置；不得接真实服务 \|  
\| 测试与性能工程师 \| T012 \| 只执行测试，问题另开 FIX 任务 \|  
\| 独立审查者 \| T013 \| 只读审查，不直接修改源码 \|  
\| 修复者 \| 审查发现的 FIX 任务 \| 新会话，输入明确复现步骤 \|  
\| 发布工程师 \| T014 \| 从冻结 commit 打包，不手工改包 \|

\#\# 11\. 风险分级与修复门禁

\- P0：破坏双边捕获、真实服务/模型依赖、零真人/离线约束、原始 pass-through、Oracle 独立性。P0 未清零不得继续。  
\- P1：字段误判、重复镜像误报、脱敏遗漏、客户端矩阵缺口、证据无法关联。P1 未清零不得冻结发布。  
\- P2：小范围 UI 可读性、非关键报告排版、非核心性能优化。可登记非阻断，但不得改变产品边界。  
\- 每个修复任务需 TASK\_ID、复现 fixture、预期分类、修改范围、验收命令、失败回退和证据路径。  
\- 修复后重跑受影响测试与 T012 全量门禁。  
\- 不允许为清零问题放宽零真人、本地离线、S0 或停表条件。

\#\# 12\. 发布冻结、Review Pack 与归档

\#\#\# 12.1 发布目录

\~\~\~text  
P018-dualchannel/  
  00\_spec/  
  01\_source/  
  02\_evidence/  
    environment/  
    s0/  
    fixtures/  
    clients/  
    tests/  
    offline/  
    performance/  
  03\_review/  
    REVIEW\_INDEX.md  
    REVIEW\_PACK\_01.md ...  
  04\_release/  
    source.zip  
    dist.zip  
    SHA256SUMS.txt  
    source-manifest.csv  
    RELEASE\_NOTES.md  
    VERDICT/  
\~\~\~

\#\#\# 12.2 REVIEW\_INDEX 与 REVIEW\_PACK

REVIEW\_INDEX.md 必须列出冻结 commit、所有源码和配置路径、每文件 SHA-256、文件大小、任务归属、测试覆盖和对应 Review Pack 编号。

REVIEW\_PACK\_XX.md 分批提供关键源码全文，避免只提供摘要。至少覆盖代理、Mock LLM、MCP fixture server、捕获、字段提取、分类器、两个客户端 adapter、API、UI、Oracle、测试、package/lock、构建脚本和离线配置。

\#\#\# 12.3 发布哈希合同

\- source.zip 从冻结 commit 生成；  
\- dist.zip 从同一 commit 的锁定依赖构建；  
\- SHA256SUMS.txt 覆盖 source、dist、清单、报告；  
\- 解压 source.zip 后逐文件重算 hash，与冻结 tree 对照；  
\- Drive 上传后重新下载并复算；  
\- 不得只凭文件名、大小或上传成功消息宣称一致。

\#\#\# 12.4 最终交接

Muse 提交 REVIEW\_INDEX、REVIEW\_PACK、32 fixtures 和 mutation suite、独立 Oracle、两客户端 64 组合日志、离线日志、100 次 hash、source/dist hashes、运行截图与演示、依赖和许可证清单、未解决 P2 清单及最终 release commit。

最终终审必须回到 P018 立项对话，由 ChatGPT 独立核查。施工者自评不能代替终审。

\#\# 13\. 发布清单与状态声明

规格交付：  
\- PROJECT\_BOOK.md / .docx；  
\- IMPLEMENTATION\_PLAN.md / .docx；  
\- SPEC\_BUNDLE.zip；  
\- SPEC\_SHA256SUMS.txt。

产品发布：  
\- 可运行源码和 lockfiles；  
\- 32 fixtures \+ mutation suite；  
\- Cline / Goose adapters；  
\- 独立 Oracle；  
\- 自动化测试与 E2E；  
\- 离线与网络隔离日志；  
\- 100 次 hash 报告；  
\- 环境与依赖许可证清单；  
\- REVIEW\_INDEX / REVIEW\_PACK；  
\- source/dist ZIP 与 SHA256SUMS；  
\- README、运行指南、发布说明；  
\- 最终 ChatGPT 独立终审报告。

当前状态：SPEC\_FROZEN / NOT\_IMPLEMENTED。S0 尚未执行；没有任何代码、性能、客户端兼容或用户价值测试结果可宣称通过。

\---

请使用谷歌云盘以及任何需要的插件，如果有了的话就算了。  
