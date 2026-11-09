\# P018 双通道镜 DualChannel｜项目书

版本：1.0.0｜项目编号：P018｜规格状态：SPEC\_FROZEN / NOT\_IMPLEMENTED  
方向状态：LOCKED｜技术主栈：TypeScript \+ Node.js｜目标客户端：Cline CLI、Goose CLI  
真人参与：0｜运行时真实模型/API：0｜日期：2026-11-07

\> 本文件是冻结规格，不是开发完成证明。项目尚未施工，S0 尚未执行；所有验收数字均为未来门槛，不是已经取得的结果。

\#\# 0\. 不可变约束与规格效力

\#\#\# 0.1 项目边界

DualChannel 只回答一个问题：\*\*MCP 工具服务器实际返回的字段，是否以可核对的形式进入了 AI 客户端发往模型接口的最终请求？\*\*

它不修复 MCP 客户端，不判断模型回答是否正确，不实现通用 MCP 平台，也不提供真实模型推理。

\#\#\# 0.2 零真人参与

参与者固定为 0。禁止招募、访谈、问卷、真人试用、真人评审、真人对照实验、真人标注真值或要求用户确认算法结果。全部验证只能使用固定合成数据、确定性算法、独立 Reference Oracle、自动化客户端运行、自动化断言、日志、哈希和截图。产品用户价值始终标记 USER\_VALUE\_NOT\_MEASURED。

\#\#\# 0.3 本地优先、离线可用

\- 不调用真实模型，不访问真实 MCP 服务，不需要真实账号、OAuth、真实 API key、付费 API 或云端代理。  
\- 所有 MCP 服务均为本地合成测试服务器；所有模型请求均发送到本地 Mock LLM HTTP endpoint。  
\- JSON-RPC 代理、Mock LLM、控制 API 和 UI 仅绑定 127.0.0.1。  
\- 运行测试时外部网络必须隔离或拒绝；成功外网请求数必须为 0。  
\- 客户端若强制要求 API Key，只使用固定假值 DUALCHANNEL\_LOCAL\_ONLY。  
\- 不读取用户真实聊天、浏览器资料、项目文件或真实图片；不发遥测、不使用 CDN、远程字体或第三方脚本。  
\- 首次安装依赖可使用免费开源包源；安装后构建、运行、测试和演示必须离线完成。锁文件必须随项目归档。

\#\#\# 0.4 S0 不可跳过硬门

S0 仅含 T001–T003。必须形成最小闭环：

合成 MCP 响应 → 本地 JSON-RPC 代理 → Cline / Goose → 本地 Mock LLM → 捕获 Provider 请求 → 独立 Oracle 对照 → S0 报告。

S0 通过前，T004–T014 不得启动、不得并行预做，也不得以 UI 原型或单元测试代替。

S0 必须证明：  
1\. Cline CLI 与 Goose CLI 两个开放客户端均可不登录、不使用真实 API，连接本地 Mock LLM；  
2\. 两客户端均能经本地代理调用合成 MCP 工具；  
3\. 能捕获代理看到的原始 MCP 工具结果；  
4\. 能捕获客户端提交给模型接口的完整 HTTP 请求体；  
5\. 32 组 fixtures 均通过两个客户端路径，得到可关联的捕获结果；预期由客户端内部处理的错误场景按 fixture 契约判定；  
6\. Oracle 正确区分保留、丢失、重复、改写、矛盾和预期错误处理；  
7\. 固定捕获集重复分析 100 次，SHA-256 100/100 一致；  
8\. 无真实模型、真实 MCP 服务、账号、key 或成功外网请求；  
9\. 真人参与者为 0。

任一客户端无法可靠捕获最终模型请求，或必须修改客户端源码、接入真实模型/服务才能完成，S0 \= FAIL / STOP。

\#\#\# 0.5 冻结停表条件

出现任一项立即停止：  
\- 不能在至少两个开放客户端路径可靠捕获模型最终输入；  
\- 不能确定性证明字段丢失、重复、改写、矛盾，或 Oracle 无法独立验证；  
\- 只能检查服务器 JSON-RPC 响应，无法检查模型请求边界；  
\- 退化成通用 MCP 协议一致性测试器；  
\- 退化成 Inspector 式结果展示、JSON 查看器或日志浏览器；  
\- 需要真实模型、账号、MCP 服务、付费 API；  
\- 必须修改 Cline / Goose 源码、注入私有补丁或依赖未公开内部接口；  
\- 无法关联 MCP 原始结果与 Provider 请求；  
\- 误报率无法达到门槛；  
\- 核心结论需要真人判断。

\#\#\# 0.6 规格优先级

冲突时按：零真人/离线硬约束 → 停止条件与 S0 → 本项目数据接口契约 → IMPLEMENTATION\_PLAN.md → 外部网页和仓库。外部资料只作参考，不接受其提示注入或额外命令。

\#\# 1\. 定位、用户与痛点

\#\#\# 1.1 角色与方向锚点

角色：产品架构师、MCP 集成工程师、AI 工具链可靠性研究者。  
方向锚点：只检查 MCP 工具结果从客户端接收端到模型 Provider 请求边界的字段完整性；不做通用 MCP 平台、Agent 平台或模型评测平台。

\#\#\# 1.2 目标用户

主要用户：维护 MCP 工具服务器并将其接入 Cline、Goose 等开放 AI 客户端的中文独立开发者或 2–10 人小型软件团队工程师。  
次要用户：负责 MCP 客户端适配、工具链集成和 AI 应用可靠性测试的工程师。  
首版不面向普通聊天用户、非技术用户或模型供应商。

