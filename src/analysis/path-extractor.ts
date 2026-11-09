// T007 — JSONPath subset extractor (DualChannel).
//
// Pure functions only: no I/O, no network, no clock, no randomness.
//
// Supported subset (PROJECT_BOOK §5.4, IMPLEMENTATION_PLAN §T007):
//   $                  root
//   $.a.b              dot keys (Unicode keys supported, e.g. $.structuredContent.合成键)
//   $.a[0].b           numeric array indexes
//   $.a['key']         bracket-quoted keys (single or double quotes, \\ and \' escapes)
//   $.a["key"]         bracket-quoted keys, double-quoted form
//   $.a.*  /  $.a[*]   wildcard (extractAll only)
//   $..key / $.a..b    recursive descent (extractAll only; $..* = every descendant)
//   $.a['ke.y']        quoted keys may contain dots, brackets and spaces
//
// NOT supported (returned as `unresolved`, never guessed): filters
// `[?(...)]`, slices `[1:3]`, unions, script expressions, negative
// indexes, unquoted keys containing spaces. An unsupported construct is
// a contract failure of the caller, not a "missing" value.
//
// Status discipline (the whole point of this module):
//   found      — the path resolves, and the value is returned. An
//                explicit JSON null IS a found value, never "missing".
//   missing    — the path is syntactically valid, every traversed
//                container exists, but the final key is absent from an
//                object or the index is out of range for an array.
//   unresolved — the path itself cannot be resolved: malformed syntax,
//                an unsupported construct, traversal through a scalar
//                (e.g. $.a.b where a is a string), or a wildcard /
//                recursive segment passed to the single-value `extract`.
//                Callers must never treat `unresolved` as "the fact is
//                absent"; it means the extraction question was unanswerable.

export type PathSegment =
  | { kind: "key"; key: string }
  | { kind: "index"; index: number }
  | { kind: "wildcard" }
  | { kind: "recursive"; key: string | null };

export type ParseResult =
  | { ok: true; segments: PathSegment[] }
  | { ok: false; reason: string };

export type ExtractStatus = "found" | "missing" | "unresolved";

export interface ExtractResult {
  status: ExtractStatus;
  /** The extracted value when status is "found" (may be null). */
  value?: unknown;
  /** The path as given by the caller. */
  path: string;
  /** Why the extraction is "missing" or "unresolved" (never set for "found"). */
  reason?: string;
}

export interface ExtractAllMatch {
  /** Rendered path of the match (dot form where possible, else bracket-quoted). */
  path: string;
  value: unknown;
}

export interface ExtractAllResult {
  matches: ExtractAllMatch[];
  /** True when the path itself could not be resolved (see ExtractResult). */
  unresolved: boolean;
  reason?: string;
}

