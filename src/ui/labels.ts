// T010 — classification labels (display only).
// The UI never computes classifications; these labels only render the
// T008 classifier's results. Every status has a text label AND a
// path-evidence column in the views — never colour alone.

export type Classification =
  | "PRESERVED"
  | "MISSING"
  | "DUPLICATED"
  | "REWRITTEN"
  | "CONFLICTED"
  | "EXPECTED_CLIENT_HANDLED"
  | "CAPTURE_INCOMPLETE";

export const CLASSIFICATIONS: readonly Classification[] = [
  "PRESERVED",
  "MISSING",
  "DUPLICATED",
  "REWRITTEN",
  "CONFLICTED",
  "EXPECTED_CLIENT_HANDLED",
  "CAPTURE_INCOMPLETE",
] as const;

export const CLASSIFICATION_META: Record<Classification, { label: string; description: string }> = {
  PRESERVED: {
    label: "保留 PRESERVED",
    description: "必需字段以允许表示到达模型请求，值与类型一致。",
  },
  MISSING: {
    label: "丢失 MISSING",
    description: "来源存在必需字段，模型请求中没有匹配事实。",
  },
  DUPLICATED: {
    label: "重复 DUPLICATED",
    description: "同一事实在模型请求中出现的次数超出 fixture 允许次数。",
  },
  REWRITTEN: {
    label: "改写 REWRITTEN",
    description: "对应字段存在，但值或类型与来源不一致。",
  },
  CONFLICTED: {
    label: "矛盾 CONFLICTED",
    description: "同一事实在来源或模型请求中出现两个及以上不一致值。",
  },
  EXPECTED_CLIENT_HANDLED: {
    label: "预期由客户端处理 EXPECTED_CLIENT_HANDLED",
    description: "错误路径按 fixture 预期由客户端内部处理，没有后续模型请求。",
  },
  CAPTURE_INCOMPLETE: {
    label: "捕获不完整 CAPTURE_INCOMPLETE",
    description: "缺少必要来源或 Provider 证据，无法判定。",
  },
};

export const CATEGORY_LABELS: Record<string, string> = {
  text: "文本",
  "nested-json": "嵌套 JSON",
  image: "图片占位",
  structured: "结构化结果",
  error: "错误响应",
};

export function categoryLabel(category: string): string {
  return CATEGORY_LABELS[category] ?? category;
}

export function formatValue(v: unknown): string {
  if (typeof v === "string") return v;
  const s = JSON.stringify(v);
  return s === undefined ? "(undefined)" : s;
}

export function formatPct(rate: number | null): string {
  if (rate === null || rate === undefined) return "—";
  return `${(rate * 100).toFixed(1)}%`;
}
