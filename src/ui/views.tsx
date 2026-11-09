// T010 — the five Dashboard views. Display only: every classification
// shown here comes from the T008 classifier via the API; this file
// contains no classification logic.

import { useState } from "react";
import {
  CLASSIFICATION_META,
  CLASSIFICATIONS,
  categoryLabel,
  formatPct,
  formatValue,
  type Classification,
} from "./labels";
import {
  deleteRun,
  fetchReportJson,
  fetchReportMarkdown,
  type Analysis,
  type ClientMatrix,
  type FixtureSummary,
  type RunRecord,
  type Trace,
} from "./api";

// ---------- shared bits ----------

export function ClassificationTag({ value }: { value: Classification }) {
  const meta = CLASSIFICATION_META[value];
  return (
    <span className={`tag tag-${value.toLowerCase()}`} title={meta.description}>
      {meta.label}
    </span>
  );
}

function CountsTable({ counts }: { counts: Record<Classification, number> }) {
  return (
    <table className="data-table">
      <thead>
        <tr>
          <th>分类</th>
          <th>说明</th>
          <th>数量</th>
        </tr>
      </thead>
      <tbody>
        {CLASSIFICATIONS.map((c) => (
          <tr key={c}>
            <td data-label="分类">
              <ClassificationTag value={c} />
            </td>
            <td data-label="说明">{CLASSIFICATION_META[c].description}</td>
            <td data-label="数量">{counts[c] ?? 0}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// ---------- 1. Overview ----------

export function OverviewView({
  matrix,
  fixtures,
}: {
  matrix: { clients: ClientMatrix[]; total: number; factsTotal: number; classificationCounts: Record<Classification, number> } | null;
  fixtures: FixtureSummary[];
}) {
  if (!matrix) return <p>正在加载总览…</p>;
  const byCategory: Record<string, number> = {};
  for (const f of fixtures) byCategory[f.category] = (byCategory[f.category] ?? 0) + 1;
  return (
    <section aria-label="总览">
      <h2>总览 — 64 组合矩阵（T009 证据）</h2>
      <p className="note">
        数据来自本地 T009 捕获证据（32 fixtures × 2 客户端）。字段保留率是观测指标：保留率低不等于 DualChannel 失败，
        产品任务是准确观察并分类客户端行为。用户价值状态：USER_VALUE_NOT_MEASURED。
      </p>
      <div className="cards">
        {matrix.clients.map((c) => (
          <article className="card" key={c.id}>
            <h3>
              {c.id === "cline" ? "Cline CLI" : "Goose CLI"} <span className="muted">v{c.version}</span>
            </h3>
            <dl className="stats">
              <div>
                <dt>Fixture 覆盖</dt>
                <dd>
                  {c.captures} / {c.fixtures}
                </dd>
              </div>
              <div>
                <dt>可关联捕获</dt>
                <dd>
                  {c.linkable} / {c.captures}
                </dd>
              </div>
              <div>
                <dt>符合预期</dt>
                <dd>
                  {c.meetsExpectation} / {c.captures}
                </dd>
              </div>
              <div>
                <dt>必需字段保留率</dt>
                <dd>
                  {formatPct(c.retentionRate)}（{c.preservedRequired} / {c.requiredTotal}）
                </dd>
              </div>
              <div>
                <dt>事实总数</dt>
                <dd>{c.factsTotal}</dd>
              </div>
            </dl>
            <CountsTable counts={c.classificationCounts} />
          </article>
        ))}
      </div>
      <h3>全部组合汇总</h3>
      <p>
        组合总数：{matrix.total}；事实总数：{matrix.factsTotal}；类别分布：
        {Object.entries(byCategory)
          .map(([k, v]) => `${categoryLabel(k)} ${v} 组`)
          .join("、")}
        。
      </p>
      <CountsTable counts={matrix.classificationCounts} />
    </section>
  );
}

// ---------- 2. Fixture Lab ----------

export function FixtureLabView({
  fixtures,
  selectedFixtureId,
  onSelect,
}: {
  fixtures: FixtureSummary[];
  selectedFixtureId: string;
  onSelect: (fixtureId: string) => void;
}) {
  const [filter, setFilter] = useState<string>("all");
  const categories = [...new Set(fixtures.map((f) => f.category))];
  const shown = filter === "all" ? fixtures : fixtures.filter((f) => f.category === filter);
  return (
    <section aria-label="Fixture Lab">
      <h2>Fixture Lab — 32 组合成 fixtures</h2>
      <p className="note">仅展示合成 fixtures；不允许连接真实 MCP 服务。选择一行即在下方视图中查看该组的双边证据。</p>
      <div className="filters" role="group" aria-label="按类别筛选">
        <button type="button" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>
          全部（{fixtures.length}）
        </button>
        {categories.map((c) => (
          <button type="button" key={c} aria-pressed={filter === c} onClick={() => setFilter(c)}>
            {categoryLabel(c)}（{fixtures.filter((f) => f.category === c).length}）
          </button>
        ))}
      </div>
      <table className="data-table">
        <thead>
          <tr>
            <th>Fixture</th>
            <th>类别</th>
            <th>预期处置</th>
            <th>事实</th>
            <th>Cline 预期分类</th>
            <th>Goose 预期分类</th>
            <th>预设异常</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((f) => {
            const clineExp = f.expectedClassification.cline ?? "—";
            const gooseExp = f.expectedClassification.goose ?? "—";
            const preset =
              f.category === "error"
                ? `错误响应：按预期处置 ${f.expectedDisposition} 判定`
                : clineExp !== gooseExp
                  ? "预设异常：双边预期分类不同（见两列）"
                  : `金标准：预期分类 ${clineExp}`;
            return (
              <tr key={f.fixtureId} className={f.fixtureId === selectedFixtureId ? "selected" : undefined}>
                <td data-label="Fixture">
                  <code>{f.fixtureId}</code>
                </td>
                <td data-label="类别">{categoryLabel(f.category)}</td>
                <td data-label="预期处置">
                  <code>{f.expectedDisposition}</code>
                </td>
                <td data-label="事实">
                  {f.facts.map((fact) => (
                    <div key={fact.factId}>
                      <code>{fact.factId}</code>：{formatValue(fact.expectedValue).slice(0, 60)}
                    </div>
                  ))}
                </td>
                <td data-label="Cline 预期分类">{clineExp}</td>
                <td data-label="Goose 预期分类">{gooseExp}</td>
                <td data-label="预设异常">{preset}</td>
                <td data-label="操作">
                  <button type="button" onClick={() => onSelect(f.fixtureId)}>
                    查看
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}

// ---------- 3. Timeline ----------

export function TimelineView({ trace }: { trace: Trace | null }) {
  if (!trace) return <p>请选择客户端与 fixture，时间线将在此显示。</p>;
  const { mcp, provider, correlation } = trace;
  return (
    <section aria-label="双边时间线">
      <h2>
        双边时间线 — {trace.client} / {trace.fixtureId}
      </h2>
      <p className="note">
        关联键：MCP request id <code>{String(correlation.mcpRequestId ?? "—")}</code>；Provider request index{" "}
        <code>{String(correlation.providerRequestIndex ?? "—")}</code>；可关联：
        <strong>{correlation.linkable === true ? "是 linked" : "否"}</strong>；运行 ID <code>{trace.envelopeRunId}</code>。
      </p>
      <ol className="timeline">
        <li>
          <h3>步骤 1 — MCP request（客户端 → 代理 → 合成 MCP 服务）</h3>
          <p>
            方法 <code>{String(mcp.method ?? "—")}</code>；工具 <code>{String(mcp.toolName ?? "—")}</code>；request id{" "}
            <code>{String(mcp.requestId ?? "—")}</code>
          </p>
          <pre>{JSON.stringify(mcp.request, null, 2)}</pre>
          <p className="muted">原始请求 SHA-256：{String(mcp.rawRequestSha256 ?? "—")}</p>
        </li>
        <li>
          <h3>步骤 2 — MCP response（合成 MCP 服务 → 代理 → 客户端）</h3>
          <p>
            响应已捕获：<strong>{mcp.responseSeen === true ? "是" : "否"}</strong>；捕获错误数：
            {String(mcp.captureErrorCount ?? "—")}
          </p>
          <pre>{JSON.stringify(mcp.response, null, 2)}</pre>
          <p className="muted">原始响应 SHA-256：{String(mcp.rawResponseSha256 ?? "—")}</p>
        </li>
        <li>
          <h3>步骤 3 — Provider request（客户端 → 本地 Mock LLM）</h3>
          <p>
            模型 <code>{String(provider.model ?? "—")}</code>；路径 <code>{String(provider.path ?? "—")}</code>；
            request index <code>{String(provider.requestIndex ?? "—")}</code>；消息数 {provider.messageCount}；
            tool calls {provider.toolCallCount}；含工具结果：
            <strong>{provider.containsToolResult === true ? "是" : "否"}</strong>；请求体 {provider.bodyBytes} 字节
          </p>
          <ol className="messages">
            {provider.messages.map((m) => (
              <li key={m.index}>
                <strong>
                  [{m.index}] role={m.role}
                </strong>{" "}
                <span className="muted">内容类型：{m.kind}</span>
                {m.toolCalls > 0 ? <span>；tool_calls：{m.toolCalls}</span> : null}
                <pre>{m.excerpt}</pre>
              </li>
            ))}
          </ol>
          <p className="muted">原始请求体 SHA-256：{String(provider.rawBodySha256 ?? "—")}</p>
        </li>
      </ol>
    </section>
  );
}

// ---------- 4. Field Diff ----------

export function FieldDiffView({ analysis }: { analysis: Analysis | null }) {
  if (!analysis) return <p>请选择客户端与 fixture，Field Diff 将在此显示。</p>;
  return (
    <section aria-label="Field Diff">
      <h2>
        Field Diff — {analysis.clientId} / {analysis.fixtureId}
      </h2>
      <p className="note">
        保留率 {formatPct(analysis.summary.retentionRate)}（{analysis.summary.preservedRequired} /{" "}
        {analysis.summary.requiredTotal}）；预期一致 {analysis.summary.predictionAgreement}；fixture SHA-256：
        <code>{analysis.fixtureSha256}</code>。分类结果来自 T008 分类器，UI 不计算分类。
      </p>
      {analysis.problems.length > 0 ? (
        <p className="warn">
          捕获问题：{analysis.problems.join("；")}
        </p>
      ) : null}
      <table className="data-table">
        <thead>
          <tr>
            <th>事实</th>
            <th>来源路径</th>
            <th>模型输入路径</th>
            <th>原值（来源）</th>
            <th>观察值（模型输入）</th>
            <th>出现次数</th>
            <th>分类</th>
            <th>证据</th>
          </tr>
        </thead>
        <tbody>
          {analysis.facts.map((f) => (
            <tr key={f.factId}>
              <td data-label="事实">
                <code>{f.factId}</code>
              </td>
              <td data-label="来源路径">
                {f.sourcePaths.map((p) => (
                  <div key={p}>
                    <code>{p}</code>
                  </div>
                ))}
              </td>
              <td data-label="模型输入路径">
                {f.providerPaths.length > 0 ? (
                  f.providerPaths.map((p) => (
                    <div key={p}>
                      <code>{p}</code>
                    </div>
                  ))
                ) : (
                  "—（未进入模型输入）"
                )}
              </td>
              <td data-label="原值（来源)">{formatValue(f.expectedValue)}</td>
              <td data-label="观察值（模型输入)">
                {f.observedValues.length > 0 ? f.observedValues.map((v) => formatValue(v)).join("；") : "—（无观察值）"}
              </td>
              <td data-label="出现次数">
                {f.multiplicity} / 允许 {f.allowedMultiplicity}
              </td>
              <td data-label="分类">
                <ClassificationTag value={f.classification} />
                <div className="muted">{CLASSIFICATION_META[f.classification].description}</div>
                <div className="muted">预期：{f.expectedClassification ?? "—"}；一致：{f.agreesWithExpected === true ? "是" : f.agreesWithExpected === false ? "否" : "—"}</div>
              </td>
              <td data-label="证据">
                {[...f.evidence.source, ...f.evidence.provider].map((e) => (
                  <div key={e}>
                    <code>{e}</code>
                  </div>
                ))}
                <div className="muted">{f.witness}</div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

// ---------- 5. Report ----------

export function ReportView({ run, onDeleted }: { run: RunRecord | null; onDeleted: () => void }) {
  const [jsonText, setJsonText] = useState<string>("");
  const [mdText, setMdText] = useState<string>("");
  const [message, setMessage] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);

  async function load() {
    if (!run) return;
    setLoading(true);
    setMessage("");
    try {
      const j = await fetchReportJson(run.id);
      const m = await fetchReportMarkdown(run.id);
      setJsonText(JSON.stringify(j, null, 2));
      setMdText(m);
    } catch (err) {
      setMessage(`加载报告失败：${(err as Error).message}`);
    } finally {
      setLoading(false);
    }
  }

  async function remove() {
    if (!run) return;
    try {
      await deleteRun(run.id);
      setJsonText("");
      setMdText("");
      setMessage(`已删除本地记录 ${run.id}。`);
      onDeleted();
    } catch (err) {
      setMessage(`删除失败：${(err as Error).message}`);
    }
  }

  if (!run) return <p>请选择客户端与 fixture，报告将在此生成。</p>;
  return (
    <section aria-label="Report">
      <h2>
        Report — {run.client} / {run.fixtureId}
      </h2>
      <p className="note">
        运行记录 ID <code>{run.id}</code>；原始运行 ID <code>{run.envelopeRunId}</code>；捕获目录{" "}
        <code>{run.captureDir}</code>。报告可离线独立阅读，每个结论可回溯 source / provider 原始 trace。
      </p>
      <div className="actions">
        <button type="button" onClick={load} disabled={loading}>
          {loading ? "加载中…" : "加载报告预览"}
        </button>{" "}
        <a className="button" href={`/api/reports/${encodeURIComponent(run.id)}.json`} download>
          导出 JSON
        </a>{" "}
        <a className="button" href={`/api/reports/${encodeURIComponent(run.id)}.md`} download>
          导出 Markdown
        </a>{" "}
        <button type="button" onClick={remove}>
          删除本地记录
        </button>
      </div>
      {message ? <p role="status">{message}</p> : null}
      {jsonText ? (
        <>
          <h3>JSON 报告</h3>
          <pre className="report-pre">{jsonText}</pre>
        </>
      ) : null}
      {mdText ? (
        <>
          <h3>Markdown 报告</h3>
          <pre className="report-pre">{mdText}</pre>
        </>
      ) : null}
    </section>
  );
}