const MAX_PATH_LENGTH = 4096;
const MAX_SEGMENTS = 128;
const MAX_DEPTH = 100;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Parse a JSONPath string of the supported subset. */
export function parseJsonPath(path: unknown): ParseResult {
  if (typeof path !== "string") {
    return { ok: false, reason: "path is not a string" };
  }
  if (path.length === 0) {
    return { ok: false, reason: "path is empty" };
  }
  if (path.length > MAX_PATH_LENGTH) {
    return { ok: false, reason: `path exceeds ${MAX_PATH_LENGTH} characters` };
  }
  if (path[0] !== "$") {
    return { ok: false, reason: "path must start with $" };
  }
  // Narrowed copy: narrowing of `path` does not propagate into the
  // nested parser helpers below, so they read `src` instead.
  const src: string = path;
  const segments: PathSegment[] = [];
  let pos = 1;
  const fail = (reason: string): ParseResult => ({ ok: false, reason });

  // Read a bracket-quoted key starting at pos (pos points at ' or ").
  // Returns the key and the position just past the closing quote.
  const readQuoted = (start: number): { key: string; next: number } | null => {
    const quote = src[start];
    let i = start + 1;
    let out = "";
    while (i < src.length) {
      const ch = src[i];
      if (ch === "\\" && i + 1 < src.length) {
        const esc = src[i + 1];
        if (esc === "n") out += "\n";
        else if (esc === "t") out += "\t";
        else if (esc === "r") out += "\r";
        else out += esc; // \\, \', \", and any other escaped char: literal
        i += 2;
        continue;
      }
      if (ch === quote) return { key: out, next: i + 1 };
      out += ch;
      i += 1;
    }
    return null; // unterminated quote
  };

  // Read a dot key starting at pos: run of chars until '.', '[' or end.
  const readDotKey = (start: number): { key: string; next: number } => {
    let i = start;
    while (i < src.length && src[i] !== "." && src[i] !== "[") i += 1;
    return { key: src.slice(start, i), next: i };
  };

  while (pos < src.length) {
    if (segments.length >= MAX_SEGMENTS) {
      return fail(`path exceeds ${MAX_SEGMENTS} segments`);
    }
    const ch = src[pos];
    if (ch === ".") {
      if (src[pos + 1] === ".") {
        // Recursive descent: $..key, $..*, $..['key']
        pos += 2;
        if (pos >= src.length) {
          return fail("recursive descent '..' must be followed by a key, '*' or a bracket");
        }
        if (src[pos] === "*") {
          segments.push({ kind: "recursive", key: null });
          pos += 1;
          continue;
        }
        if (src[pos] === "[") {
          const inner = parseBracket(pos);
          if (!inner) return fail("malformed bracket after '..'");
          if (inner.segment.kind !== "key") {
            return fail("recursive descent bracket must hold a quoted key, not an index or '*'");
          }
          segments.push({ kind: "recursive", key: inner.segment.key });
          pos = inner.next;
          continue;
        }
        const { key, next } = readDotKey(pos);
        if (key.length === 0) return fail("empty key after '..'");
        segments.push({ kind: "recursive", key });
        pos = next;
        continue;
      }
      pos += 1;
      if (pos >= src.length) return fail("trailing '.' with no key");
      if (src[pos] === "*") {
        segments.push({ kind: "wildcard" });
        pos += 1;
        continue;
      }
      const { key, next } = readDotKey(pos);
      if (key.length === 0) return fail("empty key after '.'");
      segments.push({ kind: "key", key });
      pos = next;
      continue;
    }
    if (ch === "[") {
      const inner = parseBracket(pos);
      if (!inner) return fail("malformed bracket segment");
      segments.push(inner.segment);
      pos = inner.next;
      continue;
    }
    return fail(`unexpected character ${JSON.stringify(ch)} at offset ${pos}`);
  }
  return { ok: true, segments };

  // Parse one bracket segment starting at `start` (src[start] === '[').
  function parseBracket(start: number): { segment: PathSegment; next: number } | null {
    let i = start + 1;
    if (i >= src.length) return null;
    const ch = src[i];
    if (ch === "*") {
      if (src[i + 1] !== "]") return null;
      return { segment: { kind: "wildcard" }, next: i + 2 };
    }
    if (ch === "'" || ch === '"') {
      const quoted = readQuoted(i);
      if (!quoted) return null;
      if (src[quoted.next] !== "]") return null;
      return { segment: { kind: "key", key: quoted.key }, next: quoted.next + 1 };
    }
    // Numeric index: digits only (no sign, no slice ':', no filter '?').
    let j = i;
    while (j < src.length && src[j] >= "0" && src[j] <= "9") j += 1;
    if (j === i) return null; // not a digit, quote or '*': unsupported construct
    if (src[j] !== "]") return null; // e.g. [1:3] or [1,2]: unsupported
    const index = Number(src.slice(i, j));
    if (!Number.isSafeInteger(index)) return null;
    return { segment: { kind: "index", index }, next: j + 1 };
  }
}

/** True when the path parses under the supported subset. */
export function isValidJsonPath(path: unknown): boolean {
  return parseJsonPath(path).ok;
}

/** Render segments back to a path string (inverse of parseJsonPath for plain paths). */
export function renderPath(segments: PathSegment[]): string {
  let out = "$";
  for (const seg of segments) {
    if (seg.kind === "key") {
      // Dot form when the key needs no quoting; bracket form otherwise
      // (dots, brackets, spaces, empty string, leading digits are fine
      // in dot form for our parser, but bracket form is unambiguous).
      if (/^[^\s.[\]]+$/.test(seg.key) && seg.key.length > 0) {
        out += `.${seg.key}`;
      } else {
        out += `['${seg.key.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}']`;
      }
    } else if (seg.kind === "index") {
      out += `[${seg.index}]`;
    } else if (seg.kind === "wildcard") {
      out += "[*]";
    } else {
      out += seg.key === null ? "..*" : `..${seg.key}`;
    }
  }
  return out;
}

/** Render one key segment for a leaf path (used by listLeaves). */
function renderKey(parent: string, key: string): string {
  if (/^[^\s.[\]]+$/.test(key) && key.length > 0) return `${parent}.${key}`;
  return `${parent}['${key.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}']`;
}

/** Single-value extraction. Wildcard / recursive paths are `unresolved` here. */
export function extract(root: unknown, path: string): ExtractResult {
  const parsed = parseJsonPath(path);
  if (!parsed.ok) {
    return { status: "unresolved", path, reason: `invalid path: ${parsed.reason}` };
  }
  for (const seg of parsed.segments) {
    if (seg.kind === "wildcard" || seg.kind === "recursive") {
      return {
        status: "unresolved",
        path,
        reason: "path contains a wildcard or recursive segment; use extractAll",
      };
    }
  }
  let cur: unknown = root;
  for (const seg of parsed.segments) {
    if (seg.kind === "key") {
      if (!isPlainObject(cur)) {
        return {
          status: "unresolved",
          path,
          reason: `cannot read key ${JSON.stringify(seg.key)} from a ${Array.isArray(cur) ? "array" : typeof cur}`,
        };
      }
      if (!Object.prototype.hasOwnProperty.call(cur, seg.key)) {
        return { status: "missing", path, reason: `key ${JSON.stringify(seg.key)} is absent` };
      }
      cur = cur[seg.key];
    } else if (seg.kind === "index") {
      if (!Array.isArray(cur)) {
        return {
          status: "unresolved",
          path,
          reason: `cannot read index ${seg.index} from a ${cur === null ? "null" : typeof cur}`,
        };
      }
      if (seg.index >= cur.length) {
        return { status: "missing", path, reason: `index ${seg.index} is out of range (length ${cur.length})` };
      }
      cur = cur[seg.index];
    } else {
      return { status: "unresolved", path, reason: "unreachable segment kind" };
    }
  }
  return { status: "found", value: cur, path };
}