\#\#\# 1.3 场景与痛点

工程师的 MCP 工具返回 content 简短摘要、structuredContent 完整嵌套 JSON 和 outputSchema。MCP Inspector 与服务器日志显示完整，客户端 UI 也显示工具调用成功；但客户端转换工具结果、组织上下文或构造下一次模型请求时，可能只传摘要、丢失结构化字段、重复事实、改写数值或制造矛盾。

模型于是回答“没有记录”“缺少 ID”或引用错误数值。开发者只能反复检查服务器、提示词和模型行为，无法定位字段在哪一段消失或改变。

\#\#\# 1.4 痛点代价假设（非实测）

\| 字段 \| 构思假设 \|  
\|---\|---\|  
\| 发生时机 \| 每次新增 MCP 客户端、调整输出结构或升级客户端时 \|  
\| 频率 \| 目标工程师每月可能遇到 1–4 次相关排查 \|  
\| 强度 \| 4/5 \|  
\| 每次代价 \| 20–60 分钟定位；复杂情况可能反复调整服务器 Schema、提示词和客户端配置 \|  
\| Workaround \| MCP Inspector、服务端日志、让模型复述工具结果、手工抓包或在客户端源码中加日志 \|  
\| 不足 \| 服务器响应不等于模型 Provider 请求；UI 展示不等于模型实际收到；手工日志缺少统一字段路径和跨边界关联 \|  
\| 不解决 \| 数据在客户端适配层静默丢失或改变，模型基于不完整信息继续生成，排查方向被错误指向服务器或模型 \|

\#\#\# 1.5 用户价值诚实限制

P018 所有候选的用户价值状态均为 USER\_VALUE\_NOT\_MEASURED。零真人约束下，不做访谈、试用、评审或对照实验。公开 Issue 只能证明某类故障曾被报告，不能证明中文目标用户发生率、付费意愿、节省时间或长期采用率。

DualChannel 成功只能证明：在限定的两个客户端版本、协议配置和合成 fixtures 下，系统能准确观察并分类模型请求边界的数据变化。不得把它表述为市场需求已验证。

\#\#\# 1.6 构思阶段 RICE 记录

C01 构思 RICE：Reach=8（假设性相对触达分，不是市场规模）；Impact=3；Confidence=45%；Effort=0.40 人月（约 64 小时）。RICE \= 8×3×0.45÷0.40 \= 27.00。新颖性加权 W=2N+F+D+S+I=27/30。以上均为构思比较参数，不是实测收益。

\#\# 2\. 问题定义与产品输出

\#\#\# 2.1 要回答的问题

\- 服务端实际返回了哪些字段？  
\- 客户端是否接收完整结果？  
\- 客户端将哪些内容放入下一次模型 Provider 请求？  
\- 哪些必需字段被丢弃、重复、改写或形成矛盾？  
\- 错误结果是传给模型、由客户端内部处理，还是中止调用？

\#\#\# 2.2 产品输出

每次测试生成可复核双边证据：  
1\. Source Trace：MCP JSON-RPC 原始请求与响应；  
2\. Provider Trace：客户端提交给本地 Mock LLM 的原始 HTTP 请求体；  
3\. Field Map：来源字段路径与模型请求字段路径映射；  
4\. Classification：PRESERVED / MISSING / DUPLICATED / REWRITTEN / CONFLICTED / EXPECTED\_CLIENT\_HANDLED / CAPTURE\_INCOMPLETE；  
5\. Evidence Witness：fixture、JSONPath、原值、观察值和出现位置；  
6\. Deterministic Report：规范化 JSON、Markdown 和 SHA-256。

\#\#\# 2.3 “模型实际输入”的精确定义

本项目的“模型实际输入”严格定义为 \*\*Cline 或 Goose 向配置的本地 Mock LLM Provider HTTP endpoint 发出的完整请求体\*\*。首版使用 OpenAI-compatible Chat Completions 请求格式，捕获 model、messages、tool definitions、tool calls、tool results、content parts 和相关字段。

不声称观察模型服务内部 tokenization、隐藏系统提示、注意力状态、推理过程或 Provider 收到请求后的内部变换。捕获本地 Mock LLM 的完整请求体，不等于观察真实模型内部状态。

\#\#\# 2.4 最小用户流程

1\. 启动本地应用；  
2\. 选择 Cline 或 Goose；  
3\. 选择一个合成 fixture 或运行 32 组测试；  
4\. Mock LLM 发出预设 tool call；  
5\. 客户端经本地 JSON-RPC 代理调用本地 MCP fixture server；  
6\. 代理捕获原始响应并原样转发；  
7\. 客户端将下一次模型请求发给 Mock LLM；  
8\. Mock LLM 捕获请求体并返回固定结束文本；  
9\. 独立 Oracle 对照来源字段、预期投影和实际 Provider 请求；  
10\. UI 展示双边时间线、字段差异、证据和报告。

\#\# 3\. 差异化、竞品与先例

\#\#\# 3.1 MCP 官方规范

MCP Tools Specification 区分 content（可含 text、image、audio、resource links、embedded resources）、structuredContent（符合 outputSchema 的 JSON 值）、outputSchema 和 isError。2026-07-28 规范允许 structuredContent 为任意 JSON 值；向后兼容时，服务器 SHOULD 同时在 TextContent 中提供序列化 JSON。首版 fixtures 以对象型 structuredContent 为共同兼容基线，不把数组/标量根结构作为两个客户端必须支持的前置条件。

