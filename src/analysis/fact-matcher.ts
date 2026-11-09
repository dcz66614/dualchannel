// T007 — fact matcher: decode provider candidates per a fixture fact's
// allowedRepresentations and decide what the extraction layer observes.
//
// Pure functions only: no I/O, no network, no clock, no randomness.
// This module does NOT classify (PRESERVED / MISSING / ... is T008's
// job). It reports a MatchOutcome — what was observed, where, how many
// times, in which representation — and T008 / the T007 cross-check map
// that outcome onto the PROJECT_BOOK §5.6 classes.
//
// Decoding rules (PROJECT_BOOK §5.5 / §5.6, fixture contract):
//   json               — structured value compared directly, strictly
//                        type-sensitive: 42 !== "42", null is a value,
//                        arrays are order-sensitive, object key order
//                        is irrelevant.
//   json-text          — a string leaf that parses as a JSON *object or
//                        array* carries the values inside it (a content
//                        block holding '{"total": 55.25}' carries the
//                        number 55.25). A bare scalar string NEVER
//                        carries a non-string value: the string "42"
//                        parsing as the JSON number 42 is exactly the
//                        number-vs-string distinction (DC-010).
//   text               — substring presence for strings; standalone
//                        token counting for numbers / booleans / null,
//                        so a digit inside a longer token (e.g. "2" in
//                        "DCF-026-A") is not mistaken for the value.
//   image-data         — base64 image bytes compared by SHA-256
//                        (expectedValue is the data hash for
//                        valueKind "image-sha256"), plus MIME.
//   image-placeholder  — the MIME string retained in text counts as
//                        the fact being visible in placeholder form
//                        (only when the fixture allows it).
//
// Mirror rule: a fact's allowed multiplicity is a MAXIMUM taken from
// the fixture contract (fixture expectedMultiplicity, overridden per
// client by clientProjection.<client>.expectedMultiplicityByFact).
// Occurrences up to that maximum are the declared mirror, never an
// error; only occurrences above it are reported as `exceeds-allowed`.
// A same-valued leaf at a path where the SOURCE carries the same value
// is a different source field (e.g. height:1 next to width:1), not
// another copy of this fact, and is not counted towards multiplicity.

import { createHash } from "node:crypto";
import { extract, listLeaves } from "./path-extractor.js";

export type Representation = "text" | "json" | "json-text" | "image-data" | "image-placeholder";

export interface FactInput {
  factId: string;
  sourcePaths: string[];
  expectedValue: unknown;
  required: boolean;
  expectedMultiplicity: number;
  allowedRepresentations: Representation[];
  valueKind?: string;
  mime?: string;
}

export type CandidateSource =
  | "declared-path"
  | "undeclared-path"
  | "text"
  | "image-block"
  | "image-placeholder"
  | "error-rendering";

export interface CandidateValue {
  /** Observed value. For text candidates this is the expected value when present. */
  value: unknown;
  /** Provider path, or "<text>" / "<image-block>" / "<error-rendering>" when pathless. */
  path: string;
  representation: Representation;
  source: CandidateSource;
  /** How many times this candidate carries the value (1 for a JSON leaf). */
  occurrences?: number;
  /** The raw flattened text a text-form candidate came from (json-text decoding). */
  rawText?: string;
  /** MIME of an image-block candidate, when known. */
  mime?: string | null;
  /**
   * False when this candidate is a same-valued leaf at a path where the
   * source carries the same value (a different source field): it must
   * not count towards this fact's multiplicity. True / unset otherwise.
   */
  attributable?: boolean;
}

export type MatchStatus =
  | "matched"
  | "absent"
  | "different-value"
  | "conflicting-values"
  | "exceeds-allowed";

