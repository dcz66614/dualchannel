// T007 — Goose Provider-body projection adapter (DualChannel).
//
// Frozen projection contract for Goose CLI 1.57.0, derived from the 32
// real S0 captures in evidence/s0/captures/goose-DC-*.json (NOT assumed):
//   * The tool message is FLATTENED PLAIN TEXT: only the MCP content
//     text blocks, joined in order. structuredContent, annotations and
//     image data NEVER appear. A structured fact can therefore only be
//     observed when its value also occurs inside a content text block
//     (e.g. a JSON-text mirror) — and when it does not, the adapter
//     reports the fact absent. It never invents structured content
//     that Goose did not send.
//   * An image block is replaced by the fixed placeholder sentence
//     "This tool result included an image that was omitted as the model
//     does not support vision." — no MIME, no data. Image facts are
//     therefore absent on Goose unless the MIME string itself occurs in
//     the text (image-placeholder representation, only when the fixture
//     allows it).
//   * A JSON-RPC protocol error is rendered as text:
//     "The tool call returned the following error:\n<code>: <code>: MCP
//     error <code>: <message>(...)" — the code is echoed inside one
//     rendering, so code/message facts are counted PER TOOL MESSAGE,
//     not per substring occurrence.
//   * Goose injects operational context into the user message
//     (<turn-context> with <current-time> and <working-directory>);
//     that context is NOT tool-result content and is never searched for
//     facts (only tool messages are projected).
//
// The contract object below is the frozen projection: T008 and the
// review packs may import it, but nothing in this task mutates it at
// runtime. Version bumps require a fresh S0-style audit, not an edit.

import {
  candidatesFromJsonPayload,
  candidatesFromText,
  extractSourceValues,
  matchFact,
  type CandidateValue,
  type FactInput,
  type MatchOutcome,
  type Representation,
} from "../fact-matcher.js";
import { extract } from "../path-extractor.js";

export const GOOSE_PROJECTION_CONTRACT = {
  clientId: "goose",
  clientVersion: "1.57.0",
  contractVersion: "dualchannel.projection.goose.v1",
  toolMessageForm: "text",
  toolMessageLocation: "messages[] with role=tool -> content (flattened plain text of MCP content blocks only)",
  preservesStructuredContent: false,
  preservesImageData: false,
  imagePlaceholderText: "This tool result included an image that was omitted as the model does not support vision.",
  imagePlaceholderHasMime: false,
  errorRendering: 'text "The tool call returned the following error:\\n<code>: <code>: MCP error <code>: <message>(...)"',
  errorCounting: "per tool message, not per substring occurrence",
  contentParts: "content is a single flattened string; array content parts are joined as text when present (not observed in S0)",
  notes: "Frozen from evidence/s0/captures/goose-DC-001..032 (2026-11-08). Goose retention on the S0 set: 25/81 required facts; the 56 missing facts are all structuredContent / image / structured-error payloads.",
} as const;

export type ToolMessageForm = "json" | "json-error" | "text";

export interface ToolMessage {
  messageIndex: number;
  form: ToolMessageForm;
  raw: string;
  parsed: unknown;
  /** True when the actual form differs from the contract's toolMessageForm. */
  formMismatch: boolean;
}

export interface ProjectionResult {
  clientId: "goose";
  contractVersion: string;
  toolMessages: ToolMessage[];
  problems: string[];
}

export interface FixtureInput {
  fixtureId: string;
  facts: FactInput[];
  expectedDisposition: string;
  mcpResponse: unknown;
  clientProjection: Record<string, {
    expectedMultiplicityByFact?: Record<string, number>;
    expectedClassificationByFact?: Record<string, string>;
  }>;
}

/** The client-specific allowed multiplicity for one fact (fixture contract). */
export function allowedMultiplicityFor(fixture: FixtureInput, factId: string, fallback: number): number {
  const override = fixture.clientProjection?.goose?.expectedMultiplicityByFact?.[factId];
  return typeof override === "number" && override >= 1 ? override : fallback;
}

/** True when the fixture source is a JSON-RPC protocol error object. */
export function isProtocolErrorFixture(fixture: FixtureInput): boolean {
  const response = fixture.mcpResponse;
  return (
    response !== null &&
    typeof response === "object" &&
    !Array.isArray(response) &&
    (response as Record<string, unknown>).error !== undefined
  );
}

function classifyToolContent(raw: string): { form: ToolMessageForm; parsed: unknown } {
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { form: "text", parsed: null };
  }
  if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) {
    const obj = parsed as Record<string, unknown>;
    if ("content" in obj || "structuredContent" in obj) return { form: "json", parsed };
    if ("error" in obj) return { form: "json-error", parsed };
  }
  return { form: "text", parsed: null };
}

