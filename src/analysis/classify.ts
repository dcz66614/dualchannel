// T008 — deterministic classifier (DualChannel).
//
// Implements PROJECT_BOOK §5.6, written from the spec (not from the
// Oracle): for each factId —
//   1. take the source value from the MCP raw result via sourcePaths;
//   2. check for a source-level conflict;
//   3. take candidate values from the Provider request body via the
//      client adapter (T007; imported, never modified);
//   4. decode per allowedRepresentations (done by fact-matcher);
//   5. compare value, type, occurrence count and path;
//   6. output exactly one classification plus evidence locations.
//
// Precedence (spec §5.6 order, matching the independent Oracle's
// contract — source first, then capture completeness, then the
// observation mapping):
//   a. CAPTURE_INCOMPLETE when the necessary source or Provider
//      evidence is missing/unreadable (no Provider body at all, no
//      post-tool Provider request while the fixture expects the fact
//      to be model-visible, or a required fact's declared source path
//      neither resolves nor is absent-by-contract).
//   b. CONFLICTED when the source itself carries two or more
//      different values for the fact (sourceConflict). A source
//      conflict and a client-side (Provider) conflict are recorded
//      SEPARATELY (conflictOrigin "source" / "client" / "both"); they
//      are never merged into one "correct" value.
//   c. EXPECTED_CLIENT_HANDLED when there is no post-tool Provider
//      request AND the fixture disposition is EXPECTED_CLIENT_HANDLED.
//   d. Optional facts (required=false) whose source path is absent:
//      consistent absence is PRESERVED, an invented value REWRITTEN.
//   e. Otherwise the MatchOutcome maps 1:1 — matched -> PRESERVED,
//      absent -> MISSING, different-value -> REWRITTEN,
//      conflicting-values -> CONFLICTED (client-side),
//      exceeds-allowed -> DUPLICATED (only above the fixture's
//      allowed multiplicity; a declared mirror within the allowed
//      count is never DUPLICATED).
//
// Protocol-error trap (DC-029/030/032, T007 handoff): the fixture
// sourcePaths "$.error.code" / "$.error.message" are relative to the
// RAW JSON-RPC response object {"error": {...}}, NOT to the unpacked
// error object the adapters receive as `source`. The classifier must
// therefore NEVER resolve those paths against the unpacked object to
// take a source value, and must never treat their non-resolution as
// missing source evidence: protocol-error facts go through the
// error-rendering branch (the MatchOutcome the adapters produce from
// the clients' rendered error text), exactly as the Oracle does.
// Evidence locations for those facts still cite the fixture paths as
// written (raw-response-relative).
//
// Declared-path audit (T008-level, classifier-owned): the T007
// extraction layer drops a declared-path candidate whose string parses
// as JSON but no longer carries the expected value, so a rewrite inside
// a JSON-text mirror (MUT-CONFLICT-002) would be invisible to the
// matcher alone. The classifier therefore compares the declared-path
// carried values itself (step 5 of §5.6) from the Provider payload,
// using only the public T007 primitives (extract / carriedValue) —
// T007's files are NOT modified. This is recorded as a T007
// observation for the T013 independent review, not a silent fix.
//
// Every classification carries evidence locations: the fixture field
// path(s) plus the original evidence file and location
// ("mcp-response.json:<sourcePath>" / "provider-request.json:<path>"),
// so any anomaly can be traced back to the raw capture without
// guessing. No classification is ever relaxed to make a test pass, and
// no disagreement with the Oracle is averaged away: a mismatch is a
// FAIL to be investigated.
//
// Pure functions only: no I/O, no network, no clock, no randomness.
// This module does NOT import the Oracle, and the Oracle does not
// import this module.

import {
  canonicalValue,
  carriedValue,
  extractSourceValues,
  strictEqual,
  type FactInput,
  type MatchOutcome,
} from "./fact-matcher.js";
import { extract } from "./path-extractor.js";
import {
  extractClineFacts,
  isProtocolErrorFixture as isProtocolErrorFixtureCline,
  projectClineProviderBody,
  type FixtureInput,
} from "./adapters/cline.js";
import {
  extractGooseFacts,
  projectGooseProviderBody,
} from "./adapters/goose.js";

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