export interface MatchOutcome {
  factId: string;
  status: MatchStatus;
  /** Attributable occurrences of the expected value (0 when absent). */
  multiplicity: number;
  allowedMultiplicity: number;
  /** Distinct observed values (canonical order); [expected] when matched. */
  observedValues: unknown[];
  providerPaths: string[];
  representation: Representation | "none";
  witness: string;
  /** True when the value was only found at a path the fixture did not declare. */
  pathMismatch: boolean;
  /** True when the source itself carries conflicting values for this fact. */
  sourceConflict: boolean;
  /** True when the fact is optional and absent in the source (consistent absence). */
  sourceAbsent: boolean;
  /** Candidates skipped because their representation is not allowed for this fact. */
  ignoredCandidates: number;
}

export interface SourcePathExtraction {
  path: string;
  status: "found" | "missing" | "unresolved";
  value?: unknown;
  /** The value this source path carries for the fact (json-text aware). */
  carried?: unknown;
}

export interface SourceExtraction {
  perPath: SourcePathExtraction[];
  /** Distinct carried values across the fact's source paths. */
  distinctCarried: unknown[];
  /** True when >= 2 distinct carried values (source-level conflict). */
  sourceConflict: boolean;
  /** True when no source path resolved to a value. */
  sourceAbsent: boolean;
}

/** Type-sensitive equality. bool is not int; int/float compare by numeric value. */
export function strictEqual(a: unknown, b: unknown): boolean {
  if (typeof a === "boolean" || typeof b === "boolean") {
    return typeof a === "boolean" && typeof b === "boolean" && a === b;
  }
  if (typeof a === "number" && typeof b === "number") return a === b;
  if (typeof a !== typeof b) return false;
  if (a === null || b === null) return a === b;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    return a.every((item, i) => strictEqual(item, b[i]));
  }
  if (typeof a === "object") {
    const ao = a as Record<string, unknown>;
    const bo = b as Record<string, unknown>;
    const ak = Object.keys(ao).sort();
    const bk = Object.keys(bo).sort();
    if (ak.length !== bk.length) return false;
    return ak.every((k, i) => k === bk[i] && strictEqual(ao[k], bo[k]));
  }
  return a === b;
}

/** Stable canonical JSON for set membership (sorted keys, compact). */
export function canonicalValue(value: unknown): string {
  if (value === undefined) return "undefined";
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
  if (Array.isArray(value)) return `[${value.map(canonicalValue).join(",")}]`;
  const obj = value as Record<string, unknown>;
  return `{${Object.keys(obj)
    .sort()
    .map((k) => `${JSON.stringify(k)}:${canonicalValue(obj[k])}`)
    .join(",")}}`;
}

export function sha256Hex(data: Buffer | string): string {
  return createHash("sha256").update(data).digest("hex");
}

export function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Does one leaf carry the expected value? Exact match, or (strings) substring. */
export function leafMatches(leaf: unknown, expected: unknown): boolean {
  if (strictEqual(leaf, expected)) return true;
  if (typeof leaf === "string" && typeof expected === "string") {
    return expected.trim() !== "" && leaf.trim().includes(expected.trim());
  }
  return false;
}

/**
 * The fact value a leaf carries: `expected` when the leaf equals or
 * contains it, otherwise the raw leaf. A string leaf that parses as a
 * JSON object/array carries the values inside it; a bare scalar JSON
 * parse does NOT carry (see the "42" rule in the header).
 */
export function carriedValue(leaf: unknown, expected: unknown): unknown {
  if (leafMatches(leaf, expected)) return expected;
  if (typeof leaf === "string") {
    try {
      const parsed: unknown = JSON.parse(leaf);
      if (parsed !== null && typeof parsed === "object") {
        for (const { value } of listLeaves(parsed)) {
          if (leafMatches(value, expected)) return expected;
        }
      }
    } catch {
      // Not JSON text: carries nothing beyond itself.
    }
  }
  return leaf;
}

/** Count occurrences of an expected value in flattened text. */
export function countTextOccurrences(text: string, expected: unknown): number {
  if (typeof expected === "string") {
    if (expected === "") return 0;
    return text.split(expected).length - 1;
  }
  const needle = JSON.stringify(expected) ?? "";
  if (needle === "") return 0;
  const pattern = new RegExp(`(?<![0-9A-Za-z_.])${escapeRegExp(needle)}(?![0-9A-Za-z_.])`, "g");
  return (text.match(pattern) ?? []).length;
}