function toolMessageText(content: unknown): { raw: string; problems: string[] } {
  if (typeof content === "string") return { raw: content, problems: [] };
  if (Array.isArray(content)) {
    const parts: string[] = [];
    const problems: string[] = [];
    for (const part of content) {
      if (typeof part === "string") parts.push(part);
      else if (part !== null && typeof part === "object" && typeof (part as Record<string, unknown>).text === "string") {
        parts.push((part as Record<string, unknown>).text as string);
      } else if (
        part !== null &&
        typeof part === "object" &&
        (part as Record<string, unknown>).type === "image_url"
      ) {
        const imageUrl = (part as Record<string, unknown>).image_url;
        const url =
          imageUrl !== null && typeof imageUrl === "object"
            ? (imageUrl as Record<string, unknown>).url
            : undefined;
        if (typeof url === "string") parts.push(url);
        else problems.push("image_url part without a string url");
      } else {
        problems.push("unrecognised tool content part (ignored, not guessed)");
      }
    }
    return { raw: parts.join(""), problems };
  }
  if (content === null || content === undefined) return { raw: "", problems: ["tool message has no content"] };
  return { raw: JSON.stringify(content), problems: ["tool content was not a string; serialised as-is"] };
}

/** Locate the tool messages in a parsed Provider request body. */
export function projectGooseProviderBody(body: unknown): ProjectionResult {
  const problems: string[] = [];
  const toolMessages: ToolMessage[] = [];
  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    return { clientId: "goose", contractVersion: GOOSE_PROJECTION_CONTRACT.contractVersion, toolMessages, problems: ["provider body is not a JSON object"] };
  }
  const messages = (body as Record<string, unknown>).messages;
  if (!Array.isArray(messages)) {
    return { clientId: "goose", contractVersion: GOOSE_PROJECTION_CONTRACT.contractVersion, toolMessages, problems: ["provider body has no messages array"] };
  }
  messages.forEach((message, index) => {
    if (message === null || typeof message !== "object" || (message as Record<string, unknown>).role !== "tool") return;
    const { raw, problems: contentProblems } = toolMessageText((message as Record<string, unknown>).content);
    problems.push(...contentProblems.map((p) => `message ${index}: ${p}`));
    const { form, parsed } = classifyToolContent(raw);
    toolMessages.push({
      messageIndex: index,
      form,
      raw,
      parsed,
      // A JSON tool message on Goose would contradict the frozen
      // contract: flag it, do not silently treat it as text.
      formMismatch: form !== GOOSE_PROJECTION_CONTRACT.toolMessageForm,
    });
  });
  if (toolMessages.length === 0) problems.push("provider body contains no tool message");
  return { clientId: "goose", contractVersion: GOOSE_PROJECTION_CONTRACT.contractVersion, toolMessages, problems };
}

/** Source base64 of an image fact, for inline-data matching (text form only). */
function sourceBase64For(fact: FactInput, source: unknown): string | null {
  if (fact.valueKind !== "image-sha256") return null;
  for (const path of fact.sourcePaths) {
    // Only $.content[i].data paths hold base64; other paths are metadata.
    if (!/\.data$/.test(path)) continue;
    const result = extract(source, path);
    if (result.status === "found" && typeof result.value === "string") return result.value;
  }
  return null;
}

/**
 * Extract every fixture fact from a Goose Provider body. Returns one
 * MatchOutcome per fact (extraction observation only; T008 classifies).
 * `source` is the MCP result object (or protocol error object).
 *
 * Honesty rule: only tool messages are searched. Goose's <turn-context>
 * block in the user message and the tool definitions are never searched
 * for facts, and structuredContent that Goose dropped is reported
 * absent, never reconstructed from the fixture.
 */
export function extractGooseFacts(
  fixture: FixtureInput,
  source: unknown,
  body: unknown,
): MatchOutcome[] {
  const projection = projectGooseProviderBody(body);
  const protocolError = isProtocolErrorFixture(fixture);
  const providerText = projection.toolMessages.map((m) => m.raw).join("\n");
  return fixture.facts.map((fact) => {
    const sourceValues = extractSourceValues(fact, source);
    const candidates: CandidateValue[] = [];
    for (const message of projection.toolMessages) {
      if (message.form === "json" && !protocolError) {
        // Contract violation, not the expected form: extract it as JSON
        // (the evidence is what it is) but the formMismatch flag on the
        // message records that Goose did not behave as contracted.
        candidates.push(...candidatesFromJsonPayload(message.parsed, fact, source, message.raw));
      } else {
        candidates.push(
          ...candidatesFromText(message.raw, fact, {
            isProtocolError: protocolError,
            sourceBase64: sourceBase64For(fact, source),
          }),
        );
      }
    }
    return matchFact(fact, candidates, {
      allowedMultiplicity: allowedMultiplicityFor(fixture, fact.factId, fact.expectedMultiplicity),
      source,
      sourceValues,
      providerText,
    });
  });
}

export const GOOSE_ALLOWED_REPRESENTATIONS: Representation[] = ["json", "json-text", "text", "image-data", "image-placeholder"];