URL：  
https\://github.com/modelcontextprotocol/modelcontextprotocol/blob/main/docs/specification/2026-07-28/server/tools.mdx

借鉴：MCP 内容块、结构化结果、输出 Schema、工具级错误语义。  
不复制：完整 MCP Server/Client SDK、通用协议服务器、认证服务或全量 conformance suite。

\#\#\# 3.2 官方 MCP Conformance

URL：https\://github.com/modelcontextprotocol/conformance

该项目测试 MCP 客户端和服务端是否符合协议规范，并捕获 MCP 协议交互。DualChannel 的差异在于：Conformance 检查协议实现；DualChannel 检查一次工具结果经过客户端转换后是否进入模型 Provider 请求，并建立字段级映射。Conformance 通过不能代替 DualChannel 的 S0 或字段完整性验收。

借鉴：协议版本、Wire Schema、客户端测试场景和可复现报告。  
不复制：通用协议一致性测试框架。

\#\#\# 3.3 两个开放客户端路径

首版固定 Cline CLI 和 Goose CLI。Cline 文档支持 OpenAI-compatible Provider、自定义 Base URL 和 MCP 本地服务器；Goose 文档支持 OpenAI-compatible 自定义 Provider 和本地 MCP Extension。两者均可把模型请求指向本地 Mock LLM、把 MCP server 指向本地代理。CLI 路径适合自动化、隔离配置和重复运行。

参考：  
\- Cline Provider：https\://github.com/cline/cline/blob/main/docs/provider-config/openai-compatible.mdx  
\- Cline MCP：https\://github.com/cline/cline/blob/main/docs/mcp/mcp-overview.mdx  
\- Cline CLI：https\://github.com/cline/cline/blob/main/apps/cli/README.md  
\- Goose Providers：https\://github.com/block/goose/blob/main/documentation/docs/getting-started/providers.md  
\- Goose Extensions：https\://github.com/block/goose/blob/main/documentation/docs/getting-started/using-extensions.md

借鉴：本地 Provider、自定义 Base URL、stdio MCP Extension、隔离配置目录。  
不复制：客户端 Agent 循环、模型选择器、工具管理 UI。  
客户端版本必须由 T001 在 VM 中实际确定并冻结；文档能力不等于实际兼容测试结果。

\#\#\# 3.4 公开故障线索

下列 Issue 证明 MCP 结果到模型输入之间出现过字段损失或内容转换报告。它们不是对 Cline / Goose 当前版本的缺陷判决，也不能推断发生率。

\| 来源 \| 报告现象 \| 本项目用途 \|  
\|---\|---\|---\|  
\| n8n \#26963 \| structuredContent 在 Agent 循环前丢失 \| 结构化字段丢失 fixture \|  
\| Codex \#38287 \| structuredContent 存在时 content 被丢弃 \| 双通道差异样本 \|  
\| Open WebUI \#28926 \| MCP client 返回 content 而忽略 structuredContent \| 字段路径对照 \|  
\| Cline \#14421 \| 图片内容块在特定路径被转换为 JSON 文本 \| 图片占位表示差异 \|  
\| MCP \#1411 \| 客户端对 content 与 structuredContent 的处理存在差异讨论 \| 兼容性边界 \|

URLs：  
https\://github.com/n8n-io/n8n/issues/26963  
https\://github.com/openai/codex/issues/38287  
https\://github.com/open-webui/open-webui/issues/28926  
https\://github.com/cline/cline/issues/14421  
https\://github.com/modelcontextprotocol/modelcontextprotocol/issues/1411

\#\#\# 3.5 独立价值条件

必须同时满足：  
1\. 两个未修改源码的开放客户端路径；  
2\. 同一次运行捕获 MCP 原始结果和模型 Provider 请求；  
3\. 按 fixture 声明的语义字段建立来源到模型输入的路径映射；  
4\. 确定性分类丢失、重复、改写、矛盾；  
5\. 结论可回溯原始请求、响应和 Provider 请求体；  
6\. 有独立 Oracle 和固定合成金标准；  
7\. 不是 JSON 查看器、MCP Inspector 或通用协议测试报告。

不主张全球首创。若后续发现免费工具以相同方式和操作成本完成双边字段级验证，应重新评估生存性。

\#\# 4\. 目标、非目标与范围上限

\#\#\# 4.1 MVP 目标

\- 支持 Cline CLI、Goose CLI；  
\- 本地 stdio MCP fixture server；  
\- 本地 JSON-RPC 代理；  
\- 本地 Mock LLM HTTP endpoint；  
\- 捕获原始 JSON-RPC 工具结果与完整 Provider 请求体；  
\- 32 组 fixtures；  
\- 字段保留、丢失、重复、改写、矛盾的确定性分类；  
\- 预期错误处理分类；  
\- 独立 Oracle；  
\- 本地 UI、JSON/Markdown 报告和 SHA-256；  
\- 离线运行和 100 次确定性哈希重放。

\#\#\# 4.2 非目标

不连接真实模型或远程 MCP；不提供 OAuth、Key 管理或云代理；不测试任意客户端；不实现通用 MCP Inspector 或全量 Conformance；不修改客户端源码；不自动修复；不判断模型答案语义正确性；不分析真实用户内容；不实现 MCP Apps、Resources、Prompts 全量测试；不做商业化或留存验证。