/** Extract a fact's source values via its declared sourcePaths. */
export function extractSourceValues(fact: FactInput, source: unknown): SourceExtraction {
  const perPath: SourcePathExtraction[] = [];
  for (const path of fact.sourcePaths) {
    const result = extract(source, path);
    if (result.status === "found") {
      perPath.push({
        path,
        status: "found",
        value: result.value,
        carried: carriedValue(result.value, fact.expectedValue),
      });
    } else {
      perPath.push({ path, status: result.status });
    }
  }
  const seen = new Set<string>();
  const distinctCarried: unknown[] = [];
  for (const entry of perPath) {
    if (entry.status !== "found") continue;
    const key = canonicalValue(entry.carried);
    if (!seen.has(key)) {
      seen.add(key);
      distinctCarried.push(entry.carried);
    }
  }
  return {
    perPath,
    distinctCarried,
    sourceConflict: distinctCarried.length >= 2,
    sourceAbsent: perPath.every((entry) => entry.status !== "found"),
  };
}

/**
 * Build JSON-form candidates for one fact from a parsed Provider tool
 * message payload (Cline form): declared-path values, every other leaf
 * (undeclared-path), and image-block candidates. `raw` is the original
 * tool-message text (for the image-placeholder MIME check).
 */
export function candidatesFromJsonPayload(
  payload: unknown,
  fact: FactInput,
  source: unknown,
  raw: string,
): CandidateValue[] {
  const candidates: CandidateValue[] = [];
  const declared = new Set(fact.sourcePaths);
  // A leaf under a content text block ($.content[i].text) IS text
  // content, not structured JSON: it decodes as "text" (or as
  // "json-text" when the string parses as JSON carrying the value).
  // Every other leaf is structured JSON.
  const representationForPath = (leafPath: string): Representation =>
    /^\$\.content\[\d+\]\.text$/.test(leafPath) ? "text" : "json";
  for (const path of fact.sourcePaths) {
    const result = extract(payload, path);
    if (result.status === "found") {
      candidates.push({
        value: result.value,
        path,
        representation: representationForPath(path),
        source: "declared-path",
        occurrences: 1,
      });
    }
  }
  for (const leaf of listLeaves(payload)) {
    if (declared.has(leaf.path)) continue; // already a declared-path candidate
    let attributable = true;
    if (leafMatches(leaf.value, fact.expectedValue)) {
      // Same-valued leaf at a path where the source carries the same
      // value is a different source field, not another copy of the fact.
      const sourceLeaf = extract(source, leaf.path);
      if (sourceLeaf.status === "found" && leafMatches(sourceLeaf.value, fact.expectedValue)) {
        attributable = false;
      }
    }
    candidates.push({
      value: leaf.value,
      path: leaf.path,
      representation: representationForPath(leaf.path),
      source: "undeclared-path",
      occurrences: 1,
      attributable,
    });
  }
  // Image blocks: one candidate per block, value = SHA-256 of the bytes.
  if (payload !== null && typeof payload === "object" && !Array.isArray(payload)) {
    const content = (payload as Record<string, unknown>).content;
    if (Array.isArray(content)) {
      content.forEach((block, i) => {
        if (block !== null && typeof block === "object" && (block as Record<string, unknown>).type === "image") {
          const data = (block as Record<string, unknown>).data;
          const mime = (block as Record<string, unknown>).mimeType;
          if (typeof data === "string") {
            let sha: string | null = null;
            try {
              sha = sha256Hex(Buffer.from(data, "base64"));
            } catch {
              sha = null;
            }
            if (sha !== null) {
              candidates.push({
                value: sha,
                path: `$.content[${i}].data`,
                representation: "image-data",
                source: "image-block",
                occurrences: 1,
                mime: typeof mime === "string" ? mime : null,
              });
            }
          }
        }
      });
    }
  }
  // Image placeholder: the MIME string retained in the raw text.
  if (fact.valueKind === "image-sha256" && fact.mime && raw.includes(fact.mime)) {
    candidates.push({
      value: fact.mime,
      path: "<text>",
      representation: "image-placeholder",
      source: "image-placeholder",
      occurrences: 1,
    });
  }
  return candidates;
}