/** Where a source conflict / provider conflict was observed. Never merged. */
export type ConflictOrigin = "none" | "source" | "client" | "both";

export interface EvidenceLocations {
  /** Original source evidence, e.g. "mcp-response.json:$.structuredContent.count". */
  source: string[];
  /** Original Provider evidence, e.g. "provider-request.json:$.structuredContent.count". */
  provider: string[];
}

export interface FactClassification {
  factId: string;
  classification: Classification;
  expectedValue: unknown;
  observedValues: unknown[];
  multiplicity: number;
  allowedMultiplicity: number;
  sourcePaths: string[];
  providerPaths: string[];
  representation: string;
  witness: string;
  /** Fixture-predicted class for this client/fact, when the fixture declares one. */
  expectedClassification?: string;
  agreesWithExpected?: boolean | null;
  /** "source" = the MCP source disagrees with itself; "client" = the Provider request disagrees with itself / the source. */
  conflictOrigin: ConflictOrigin;
  sourceConflict: boolean;
  /** Field path(s) + original evidence location for every value in this result. */
  evidence: EvidenceLocations;
}

export interface CaptureClassification {
  schemaVersion: "dualchannel.classification.v1";
  fixtureId: string;
  clientId: string;
  facts: FactClassification[];
  summary: {
    counts: Record<Classification, number>;
    requiredTotal: number;
    preservedRequired: number;
    retentionRate: number | null;
    predictionAgreement: string;
  };
  problems: string[];
}

export interface ClassifyFactContext {
  /** True when a post-tool Provider request with a tool message exists. */
  hasPostTool: boolean;
  /** True for JSON-RPC protocol-error fixtures (DC-029/030/032): sourcePaths are raw-response-relative. */
  isProtocolError: boolean;
  /**
   * Distinct values the SOURCE carries for this fact (from
   * extractSourceValues). Used as the observed values of a
   * source-conflict result: the conflict lives in the source, so the
   * Provider observation alone (e.g. Goose's flattened text, which
   * carries only one of the two values) must not hide the other one.
   */
  sourceDistinctValues?: unknown[];
  /**
   * Distinct values carried at the fact's DECLARED paths in the
   * Provider request's JSON-form tool message(s), computed by
   * classifyCapture straight from the payload (see the declared-path
   * audit in classifyFactForClient). Undefined when there is no
   * JSON-form tool message or the fact is an image fact (whose
   * declared paths are data/metadata paths, not comparable values).
   */
  declaredCarried?: unknown[];
}

/** Unpack a raw MCP JSON-RPC response line: result -> result, error -> error object. */
export function sourceObject(mcpResponse: unknown): unknown {
  if (mcpResponse !== null && typeof mcpResponse === "object" && !Array.isArray(mcpResponse)) {
    const obj = mcpResponse as Record<string, unknown>;
    if ("result" in obj) return obj.result;
    if ("error" in obj) return obj.error;
  }
  return mcpResponse;
}

/** True when the fixture's MCP response is a JSON-RPC protocol error object. */
export function isProtocolErrorFixture(fixture: FixtureInput): boolean {
  return isProtocolErrorFixtureCline(fixture);
}

/** Provider evidence location for one provider path (pathless forms name the tool message). */
export function providerEvidenceLocation(providerPath: string): string {
  switch (providerPath) {
    case "<text>":
      return "provider-request.json:messages[] role=tool content (flattened text)";
    case "<error-rendering>":
      return "provider-request.json:messages[] role=tool content (error rendering)";
    case "<image-block>":
      return "provider-request.json:messages[] role=tool content (image block)";
    case "<provider>":
      return "provider-request.json:messages[] role=tool";
    default:
      return `provider-request.json:${providerPath}`;
  }
}

