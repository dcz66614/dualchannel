// T010 — DualChannel Dashboard shell: five views, client + fixture
// selectors, run creation via the local API. Display only.

import { useCallback, useEffect, useState } from "react";
import {
  createRun,
  fetchAnalysis,
  fetchClients,
  fetchFixtures,
  fetchTrace,
  type Analysis,
  type ClientMatrix,
  type FixtureSummary,
  type RunRecord,
  type Trace,
} from "./api";
import type { Classification } from "./labels";
import { FieldDiffView, FixtureLabView, OverviewView, ReportView, TimelineView } from "./views";

type ViewId = "overview" | "lab" | "timeline" | "diff" | "report";

const VIEWS: Array<{ id: ViewId; label: string }> = [
  { id: "overview", label: "总览" },
  { id: "lab", label: "Fixture Lab" },
  { id: "timeline", label: "双边时间线" },
  { id: "diff", label: "Field Diff" },
  { id: "report", label: "Report" },
];

export function App() {
  const [view, setView] = useState<ViewId>("overview");
  const [client, setClient] = useState<string>("cline");
  const [fixtureId, setFixtureId] = useState<string>("DC-001");
  const [fixtures, setFixtures] = useState<FixtureSummary[]>([]);
  const [matrix, setMatrix] = useState<{
    clients: ClientMatrix[];
    total: number;
    factsTotal: number;
    classificationCounts: Record<Classification, number>;
  } | null>(null);
  const [run, setRun] = useState<RunRecord | null>(null);
  const [trace, setTrace] = useState<Trace | null>(null);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [status, setStatus] = useState<string>("正在加载本地证据…");
  const [error, setError] = useState<string>("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [c, f] = await Promise.all([fetchClients(), fetchFixtures()]);
        if (cancelled) return;
        setMatrix(c);
        setFixtures(f.fixtures);
        setStatus("本地证据已加载。");
      } catch (err) {
        if (cancelled) return;
        setError(`加载失败：${(err as Error).message}（请确认本地 API 正在运行）`);
        setStatus("");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const loadRun = useCallback(async (nextClient: string, nextFixture: string) => {
    setStatus("正在加载运行证据…");
    setError("");
    setTrace(null);
    setAnalysis(null);
    try {
      const created = await createRun(nextClient, nextFixture);
      const [t, a] = await Promise.all([fetchTrace(created.id), fetchAnalysis(created.id)]);
      setRun(created);
      setTrace(t);
      setAnalysis(a);
      setStatus(`已加载 ${nextClient} / ${nextFixture} 的双边证据。`);
    } catch (err) {
      setRun(null);
      setError(`加载运行证据失败：${(err as Error).message}`);
      setStatus("");
    }
  }, []);

  // Load the default run once fixtures are available.
  useEffect(() => {
    if (fixtures.length === 0) return;
    loadRun(client, fixtureId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fixtures.length]);

  function onClientChange(next: string) {
    setClient(next);
    loadRun(next, fixtureId);
  }

  function onFixtureChange(next: string) {
    setFixtureId(next);
    loadRun(client, next);
  }

  function onSelectFromLab(next: string) {
    setFixtureId(next);
    loadRun(client, next);
    setView("timeline");
  }

  function onRunDeleted() {
    setRun(null);
    setTrace(null);
    setAnalysis(null);
  }

  return (
    <div className="app">
      <header>
        <h1>双通道镜 DualChannel — 本地 Dashboard</h1>
        <p className="subtitle">
          MCP 工具结果 → 模型 Provider 请求的字段完整性取证。仅本地合成证据；不连接真实模型、真实 MCP 服务；不发外网请求。
        </p>
      </header>

      <div className="selectors">
        <label>
          客户端
          <select value={client} onChange={(e) => onClientChange(e.target.value)} aria-label="选择客户端">
            <option value="cline">Cline CLI</option>
            <option value="goose">Goose CLI</option>
          </select>
        </label>{" "}
        <label>
          Fixture
          <select value={fixtureId} onChange={(e) => onFixtureChange(e.target.value)} aria-label="选择 fixture">
            {fixtures.map((f) => (
              <option key={f.fixtureId} value={f.fixtureId}>
                {f.fixtureId} — {f.category}
              </option>
            ))}
          </select>
        </label>{" "}
        <span className="run-id" aria-label="当前运行记录">
          {run ? `运行记录：${run.id}` : "未加载运行"}
        </span>
      </div>

      <nav className="views" aria-label="视图切换">
        {VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            aria-current={view === v.id ? "page" : undefined}
            aria-pressed={view === v.id}
            onClick={() => setView(v.id)}
          >
            {v.label}
          </button>
        ))}
      </nav>

      {status ? (
        <p role="status" className="status">
          {status}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="error">
          {error}
        </p>
      ) : null}

      <main>
        {view === "overview" ? <OverviewView matrix={matrix} fixtures={fixtures} /> : null}
        {view === "lab" ? <FixtureLabView fixtures={fixtures} selectedFixtureId={fixtureId} onSelect={onSelectFromLab} /> : null}
        {view === "timeline" ? <TimelineView trace={trace} /> : null}
        {view === "diff" ? <FieldDiffView analysis={analysis} /> : null}
        {view === "report" ? <ReportView run={run} onDeleted={onRunDeleted} /> : null}
      </main>

      <footer>
        <p className="muted">
          本地 loopback 服务（127.0.0.1），无远程资源、无 CDN、无远程字体、无第三方脚本。分类结果来自 T008 确定性分类器与独立
          Oracle 对照；UI 不实现分类算法。USER_VALUE_NOT_MEASURED。
        </p>
      </footer>
    </div>
  );
}