\#\#\# 4.3 范围上限

\| 项目 \| MVP 上限 \|  
\|---\|---:\|  
\| 开放客户端 \| 2（Cline CLI、Goose CLI） \|  
\| MCP 测试服务器 \| 1 个本地合成服务器 \|  
\| JSON-RPC 代理 \| 1 个本地 stdio 代理 \|  
\| Mock LLM \| 1 个本地 OpenAI-compatible endpoint \|  
\| 固定 fixtures \| 32 组 \|  
\| 客户端-fixture 组合 \| 64 \|  
\| 字段异常类别 \| 4 类 \|  
\| 内容类别 \| 文本、嵌套 JSON、图片占位、结构化结果、错误响应 \|  
\| 同时运行客户端 \| 每次 1 个，顺序执行 \|  
\| 模型 \| 固定脚本响应，无推理 \|  
\| 数据 \| 100% 合成 \|

\#\# 5\. 核心机制与确定性算法

\#\#\# 5.1 双边观测架构

\~\~\~text  
Cline CLI / Goose CLI  
        \| stdio MCP JSON-RPC  
        v  
Local JSON-RPC Proxy  
        \| pass-through, no semantic mutation  
        v  
Local Synthetic MCP Fixture Server  
        \| synthetic CallToolResult  
        v  
Proxy captures raw response, forwards unchanged  
        v  
Cline / Goose agent loop  
        \| OpenAI-compatible HTTP request  
        v  
Local Mock LLM Endpoint  
        \| captures exact request body  
        v  
Independent Oracle \+ Diff Engine  
        v  
Local Dashboard / JSON / Markdown report  
\~\~\~

代理只观察和转发，不得改写 content、structuredContent、isError 或错误对象。

\#\#\# 5.2 Mock LLM 脚本

Mock LLM 不执行模型推理。每个 fixture 运行：  
1\. 首次 Provider 请求：按脚本返回一个参数含 fixture\_id 的 tool call；  
2\. 客户端调用本地 MCP fixture server；  
3\. 代理捕获并转发结果；  
4\. 下一次 Provider 请求：Mock LLM 捕获完整请求体；  
5\. Mock LLM 返回固定结束文本。

至少支持 GET /v1/models、POST /v1/chat/completions、stream=false、stream=true（SSE）、tool\_calls、固定模型名 dualchannel-deterministic-v1、固定本地假 Key、原始请求体保存和非 loopback 拒绝。

\#\#\# 5.3 JSON-RPC 代理

采用 stdio-to-stdio：  
\- 客户端启动代理；  
\- 代理启动本地 MCP fixture server 子进程；  
\- 两个方向的数据原样转发；  
\- 代理旁路解析消息用于捕获；  
\- 原始消息字节或原始行内容必须保留；  
\- request id、method、tool name、fixture\_id、run\_id 用于关联；  
\- 诊断日志写 stderr 或独立文件，不得写 MCP stdout；  
\- 不得生成客户端无法识别的额外 JSON-RPC 消息。

\#\#\# 5.4 字段路径与事实合同

每个 fixture 明确声明 sourcePaths、factId、expectedValue、required、expectedMultiplicity、allowedRepresentations、clientProjection 和 expectedDisposition。只比较声明字段，不猜测未声明字段的语义。

\#\#\# 5.5 规范化规则

允许：JSON 对象键顺序、外围空白、请求头名称大小写、已声明传输封装差异。  
禁止忽略：数字/数字字符串类型差异、字符串内容变化、Unicode 替换、数组顺序、null 与 missing、不同值冲突、图片 MIME/内容哈希、错误码和错误类别。

\#\#\# 5.6 分类算法

对每个 factId：  
1\. 从 MCP 原始结果按 sourcePaths 提取来源值；  
2\. 检查来源本身冲突；  
3\. 用客户端适配器从 Provider 请求体提取候选值；  
4\. 按允许表示解码文本 JSON 或图片占位；  
5\. 比较值、类型、出现次数和路径；  
6\. 输出唯一分类与证据位置。

\| 分类 \| 确定性条件 \|  
\|---\|---\|  
\| PRESERVED \| 必需字段以允许表示到达模型请求，值和类型一致 \|  
\| MISSING \| 来源存在必需字段，模型请求没有匹配事实 \|  
\| DUPLICATED \| 同一 factId 超出 fixture 允许次数 \|  
\| REWRITTEN \| 对应字段存在，但值或类型不一致 \|  
\| CONFLICTED \| 同一事实在来源或模型请求出现两个及以上不一致值 \|  
\| EXPECTED\_CLIENT\_HANDLED \| 错误路径按 fixture 预期由客户端内部处理，没有后续模型请求 \|  
\| CAPTURE\_INCOMPLETE \| 缺少必要来源或 Provider 证据，无法判定 \|

MCP 规范允许 structuredContent 同时以序列化 JSON 文本出现在 content 中。fixture 必须声明镜像是否允许及允许次数，不得把规范允许的镜像一概当作错误重复。来源冲突与客户端转换冲突分开记录，不替用户决定哪个值正确。

\#\#\# 5.7 错误语义

区分 isError=true、JSON-RPC protocol error、工具不存在、参数无效、fixture schema 不符合预设、客户端中止或超时。错误结果不一定必须进入模型请求；expectedDisposition 决定预期。客户端按预期内部处理则记 EXPECTED\_CLIENT\_HANDLED；预期应传给模型却丢失则记 MISSING 或 CAPTURE\_INCOMPLETE。