export function evidenceLocationsFor(
  fact: FactInput,
  providerPaths: string[],
  providerInspected = false,
): EvidenceLocations {
  return {
    source: fact.sourcePaths.map((p) => `mcp-response.json:${p}`),
    provider:
      providerPaths.length > 0
        ? providerPaths.map(providerEvidenceLocation)
        : providerInspected
          ? ["provider-request.json:messages[] role=tool content (inspected; no matching value)"]
          : [],
  };
}

function expectedClassificationFor(fixture: FixtureInput, clientId: string, factId: string): string | undefined {
  const proj = (fixture.clientProjection as Record<string, { expectedClassificationByFact?: Record<string, string> } | undefined> | undefined)?.[clientId];
  return proj?.expectedClassificationByFact?.[factId];
}

function makeResult(
  fixture: FixtureInput,
  clientId: string,
  fact: FactInput,
  outcome: MatchOutcome,
  classification: Classification,
  witness: string,
  conflictOrigin: ConflictOrigin,
  providerPathsOverride?: string[],
): FactClassification {
  const providerPaths = providerPathsOverride ?? outcome.providerPaths;
  const expected = expectedClassificationFor(fixture, clientId, fact.factId);
  return {
    factId: fact.factId,
    classification,
    expectedValue: fact.expectedValue,
    observedValues: outcome.observedValues,
    multiplicity: outcome.multiplicity,
    allowedMultiplicity: outcome.allowedMultiplicity,
    sourcePaths: [...fact.sourcePaths],
    providerPaths: [...providerPaths],
    representation: outcome.representation,
    witness,
    expectedClassification: expected,
    agreesWithExpected: expected === undefined ? null : classification === expected,
    conflictOrigin,
    sourceConflict: outcome.sourceConflict,
    evidence: evidenceLocationsFor(fact, providerPaths, true),
  };
}

/**
 * Classify one fact from its T007 MatchOutcome.
 *
 * `sourcePathsUnresolved` lists the fact's source paths that the
 * extractor could not resolve at all (invalid path / traversal through
 * a scalar). For protocol-error fixtures this list is ignored: their
 * paths are raw-response-relative and are never resolved against the
 * unpacked error object (see the module header).
 */
export function classifyFact(
  fixture: FixtureInput,
  fact: FactInput,
  outcome: MatchOutcome,
  ctx: ClassifyFactContext,
  sourcePathsUnresolved: string[] = [],
): FactClassification {
  // No client id is known at this entry point, so the fixture's
  // per-client expected classification is not consulted here
  // (agreesWithExpected stays null); classifyCapture always uses
  // classifyFactForClient with the real client id.
  return classifyFactForClient(fixture, fact, outcome, ctx, sourcePathsUnresolved, "");
}

/**
 * Classify one fact, with the client id explicit (used by
 * classifyCapture; classifyFact defaults to "" only when called
 * without a client, in which case expectedClassification is looked up
 * against neither client and agreesWithExpected stays null).
 */