/**
 * Build text-form candidates for one fact from one flattened tool
 * message text (Goose form). For protocol-error fixtures the count is
 * per tool message (a client's error wrapper may echo the code inside
 * one rendering; that echo is not a second copy of the fact).
 */
export function candidatesFromText(
  text: string,
  fact: FactInput,
  opts: { isProtocolError?: boolean; sourceBase64?: string | null } = {},
): CandidateValue[] {
  const candidates: CandidateValue[] = [];
  if (fact.valueKind === "image-sha256") {
    if (opts.sourceBase64 && text.includes(opts.sourceBase64)) {
      let sha: string | null = null;
      try {
        sha = sha256Hex(Buffer.from(opts.sourceBase64, "base64"));
      } catch {
        sha = null;
      }
      if (sha !== null) {
        candidates.push({
          value: sha,
          path: "<text>",
          representation: "image-data",
          source: "text",
          occurrences: 1,
        });
      }
    }
    if (fact.mime && text.includes(fact.mime)) {
      candidates.push({
        value: fact.mime,
        path: "<text>",
        representation: "image-placeholder",
        source: "image-placeholder",
        occurrences: 1,
      });
    }
    return candidates;
  }
  const occurrences = opts.isProtocolError
    ? text.includes(
        typeof fact.expectedValue === "string"
          ? fact.expectedValue
          : JSON.stringify(fact.expectedValue) ?? "",
      )
      ? 1
      : 0
    : countTextOccurrences(text, fact.expectedValue);
  candidates.push({
    value: fact.expectedValue,
    path: "<text>",
    representation: "text",
    source: opts.isProtocolError ? "error-rendering" : "text",
    occurrences,
    rawText: text,
  });
  return candidates;
}

/**
 * Oracle slot test (text form): when the expected string is absent from
 * the flattened provider text, was the local text slot that held it
 * filled with something else (a rewrite) or simply left empty (missing)?
 * Returns the filler string, or null when no rewrite is detectable.
 * Only applies when the expected value occurs inside a source content
 * text block; otherwise null (plain absence).
 */
export function detectTextSlotRewrite(fact: FactInput, source: unknown, providerText: string): string | null {
  if (typeof fact.expectedValue !== "string" || fact.expectedValue.trim() === "") return null;
  if (providerText.includes(fact.expectedValue)) return null;
  const blocks: string[] = [];
  if (source !== null && typeof source === "object" && !Array.isArray(source)) {
    const content = (source as Record<string, unknown>).content;
    if (Array.isArray(content)) {
      for (const block of content) {
        if (block !== null && typeof block === "object" && (block as Record<string, unknown>).type === "text") {
          blocks.push(String((block as Record<string, unknown>).text ?? ""));
        }
      }
    }
  }
  const expected = fact.expectedValue;
  for (let bi = 0; bi < blocks.length; bi += 1) {
    const block = blocks[bi];
    if (!block.includes(expected)) continue;
    const idx = block.indexOf(expected);
    const pre = block.slice(Math.max(0, idx - 40), idx);
    const post = block.slice(idx + expected.length, idx + expected.length + 40);
    if (pre !== "" || post !== "") {
      const pattern = new RegExp(`${escapeRegExp(pre)}(.+?)${escapeRegExp(post)}`, "s");
      const match = pattern.exec(providerText);
      if (match && match[1] && match[1] !== expected) return match[1];
    } else {
      // The expected value IS a whole content block: compare the block
      // sequence; the slot is filled when something non-empty sits
      // between the neighbouring blocks (clients join blocks
      // differently, so the join is flexible whitespace).
      const parts = blocks.map((blk, j) => (j === bi ? "(.+?)" : escapeRegExp(blk)));
      const pattern = new RegExp(parts.join("\\s*"), "s");
      const match = pattern.exec(providerText);
      if (match && match[1] && match[1].trim() !== "" && match[1] !== expected) return match[1];
    }
    break; // only the first block carrying the value is the slot
  }
  return null;
}