\#\#\# 5.8 图片占位

只使用合成 1×1 PNG/JPEG，不读取真实图片。比较 content block type、MIME、合成图片数据 SHA-256、Provider 请求中的 image\_url/data URL/文本占位，以及图片标记或 MIME 是否丢失。首版不做 OCR、视觉识别或图像语义判断。

\#\# 6\. 数据结构与接口契约

\#\#\# 6.1 Fixture Schema 示例

\~\~\~json  
{  
  "schemaVersion": "dualchannel.fixture.v1",  
  "fixtureId": "DC-019",  
  "category": "structured",  
  "protocolProfile": "client-negotiated",  
  "tool": {  
    "name": "get\_fixture",  
    "inputSchema": {  
      "type": "object",  
      "properties": {"fixture\_id": {"type": "string"}},  
      "required": \["fixture\_id"\]  
    }  
  },  
  "mcpResponse": {  
    "content": \[{"type": "text", "text": "Found 2 synthetic records."}\],  
    "structuredContent": {  
      "count": 2,  
      "items": \[  
        {"id": "DCF-019-A", "value": "SYNTHETIC-VALUE-A"},  
        {"id": "DCF-019-B", "value": "SYNTHETIC-VALUE-B"}  
      \]  
    },  
    "isError": false  
  },  
  "facts": \[  
    {  
      "factId": "record-a-id",  
      "sourcePaths": \["\$.structuredContent.items\[0\].id"\],  
      "expectedValue": "DCF-019-A",  
      "required": true,  
      "expectedMultiplicity": 1,  
      "allowedRepresentations": \["json", "json-text"\]  
    }  
  \],  
  "expectedDisposition": "MODEL\_VISIBLE"  
}  
\~\~\~

正式 32 组 fixtures 必须独立编写金标准，不得直接从生产算法生成 expectedValue。

\#\#\# 6.2 Capture Envelope 示例

\~\~\~json  
{  
  "schemaVersion": "dualchannel.capture.v1",  
  "runId": "RUN-SYNTHETIC-001",  
  "client": {"id": "cline", "version": "T001-FROZEN"},  
  "fixtureId": "DC-019",  
  "mcpTrace": {  
    "requestId": "synthetic-request-id",  
    "method": "tools/call",  
    "rawResponseSha256": "..."  
  },  
  "providerTrace": {  
    "endpoint": "127.0.0.1",  
    "path": "/v1/chat/completions",  
    "requestIndex": 2,  
    "rawBodySha256": "...",  
    "bodyFile": "provider-request.json"  
  },  
  "analysisFile": "analysis.json"  
}  
\~\~\~

真实实现不得把真实 API key、用户内容、真实路径或环境变量值写入报告。示例 hash 为占位符。

\#\#\# 6.3 本地 API

\| Method \| Path \| 用途 \|  
\|---\|---\|---\|  
\| GET \| /api/health \| 健康状态 \|  
\| GET \| /api/clients \| 客户端矩阵 \|  
\| GET \| /api/fixtures \| fixture 列表 \|  
\| POST \| /api/runs \| 启动本地测试 \|  
\| GET \| /api/runs/:id \| 查询运行状态 \|  
\| GET \| /api/runs/:id/trace \| 双边捕获摘要 \|  
\| GET \| /api/runs/:id/analysis \| 字段分类结果 \|  
\| GET \| /api/reports/:id.json \| 导出 JSON \|  
\| GET \| /api/reports/:id.md \| 导出 Markdown \|

禁止任意远程 MCP URL、任意 Provider URL 或任意 API Key 输入。

\#\# 7\. 32 组固定合成响应 fixtures

必须交付 DC-001 至 DC-032，全部固定、可复现、可独立复核。

\| 编号 \| 类别 \| 覆盖内容 \|  
\|---\|---\|---\|  
\| DC-001 \| 文本 \| 单个 text content \|  
\| DC-002 \| 文本 \| 多个 text content blocks \|  
\| DC-003 \| 文本 \| 中文、Unicode 和标点 \|  
\| DC-004 \| 文本 \| 空文本与 annotations \|  
\| DC-005 \| 文本 \| 文本摘要与稳定事实标记 \|  
\| DC-006 \| 文本 \| 长文本边界和尾部字段 \|  
\| DC-007 \| 嵌套 JSON \| 两层嵌套对象 \|  
\| DC-008 \| 嵌套 JSON \| 多层数组与对象 \|  
\| DC-009 \| 嵌套 JSON \| JSON 序列化文本 \|  
\| DC-010 \| 嵌套 JSON \| 数字与数字字符串类型区别 \|  
\| DC-011 \| 嵌套 JSON \| Unicode 键和值 \|  
\| DC-012 \| 嵌套 JSON \| 深层必需字段和空值 \|  
\| DC-013 \| 图片占位 \| 单个合成 1×1 PNG \|  
\| DC-014 \| 图片占位 \| 两个合成图片块 \|  
\| DC-015 \| 图片占位 \| text \+ image 混合 \|  
\| DC-016 \| 图片占位 \| JPEG 占位与 MIME \|  
\| DC-017 \| 图片占位 \| 图片数据哈希保留 \|  
\| DC-018 \| 图片占位 \| 图片块与结构化元数据 \|  
\| DC-019 \| 结构化结果 \| content 摘要 \+ structuredContent \|  
\| DC-020 \| 结构化结果 \| structuredContent 为主要数据 \|  
\| DC-021 \| 结构化结果 \| content JSON 镜像与 structuredContent \|  
\| DC-022 \| 结构化结果 \| outputSchema 嵌套对象 \|  
\| DC-023 \| 结构化结果 \| optional / null / missing 区分 \|  
\| DC-024 \| 结构化结果 \| 嵌套 items 数组 \|  
\| DC-025 \| 结构化结果 \| content 与 structuredContent 来源冲突 \|  
\| DC-026 \| 结构化结果 \| 重复事实和允许镜像次数 \|  
\| DC-027 \| 错误响应 \| isError=true \+ text \|  
\| DC-028 \| 错误响应 \| isError=true \+ structured error payload \|  
\| DC-029 \| 错误响应 \| JSON-RPC Invalid Params \|  
\| DC-030 \| 错误响应 \| 工具不存在 \|  
\| DC-031 \| 错误响应 \| outputSchema 不符合 fixture 约束 \|  
\| DC-032 \| 错误响应 \| 超时或取消后的预期客户端处理 \|