export function classifyFactForClient(
  fixture: FixtureInput,
  fact: FactInput,
  outcome: MatchOutcome,
  ctx: ClassifyFactContext,
  sourcePathsUnresolved: string[],
  clientId: string,
): FactClassification {
  const withClient = (
    classification: Classification,
    witness: string,
    origin: ConflictOrigin,
    paths?: string[],
    observedValues?: unknown[],
  ) => {
    const result = makeResult(fixture, clientId, fact, outcome, classification, witness, origin, paths);
    if (observedValues !== undefined) result.observedValues = observedValues;
    return result;
  };

  // Step 1 — source evidence itself unusable (never for protocol-error
  // fixtures: their sourcePaths are raw-response-relative by contract).
  if (!ctx.isProtocolError && fact.required && sourcePathsUnresolved.length > 0) {
    return withClient(
      "CAPTURE_INCOMPLETE",
      `source path(s) could not be resolved, so the source value cannot be taken: ${sourcePathsUnresolved.join(", ")}`,
      "none",
      [],
    );
  }

  // Step 2 — source-level conflict first, recorded separately from any
  // client-side conflict. Never pick one of the values as "correct".
  // Observed values are the conflicting SOURCE values (a Provider
  // observation that carries only one of them must not hide the other).
  if (outcome.sourceConflict) {
    const clientAlsoConflicts = outcome.status === "conflicting-values";
    const sourceValues = ctx.sourceDistinctValues !== undefined && ctx.sourceDistinctValues.length > 0
      ? ctx.sourceDistinctValues
      : outcome.observedValues;
    const result = withClient(
      "CONFLICTED",
      `source carries conflicting values for this fact: ${JSON.stringify(sourceValues)}${clientAlsoConflicts ? "; the Provider request also carries conflicting values" : ""}`,
      clientAlsoConflicts ? "both" : "source",
      undefined,
      sourceValues,
    );
    // Multiplicity of a source conflict is the number of distinct
    // source values in conflict (the Oracle's convention: the count of
    // resolved source paths carrying a value), not the Provider
    // observation count — Goose's flattened text may carry only one
    // of the two values, but the conflict itself still has two sides.
    result.multiplicity = sourceValues.length;
    return result;
  }

  // Step 3 — no post-tool Provider request.
  if (!ctx.hasPostTool) {
    if (fixture.expectedDisposition === "EXPECTED_CLIENT_HANDLED") {
      return withClient(
        "EXPECTED_CLIENT_HANDLED",
        "no post-tool Provider request; fixture expects the client to handle this result internally",
        "none",
        [],
      );
    }
    return withClient(
      "CAPTURE_INCOMPLETE",
      "no post-tool Provider request carries a tool message, so the fact cannot be judged",
      "none",
      [],
    );
  }

  // Step 4 — optional fact whose source path is absent.
  if (!fact.required && outcome.sourceAbsent) {
    if (outcome.status === "different-value") {
      return withClient(
        "REWRITTEN",
        `optional fact absent in the source but a value appears in the Provider request: ${outcome.witness}`,
        "none",
      );
    }
    return withClient(
      "PRESERVED",
      "optional fact absent in the source and consistently absent in the Provider request",
      "none",
      [],
    );
  }

  // Step 4b — required fact whose source is absent (non-protocol):
  // the source evidence needed to judge it does not exist.
  if (!ctx.isProtocolError && fact.required && outcome.sourceAbsent) {
    return withClient(
      "CAPTURE_INCOMPLETE",
      "required fact has no value at any declared source path, so there is no source evidence to compare against",
      "none",
      [],
    );
  }

  // Step 5a — declared-path audit (JSON form only, never for image
  // facts or protocol-error renderings). The T007 extraction layer
  // drops a declared-path candidate whose representation is not
  // decodable for the fact — in particular a $.content[i].text leaf
  // whose string parses as JSON but no longer CARRIES the expected
  // value (e.g. MUT-CONFLICT-002: the order_id inside DC-021's JSON
  // mirror was replaced). Dropping it would hide exactly the signal
  // §5.6 step 5 requires the classifier to compare: a declared path
  // holding a different value. The classifier therefore compares the
  // declared-path carried values itself, with the Oracle's precedence:
  //   * declared paths carry the expected value AND another distinct
  //     value -> CONFLICTED (client-side), whatever the matcher said;
  //   * declared paths carry only (a) different value(s) and the
  //     matcher found the fact absent anywhere else -> REWRITTEN
  //     (one distinct value) / CONFLICTED (several).
  // A declared different value does NOT override a "matched" outcome
  // reached via an undeclared path — the Oracle likewise reports that
  // as PRESERVED (value present, path mismatch noted) — nor does it
  // override an outcome the matcher already classified as
  // different-value / conflicting-values / exceeds-allowed.
  if (ctx.declaredCarried !== undefined && fact.valueKind !== "image-sha256") {
    const distinct = ctx.declaredCarried;
    const carriesExpected = distinct.some((v) => strictEqual(v, fact.expectedValue));
    if (carriesExpected && distinct.length > 1) {
      return withClient(
        "CONFLICTED",
        `declared Provider paths carry different values for this fact: ${JSON.stringify(distinct)}`,
        "client",
        undefined,
        distinct,
      );
    }
    if (!carriesExpected && distinct.length > 0 && outcome.status === "absent") {
      if (distinct.length === 1) {
        const result = withClient(
          "REWRITTEN",
          `declared Provider path carries a different value: ${JSON.stringify(distinct[0])}`,
          "none",
          undefined,
          distinct,
        );
        // Oracle convention: a declared path holding a different value
        // counts multiplicity 1 (one observed value, not the expected one).
        result.multiplicity = 1;
        return result;
      }
      return withClient(
        "CONFLICTED",
        `declared Provider paths carry different values for this fact: ${JSON.stringify(distinct)}`,
        "client",
        undefined,
        distinct,
      );
    }
  }

  // Step 5 — observation mapping (value / type / count / path).
  switch (outcome.status) {
    case "matched":
      return withClient("PRESERVED", outcome.witness, "none");
    case "absent":
      return withClient("MISSING", outcome.witness, "none");
    case "different-value":
      return withClient("REWRITTEN", outcome.witness, "none");
    case "conflicting-values":
      return withClient(
        "CONFLICTED",
        `Provider request carries conflicting values for this fact: ${outcome.witness}`,
        "client",
      );
    case "exceeds-allowed":
      return withClient(
        "DUPLICATED",
        `${outcome.witness} (allowed ${outcome.allowedMultiplicity})`,
        "none",
      );
    default:
      return withClient("CAPTURE_INCOMPLETE", `unrecognised match status: ${String(outcome.status)}`, "none");
  }
}