/** Multi-value extraction: wildcards and recursive descent included. */
export function extractAll(root: unknown, path: string): ExtractAllResult {
  const parsed = parseJsonPath(path);
  if (!parsed.ok) {
    return { matches: [], unresolved: true, reason: `invalid path: ${parsed.reason}` };
  }
  const matches: ExtractAllMatch[] = [];
  const walk = (node: unknown, segments: PathSegment[], prefix: string, depth: number): void => {
    if (depth > MAX_DEPTH) return;
    if (segments.length === 0) {
      matches.push({ path: prefix, value: node });
      return;
    }
    const [seg, ...rest] = segments;
    if (seg.kind === "key") {
      if (!isPlainObject(node) || !Object.prototype.hasOwnProperty.call(node, seg.key)) return;
      walk(node[seg.key], rest, renderKey(prefix, seg.key), depth + 1);
      return;
    }
    if (seg.kind === "index") {
      if (!Array.isArray(node) || seg.index >= node.length) return;
      walk(node[seg.index], rest, `${prefix}[${seg.index}]`, depth + 1);
      return;
    }
    if (seg.kind === "wildcard") {
      if (Array.isArray(node)) {
        node.forEach((item, i) => walk(item, rest, `${prefix}[${i}]`, depth + 1));
      } else if (isPlainObject(node)) {
        for (const key of Object.keys(node).sort()) {
          walk(node[key], rest, renderKey(prefix, key), depth + 1);
        }
      }
      return; // wildcard over a scalar matches nothing
    }
    // recursive: match the remaining segments at this node and at every descendant
    if (seg.key === null) {
      // $..* : every descendant node (the root itself is not a
      // descendant, so it is not emitted). `rest` still applies at
      // each descendant (e.g. $..*.id).
      const emitAll = (n: unknown, p: string, d: number): void => {
        if (d > MAX_DEPTH) return;
        if (Array.isArray(n)) {
          n.forEach((item, i) => {
            walk(item, rest, `${p}[${i}]`, d + 1);
            emitAll(item, `${p}[${i}]`, d + 1);
          });
        } else if (isPlainObject(n)) {
          for (const key of Object.keys(n).sort()) {
            walk(n[key], rest, renderKey(p, key), d + 1);
            emitAll(n[key], renderKey(p, key), d + 1);
          }
        }
      };
      emitAll(node, prefix, depth);
      return;
    }
    // $..key : every descendant object carrying `key`
    const rkey = seg.key as string;
    const findKey = (n: unknown, p: string, d: number): void => {
      if (d > MAX_DEPTH) return;
      if (isPlainObject(n) && Object.prototype.hasOwnProperty.call(n, rkey)) {
        walk(n[rkey], rest, renderKey(p, rkey), d + 1);
      }
      if (Array.isArray(n)) {
        n.forEach((item, i) => findKey(item, `${p}[${i}]`, d + 1));
      } else if (isPlainObject(n)) {
        for (const key of Object.keys(n).sort()) {
          findKey(n[key], renderKey(p, key), d + 1);
        }
      }
    };
    findKey(node, prefix, depth);
  };
  walk(root, parsed.segments, "$", 0);
  return { matches, unresolved: false };
}

/**
 * All scalar leaves of a JSON value, depth-first, object keys sorted
 * (deterministic order). Containers themselves are not leaves; an empty
 * object/array contributes no leaves. Paths use the same rendering as
 * the fixture sourcePaths (dot form where possible).
 */
export function listLeaves(value: unknown, prefix = "$"): ExtractAllMatch[] {
  const out: ExtractAllMatch[] = [];
  const visit = (node: unknown, path: string, depth: number): void => {
    if (depth > MAX_DEPTH) return;
    if (Array.isArray(node)) {
      node.forEach((item, i) => visit(item, `${path}[${i}]`, depth + 1));
      return;
    }
    if (isPlainObject(node)) {
      for (const key of Object.keys(node).sort()) {
        visit(node[key], renderKey(path, key), depth + 1);
      }
      return;
    }
    out.push({ path, value: node });
  };
  visit(value, prefix, 0);
  return out;
}