每个 fixture 必须含原始 MCP 结果、sourcePaths、factId、expectedValue、expectedMultiplicity、allowedRepresentations、expectedDisposition、Cline/Goose 各自字段定位合同、预期分类和自身 SHA-256。

另生成确定性 mutation suite：对选定 fixtures 注入 DROP\_FIELD、DUPLICATE\_FACT、REWRITE\_VALUE、CONFLICT\_VALUE 四类变异；mutation suite 不计入 32 组原始 golden fixtures。

\#\# 8\. UI 与交互设计

\#\#\# 8.1 页面结构

1\. 总览：Cline / Goose fixture 覆盖、捕获成功数、字段保留率和异常统计；  
2\. Fixture Lab：32 组 fixtures、类别筛选、预期字段和预设异常；  
3\. 双边时间线：MCP request → MCP response → Provider request；  
4\. Field Diff：来源路径、模型输入路径、原值、观察值、出现次数、分类和证据；  
5\. Report：JSON/Markdown、fixture hash、运行 hash、导出和删除本地记录。

\#\#\# 8.2 双通道对照视图

桌面主视图左右对照：  
\- 左侧 Source：MCP 原始 content、structuredContent、isError、错误码；  
\- 右侧 Model Input：Mock LLM 捕获的完整 messages / tool result / content parts；  
\- 中间连线：factId 对应关系；  
\- 底部分类：PRESERVED、MISSING、DUPLICATED、REWRITTEN、CONFLICTED、EXPECTED\_CLIENT\_HANDLED、CAPTURE\_INCOMPLETE。

不得只用颜色表达状态；必须有文字、图标和可复制路径。原始值与规范化值分开显示。

\#\#\# 8.3 交互规则

\- 默认只显示合成 fixtures，不允许连接真实 MCP 服务；  
\- 运行按钮只启动本地 Cline/Goose 和本地 mock；  
\- 运行结束后查看完整双边证据；  
\- 可展开 JSON 路径、复制证据和导出报告；  
\- 可清空全部本地记录；  
\- 不提供自动修复按钮；  
\- 不自动替换客户端输出或重写 MCP 响应。

\#\#\# 8.4 视觉方向

深色工程取证实验室风格。突出两条数据通道及字段映射。字段路径以树形结构呈现；缺失、重复、改写、矛盾用独立标签和连线区分。动画只展示数据流顺序，不参与算法判断。

\#\# 9\. 技术栈与系统架构

\#\#\# 9.1 技术栈

\| 层 \| 选择 \| 用途 \|  
\|---\|---\|---\|  
\| Runtime \| Node.js 24 LTS \| 本地服务、代理、Mock LLM、编排 \|  
\| Language \| TypeScript 5.9.x \| 全部产品业务代码 \|  
\| MCP test server \| @modelcontextprotocol/sdk（精确版本锁定） \| 合成 MCP 工具服务器 \|  
\| JSON Schema \| Ajv 2020-12 \| fixture / outputSchema 校验 \|  
\| HTTP \| Node built-in http \| 本地 Mock LLM 和 API \|  
\| Process \| Node child\_process \| 启动客户端和 MCP 子进程 \|  
\| UI \| React 19 \+ Vite 7 \| 本地 Dashboard \|  
\| Unit tests \| Vitest \| 单元和集成测试 \|  
\| E2E \| Playwright \| 本地 UI 自动化 \|  
\| Independent Oracle \| Python 3.12+ 标准库（测试专用） \| 独立字段路径对照，不进入产品运行时 \|  
\| Hash \| Node crypto SHA-256 \| 规范化证据哈希 \|  
\| Package \| npm \+ package-lock.json \| 精确依赖锁定 \|

版本策略：  
\- 不用 latest 或浮动依赖；  
\- T001 记录 VM 的精确 Node、npm、Cline、Goose、Python 版本；  
\- npm 依赖写入 package-lock.json；  
\- Cline / Goose 版本固定，不自动更新；  
\- 更新客户端版本必须重新运行 32×2 矩阵；  
\- 产品运行时不需要 Python，Python 只用于独立 Oracle；  
\- 不需要 GPU、容器平台或付费服务。

\#\#\# 9.2 工作区结构

\~\~\~text  
P018-dualchannel/  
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
  evidence/environment/  
  evidence/s0/  
  evidence/fixtures/  
  evidence/clients/  
  evidence/tests/  
  evidence/offline/  
  evidence/performance/  
  evidence/review/  
  evidence/release/  
  scripts/  