export interface ClassifyCaptureOptions {
  /**
   * Envelope flag: the chosen Provider request contains a tool result.
   * When omitted, it is derived from the Provider body itself (a tool
   * message must actually be present). The effective value is the AND
   * of the envelope flag and the body's tool messages, matching the
   * Oracle: an envelope claim with no tool message in the body is not
   * usable post-tool evidence.
   */
  hasPostTool?: boolean;
}

/**
 * Classify every fact of one capture.
 *
 * `source` is the unpacked MCP result object (or protocol error
 * object) — see sourceObject(). `providerBody` is the parsed Provider
 * request body, or null when the capture has none. `clientId` is
 * "cline" or "goose".
 */
export function classifyCapture(
  fixture: FixtureInput,
  source: unknown,
  providerBody: unknown,
  clientId: "cline" | "goose",
  opts: ClassifyCaptureOptions = {},
): CaptureClassification {
  const problems: string[] = [];
  const protocolError = isProtocolErrorFixture(fixture);
  const noEvidence = (witness: string): CaptureClassification => {
    const facts = fixture.facts.map((fact) => {
      const expected = expectedClassificationFor(fixture, clientId, fact.factId);
      return {
        factId: fact.factId,
        classification: "CAPTURE_INCOMPLETE" as Classification,
        expectedValue: fact.expectedValue,
        observedValues: [] as unknown[],
        multiplicity: 0,
        allowedMultiplicity: fact.expectedMultiplicity,
        sourcePaths: [...fact.sourcePaths],
        providerPaths: [] as string[],
        representation: "none",
        witness,
        expectedClassification: expected,
        agreesWithExpected: expected === undefined ? null : false,
        conflictOrigin: "none" as ConflictOrigin,
        sourceConflict: false,
        evidence: evidenceLocationsFor(fact, []),
      };
    });
    const counts = Object.fromEntries(CLASSIFICATIONS.map((c) => [c, 0])) as Record<Classification, number>;
    counts.CAPTURE_INCOMPLETE = facts.length;
    const requiredTotal = fixture.facts.filter((f) => f.required).length;
    return {
      schemaVersion: "dualchannel.classification.v1",
      fixtureId: fixture.fixtureId,
      clientId,
      facts,
      summary: {
        counts,
        requiredTotal,
        preservedRequired: 0,
        retentionRate: requiredTotal > 0 ? 0 : null,
        predictionAgreement: `0/${facts.filter((f) => f.expectedClassification !== undefined).length}`,
      },
      problems,
    };
  };

  if (source === null || source === undefined) {
    problems.push("MCP source result missing (mcp-response.json absent or unreadable)");
    return noEvidence("no MCP source evidence: mcp-response.json missing or unreadable");
  }
  if (providerBody === null || providerBody === undefined || typeof providerBody !== "object" || Array.isArray(providerBody)) {
    problems.push("Provider request body missing or not a JSON object (provider-request.json absent or unreadable)");
    return noEvidence("no Provider evidence: provider-request.json missing, unreadable, or not a JSON object");
  }

  const projection = clientId === "cline" ? projectClineProviderBody(providerBody) : projectGooseProviderBody(providerBody);
  const bodyHasToolMessage = projection.toolMessages.length > 0;
  const hasPostTool = opts.hasPostTool === undefined ? bodyHasToolMessage : opts.hasPostTool && bodyHasToolMessage;
  if (!bodyHasToolMessage) problems.push("provider body contains no tool message");

  const outcomes = clientId === "cline"
    ? extractClineFacts(fixture, source, providerBody)
    : extractGooseFacts(fixture, source, providerBody);

  // Declared-path audit input: the first JSON-form tool message's
  // payload (the Oracle uses the first JSON tool message too). Image
  // facts are excluded — their declared paths are data/metadata paths,
  // and image comparison is the matcher's own branch.
  const jsonPayload =
    projection.toolMessages.find((m) => m.form === "json")?.parsed ?? null;

  const facts: FactClassification[] = fixture.facts.map((fact, i) => {
    const outcome = outcomes[i];
    // Unresolved source paths (only meaningful off the protocol-error
    // branch, whose paths are raw-response-relative by contract).
    const sourceValues = protocolError ? null : extractSourceValues(fact, source);
    const unresolved = sourceValues
      ? sourceValues.perPath.filter((p) => p.status === "unresolved").map((p) => p.path)
      : [];
    let declaredCarried: unknown[] | undefined;
    if (jsonPayload !== null && fact.valueKind !== "image-sha256") {
      const seen = new Set<string>();
      declaredCarried = [];
      for (const p of fact.sourcePaths) {
        const result = extract(jsonPayload, p);
        if (result.status !== "found") continue;
        const carried = carriedValue(result.value, fact.expectedValue);
        const key = canonicalValue(carried);
        if (!seen.has(key)) {
          seen.add(key);
          declaredCarried.push(carried);
        }
      }
    }
    return classifyFactForClient(
      fixture,
      fact,
      outcome,
      {
        hasPostTool,
        isProtocolError: protocolError,
        sourceDistinctValues: sourceValues?.distinctCarried,
        declaredCarried,
      },
      unresolved,
      clientId,
    );
  });

  const counts = Object.fromEntries(CLASSIFICATIONS.map((c) => [c, 0])) as Record<Classification, number>;
  for (const f of facts) counts[f.classification] += 1;
  const required = fixture.facts.filter((f) => f.required);
  const preservedRequired = facts.filter(
    (f) => f.classification === "PRESERVED" && required.some((rf) => rf.factId === f.factId),
  ).length;
  const withExpected = facts.filter((f) => f.agreesWithExpected !== null && f.agreesWithExpected !== undefined);
  const agreed = withExpected.filter((f) => f.agreesWithExpected === true).length;
  return {
    schemaVersion: "dualchannel.classification.v1",
    fixtureId: fixture.fixtureId,
    clientId,
    facts,
    summary: {
      counts,
      requiredTotal: required.length,
      preservedRequired,
      retentionRate: required.length > 0 ? preservedRequired / required.length : null,
      predictionAgreement: `${agreed}/${withExpected.length}`,
    },
    problems,
  };
}