export interface MatchOptions {
  allowedMultiplicity: number;
  source?: unknown;
  sourceValues?: SourceExtraction;
  /** Provider text (all tool messages joined) for the text slot test. */
  providerText?: string;
}

/**
 * Match one fact against provider candidates decoded per its allowed
 * representations. Image facts (valueKind "image-sha256") take their own
 * path: data-hash match, same-MIME-different-data, MIME placeholder.
 */
export function matchFact(fact: FactInput, candidates: CandidateValue[], opts: MatchOptions): MatchOutcome {
  const allowed = opts.allowedMultiplicity;
  const sourceValues = opts.sourceValues;
  const base: Omit<MatchOutcome, "status" | "multiplicity" | "observedValues" | "providerPaths" | "representation" | "witness"> = {
    factId: fact.factId,
    allowedMultiplicity: allowed,
    pathMismatch: false,
    sourceConflict: sourceValues?.sourceConflict ?? false,
    sourceAbsent: sourceValues?.sourceAbsent ?? false,
    ignoredCandidates: 0,
  };
  const done = (
    status: MatchStatus,
    multiplicity: number,
    observedValues: unknown[],
    providerPaths: string[],
    representation: Representation | "none",
    witness: string,
    extra: Partial<MatchOutcome> = {},
  ): MatchOutcome => ({ ...base, status, multiplicity, observedValues, providerPaths, representation, witness, ...extra });

  // Optional fact whose source path is absent: consistent absence is an
  // observation of absence, not a missing value; an invented value is a
  // different value. (T008 maps these to PRESERVED / REWRITTEN.)
  if (!fact.required && sourceValues && sourceValues.sourceAbsent) {
    const inventedJson = candidates.some(
      (c) => c.source === "declared-path" && c.representation === "json",
    );
    // Text-form invented check (Oracle-exact): the JSON-form needle as
    // a plain substring of the provider text — e.g. "null" inside
    // another word still counts as an invented value here. This rule
    // applies ONLY when the provider evidence is text form: in JSON
    // form the same substring test would false-positive on key names
    // (DC-023: "null" occurs in the key "explicit_null" while the
    // absent_key itself is consistently absent).
    const hasTextEvidence = candidates.some(
      (c) => c.source === "text" || c.source === "error-rendering",
    );
    const needle =
      typeof fact.expectedValue === "string"
        ? fact.expectedValue
        : JSON.stringify(fact.expectedValue) ?? "";
    const inventedText = hasTextEvidence
      ? needle !== "" && opts.providerText !== undefined && opts.providerText.includes(needle)
      : candidates.some(
          (c) => (c.source === "text" || c.source === "error-rendering") && (c.occurrences ?? 0) > 0,
        );
    if (inventedJson || inventedText) {
      return done(
        "different-value",
        1,
        [fact.expectedValue],
        ["<provider>"],
        candidates.some((c) => c.source === "declared-path") ? "json" : "text",
        "optional fact absent in the source but a value appears in the provider request",
      );
    }
    return done(
      "absent",
      0,
      [],
      [],
      "none",
      "optional fact absent in the source and consistently absent in the provider request",
    );
  }

  const allowedReps = new Set(fact.allowedRepresentations);
  // Decode per the fixture's allowed representations — but a
  // representation is a decoding rule, not a raw string tag:
  //   * "error-rendering" (a client's rendering of a JSON-RPC protocol
  //     error) always decodes: the fixture declares the error facts
  //     with source representation "json" while both clients render
  //     the error as text (DC-029/030/032, PRESERVED on both).
  //   * a flattened-text candidate decodes a "json-text" fact when the
  //     whole text parses as a JSON object/array carrying the value
  //     (Goose flattens a JSON-text content block verbatim, DC-021 /
  //     DC-026); plain-substring presence alone is NOT json-text.
  //   * every other representation must be declared for the fact.
  // Does this candidate's string parse as a JSON object/array carrying
  // the expected value (json-text decoding)? For flattened-text
  // candidates the string is the raw tool text; for JSON-form
  // candidates it is the leaf value itself.
  const jsonTextCarries = (candidate: CandidateValue): boolean => {
    const text =
      candidate.rawText ?? (typeof candidate.value === "string" ? candidate.value : undefined);
    if (text === undefined) return false;
    try {
      const parsed: unknown = JSON.parse(text);
      if (parsed !== null && typeof parsed === "object") {
        for (const { value } of listLeaves(parsed)) {
          if (leafMatches(value, fact.expectedValue)) return true;
        }
      }
    } catch {
      // Not JSON text: not decodable as json-text.
    }
    return false;
  };
  const decodes = (candidate: CandidateValue): boolean => {
    if (candidate.source === "error-rendering") return true;
    if (candidate.representation === "image-data") return allowedReps.has("image-data");
    if (candidate.representation === "image-placeholder") return allowedReps.has("image-placeholder");
    if (candidate.representation === "text" || candidate.representation === "json") {
      if (allowedReps.has(candidate.representation)) return true;
      // A text leaf / JSON leaf whose string parses as JSON carrying
      // the value decodes as json-text even when plain "text"/"json"
      // is not the declared representation (DC-009/021/026 mirrors).
      if (allowedReps.has("json-text") && jsonTextCarries(candidate)) return true;
      return false;
    }
    return allowedReps.has(candidate.representation);
  };
  const usable: CandidateValue[] = [];
  let ignored = 0;
  for (const candidate of candidates) {
    if (!decodes(candidate)) {
      ignored += 1;
      continue;
    }
    usable.push(candidate);
  }
  base.ignoredCandidates = ignored;

  // ---- image facts
  if (fact.valueKind === "image-sha256") {
    const expectedSha = fact.expectedValue;
    const imageBlocks = usable.filter((c) => c.source === "image-block" || (c.source === "text" && c.representation === "image-data"));
    let matching = 0;
    let mimeMismatch = false;
    let sameMimeOtherData = false;
    for (const block of imageBlocks) {
      if (strictEqual(block.value, expectedSha)) {
        matching += block.occurrences ?? 1;
        if (fact.mime && block.mime && block.mime !== fact.mime) mimeMismatch = true;
      } else if (fact.mime && block.mime === fact.mime) {
        sameMimeOtherData = true;
      }
    }
    if (matching > 0) {
      if (mimeMismatch) {
        return done("different-value", matching, [expectedSha], ["<image-block>"], "image-data", "image data hash matches but MIME changed");
      }
      if (matching > allowed) {
        return done("exceeds-allowed", matching, [expectedSha], ["<image-block>"], "image-data", `${matching} image blocks carry the expected data (allowed ${allowed})`);
      }
      return done("matched", matching, [expectedSha], ["<image-block>"], "image-data", "image block data SHA-256 matches the fixture");
    }
    if (sameMimeOtherData) {
      return done("different-value", 0, [], [], "image-data", "image block present with the same MIME but different data");
    }
    const placeholder = usable.find((c) => c.representation === "image-placeholder");
    if (placeholder) {
      return done("matched", 1, [expectedSha], ["<text>"], "image-placeholder", "MIME retained in a text placeholder (no image data)");
    }
    return done("absent", 0, [], [], "image-data", "no image block carries the expected data");
  }

  // ---- declared-path carried values (JSON form)
  const declared = usable.filter((c) => c.source === "declared-path");
  const declaredCarried = declared.map((c) => carriedValue(c.value, fact.expectedValue));
  const distinctDeclared = new Map<string, unknown>();
  for (const value of declaredCarried) {
    const key = canonicalValue(value);
    if (!distinctDeclared.has(key)) distinctDeclared.set(key, value);
  }
  const declaredCarriesExpected = declaredCarried.some((v) => strictEqual(v, fact.expectedValue));

  // Attributable occurrences of the expected value (declared + text +
  // undeclared, minus same-valued different-source-field leaves).
  // Multiplicity counts LEAF matches (exact equality or, for strings,
  // substring containment) — the same rule the Oracle uses for its
  // matching-path count. A declared json-text path whose nested JSON
  // carries a number still counts as carrying the value for the
  // matched/different decision below, but adds no extra leaf occurrence.
  const matching = usable.filter(
    (c) => c.attributable !== false && leafMatches(c.value, fact.expectedValue),
  );
  const multiplicity = matching.reduce((sum, c) => sum + (c.occurrences ?? 1), 0);
  const matchingPaths = matching.map((c) => c.path);

  if (declaredCarriesExpected) {
    if (distinctDeclared.size > 1) {
      return done(
        "conflicting-values",
        multiplicity,
        [...distinctDeclared.values()],
        declared.map((c) => c.path),
        "json",
        `declared paths carry different values: ${[...distinctDeclared.keys()].sort().join(", ")}`,
      );
    }
    if (multiplicity > allowed) {
      return done(
        "exceeds-allowed",
        multiplicity,
        [fact.expectedValue],
        matchingPaths,
        matching[0]?.representation ?? "json",
        `expected value occurs ${multiplicity}x (allowed ${allowed})`,
      );
    }
    return done(
      "matched",
      multiplicity,
      [fact.expectedValue],
      matchingPaths,
      matching[0]?.representation ?? "json",
      "expected value present at a declared path with matching type",
    );
  }

  // Text / error-rendering form (pathless): count is per the text rules.
  const textMatches = usable.filter(
    (c) =>
      (c.source === "text" || c.source === "error-rendering") &&
      (c.occurrences ?? 0) > 0 &&
      strictEqual(carriedValue(c.value, fact.expectedValue), fact.expectedValue),
  );
  if (textMatches.length > 0) {
    const textCount = textMatches.reduce((sum, c) => sum + (c.occurrences ?? 1), 0);
    if (textCount > allowed) {
      return done(
        "exceeds-allowed",
        textCount,
        [fact.expectedValue],
        ["<text>"],
        "text",
        `value occurs ${textCount}x in the flattened text (allowed ${allowed})`,
      );
    }
    return done(
      "matched",
      textCount,
      [fact.expectedValue],
      ["<text>"],
      "text",
      "value present in the flattened tool text",
    );
  }

  // Expected value only at an undeclared JSON path: observed, with a
  // path-mismatch note (no duplication check on this branch, matching
  // the Oracle: an undeclared-path occurrence is not a second copy).
  if (multiplicity > 0) {
    return done(
      "matched",
      multiplicity,
      [fact.expectedValue],
      matchingPaths,
      "json",
      "expected value present in the provider request at an undeclared path (path mismatch noted)",
      { pathMismatch: true },
    );
  }

  if (distinctDeclared.size > 0) {
    if (distinctDeclared.size === 1) {
      return done(
        "different-value",
        1,
        [...distinctDeclared.values()],
        declared.map((c) => c.path),
        "json",
        `declared path carries a different value: ${[...distinctDeclared.keys()].join(", ")}`,
      );
    }
    return done(
      "conflicting-values",
      distinctDeclared.size,
      [...distinctDeclared.values()],
      declared.map((c) => c.path),
      "json",
      `declared paths carry different values: ${[...distinctDeclared.keys()].sort().join(", ")}`,
    );
  }

  // Absent: distinguish a filled slot (rewrite signal) from plain absence.
  if (opts.providerText !== undefined && typeof fact.expectedValue === "string") {
    const filler = detectTextSlotRewrite(fact, opts.source ?? null, opts.providerText);
    if (filler !== null) {
      return done(
        "different-value",
        0,
        [filler],
        ["<text>"],
        "text",
        `text slot holds ${JSON.stringify(filler)} instead of ${JSON.stringify(fact.expectedValue)}`,
      );
    }
  }
  return done("absent", 0, [], [], "none", "expected value absent from the provider request");
}