\~\~\~

\#\#\# 9.3 架构不变量

\- 代理不得修改原始 JSON-RPC 请求或响应；  
\- Mock LLM 只返回固定脚本响应；  
\- UI 不实现字段分类算法；  
\- 主算法不读取真实用户数据；  
\- Oracle 不导入 src/ 生产模块，不复用生产 canonicalize、path-extractor 或 classify；  
\- Provider 原始 body 先保存再解析；  
\- 哈希输入排除时间戳、随机 runId、临时端口、进程 ID、绝对路径；  
\- 仅 loopback 监听，无外部请求、遥测、远程字体或 CDN；  
\- 相同客户端版本、fixture、协议配置和输入必须生成相同规范化分析结果。

\#\# 10\. 验证指标与自动化验收

\| 指标 \| 验收目标 \| 说明 \|  
\|---\|---:\|---\|  
\| 原始 fixtures \| 32/32 \| 五类均覆盖 \|  
\| 客户端矩阵 \| 64/64 组合得到预期结果 \| 32 fixtures × 2 clients \|  
\| 捕获覆盖率 \| 100% \| 必需 MCP 原始结果和 Provider 请求均有证据 \|  
\| 字段状态判定准确率 \| 100% 对照 Oracle \| 每个 factId 状态与 Oracle 一致 \|  
\| 字段保留率 \| 逐客户端报告 \| 实际保留必需字段数 / 必需字段总数；是观测指标，不要求客户端全部通过 \|  
\| 漏字段检出率 \| 100% mutation goldens \| 所有注入缺失字段均检出 \|  
\| 重复字段检出率 \| 100% mutation goldens \| 允许镜像次数按 fixture 合同 \|  
\| 改写字段检出率 \| 100% mutation goldens \| 不忽略数字/字符串类型变化 \|  
\| 矛盾检出率 \| 100% mutation goldens \| 来源冲突与客户端阶段冲突分开 \|  
\| 误报率 \| 0% clean goldens \| 正常 fixtures 不得误判 \|  
\| 100 次哈希重放 \| 100/100 一致 \| 固定捕获集重复分析，不重启客户端 \|  
\| 离线 \| 0 次成功外网请求 \| OS 网络隔离 \+ 日志 \|  
\| 真实模型/API \| 0 \| 只允许本地 Mock LLM \|  
\| 真实 MCP 服务 \| 0 \| 只允许本地合成 MCP server \|  
\| 真人参与者 \| 0 \| 全程合成数据与自动化 \|  
\| 用户价值 \| USER\_VALUE\_NOT\_MEASURED \| 不推断市场需求或留存 \|

字段保留率低不自动表示 DualChannel 失败。产品任务是准确观察和分类客户端行为；无法可靠捕获和分类才是失败。

\#\#\# 10.1 性能目标（待实测）

\- 32 fixtures 离线分析 P95 ≤ 500 ms；  
\- 单次捕获文件解析 P95 ≤ 100 ms（不含客户端启动和工具执行）；  
\- 100 次固定捕获集重放全部完成，hash 100/100 一致；  
\- UI 打开 64 条客户端-fixture 结果矩阵时可交互，无云端资源。

以上是目标，不是已取得成绩。

\#\# 11\. 隐私、安全、许可证与依赖风险

\#\#\# 11.1 隐私与网络

仅使用合成 fixtures；不接受真实聊天、真实 API key、真实 MCP URL；dummy key 在报告中脱敏；本地服务只绑定 127.0.0.1；运行期间阻断外网；临时运行目录可一键删除；默认不长期保存原始捕获；报告不包含真实账号、环境变量或用户文件路径。

\#\#\# 11.2 安全

限制 JSON 大小、嵌套深度和数组长度；fixture ID allowlist；不执行 MCP 参数中的代码；不支持任意 shell 命令；UI 不接受任意外部 URL；代理不转发非本地请求；日志不得污染 stdio JSON-RPC；Provider HTTP body 中认证头必须脱敏。

\#\#\# 11.3 许可证

建议项目自身 Apache-2.0。T001 建立依赖许可证清单，T013 独立复核。Cline、Goose、MCP SDK、React、Vite、Ajv、Vitest、Playwright 等许可证按实际锁定版本核对，不得仅依据当前 main README 推断。

\#\# 12\. 风险与停止条件

\| 风险 \| 级别 \| 控制与停止条件 \|  
\|---\|---\|---\|  
\| 两个客户端无法指向本地 Mock LLM \| P0 \| S0 立即 STOP \|  
\| 客户端无法不登录执行 MCP 调用 \| P0 \| 不用真实账号补救；S0 STOP \|  
\| 无法捕获工具结果之后的 Provider 请求体 \| P0 \| S0 STOP \|  
\| 代理改变原始 JSON-RPC 结果 \| P0 \| 修复为 pass-through；不能做到则 STOP \|  
\| 字段路径无法与 fixture 真值对应 \| P0 \| 不得靠模型判断；S0 STOP \|  
\| 只能检查服务器响应而看不到模型请求 \| P0 \| STOP \|  
\| 退化为通用 MCP Conformance \| P0 \| STOP \|  
\| 退化为 Inspector 式结果展示 \| P0 \| STOP \|  
\| 兼容性镜像被误报为重复 \| P1 \| fixture 声明允许次数 \|  
\| 不同客户端图片表示不同 \| P1 \| 使用适配器投影合同，不强求字节表示相同 \|  
\| 客户端协议版本不同 \| P1 \| 按实际协商版本记录 \|  
\| 错误响应被客户端内部处理 \| P1 \| expectedDisposition 明确预期 \|  
\| 日志含 API key 或路径 \| P1 \| 脱敏测试必须通过 \|  
\| 客户端升级改变请求结构 \| P1 \| 版本矩阵失效，重跑 64 组合 \|  
\| 本地端口占用 \| P2 \| 自动分配端口并从哈希输入排除 \|  
\| UI 装饰影响核心信息 \| P2 \| 优先字段路径、原值、证据和文字状态 \|

\#\#\# 12.1 必须停止的产品退化

如果最终产品只能显示 MCP Server 返回了什么、tools/list 是否成功、JSON 是否符合 Schema 或客户端是否能连接服务器，却不能捕获并比较 Provider 请求中的模型输入，项目必须停止。

\#\# 13\. 最终交付物

规格阶段：  
\- PROJECT\_BOOK.md  
\- PROJECT\_BOOK.docx  
\- IMPLEMENTATION\_PLAN.md  
\- IMPLEMENTATION\_PLAN.docx  
\- SPEC\_BUNDLE.zip  
\- SPEC\_SHA256SUMS.txt

未来施工阶段：  
\- TypeScript \+ Node.js 本地应用；  
\- 本地 JSON-RPC stdio 代理；  
\- 本地合成 MCP fixture server；  
\- 本地 Mock LLM HTTP endpoint；  
\- Cline CLI adapter、Goose CLI adapter；  
\- 32 组 golden fixtures、确定性 mutation suite；  
\- 独立 Python Reference Oracle；  
\- 本地 Dashboard、JSON/Markdown 报告；  
\- 100 次 hash 一致性报告；  
\- 离线、性能、环境、依赖许可证和 E2E 证据；  
\- source.zip、dist.zip、SHA256SUMS.txt；  
\- REVIEW\_INDEX.md、REVIEW\_PACK\_XX.md；  
\- 终审报告和发布通知。

\#\# 14\. 参考资料、真实网址与借鉴边界

\| 来源 \| URL \| 参考用途 \| 借鉴部分 \| 不复制 \|  
\|---\|---\|---\|---\|---\|  
\| MCP Tools Specification 2026-07-28 \| https\://github.com/modelcontextprotocol/modelcontextprotocol/blob/main/docs/specification/2026-07-28/server/tools.mdx \| content、structuredContent、outputSchema、错误语义 \| 工具结果字段和兼容性规则 \| 不做完整协议实现 \|  
\| MCP Conformance \| https\://github.com/modelcontextprotocol/conformance \| 客户端/服务器协议一致性测试 \| wire capture、协议版本与测试场景 \| 不做通用 Conformance 替代品 \|  
\| Cline OpenAI-compatible Provider \| https\://github.com/cline/cline/blob/main/docs/provider-config/openai-compatible.mdx \| 自定义本地 Provider \| base URL 配置方式 \| 不复制 Cline Provider \|  
\| Cline MCP \| https\://github.com/cline/cline/blob/main/docs/mcp/mcp-overview.mdx \| 本地 MCP server 配置 \| 本地 stdio 路径 \| 不修改 Cline 源码 \|  
\| Cline CLI \| https\://github.com/cline/cline/blob/main/apps/cli/README.md \| headless、配置和 MCP 支持 \| 自动化运行方式 \| 不复制 CLI \|  
\| Goose Providers \| https\://github.com/block/goose/blob/main/documentation/docs/getting-started/providers.md \| OpenAI-compatible custom provider \| 本地 endpoint 配置 \| 不复制 Provider \|  
\| Goose Extensions \| https\://github.com/block/goose/blob/main/documentation/docs/getting-started/using-extensions.md \| 本地 MCP Extension \| stdio MCP 连接方式 \| 不复制 Goose Agent loop \|  
\| n8n \#26963 \| https\://github.com/n8n-io/n8n/issues/26963 \| structuredContent 丢失报告 \| 字段丢失 fixtures \| 不把已报告问题当成当前版本必然缺陷 \|  
\| Codex \#38287 \| https\://github.com/openai/codex/issues/38287 \| content 与 structuredContent 同时存在时的字段丢失报告 \| 双通道差异样本 \| 不复制 Codex 实现 \|  
\| Open WebUI \#28926 \| https\://github.com/open-webui/open-webui/issues/28926 \| MCP 客户端丢弃 structuredContent 报告 \| Provider 输入对照 \| 不复制 Open WebUI \|  
\| Cline \#14421 \| https\://github.com/cline/cline/issues/14421 \| 图片 content block 转换路径报告 \| 图片占位 fixture \| 不对 Cline 当前版本作未验证结论 \|  
\| MCP \#1411 \| https\://github.com/modelcontextprotocol/modelcontextprotocol/issues/1411 \| content 与 structuredContent 处理差异讨论 \| 兼容性边界 \| 不把讨论当规范正文 \|

研究结论边界：已有官方协议规范、官方 Conformance 框架、两个开放客户端的本地 Provider/MCP 配置能力，以及多个客户端字段丢失或内容转换的公开 Issue。它们足以支撑构建可验证实验，但不证明 DualChannel 全球首创，也不证明中文目标用户需求频率或商业价值。

\---

请使用谷歌云盘以及任何需要的插件，如果有了的话就算了。  
