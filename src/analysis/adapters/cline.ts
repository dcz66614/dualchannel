// T007 — Cline Provider-body projection adapter (DualChannel).
//
// Frozen projection contract for Cline CLI 3.0.74, derived from the 32
// real S0 captures in evidence/s0/captures/cline-DC-*.json (NOT assumed):
//   * The tool message is a JSON string of the full MCP CallToolResult
//     (content + structuredContent + isError), verbatim, including
//     image base64 data. Tool-result facts are therefore located by
//     the SAME JSONPaths as the fixture sourcePaths.
//   * A JSON-RPC protocol error is rendered as a JSON string
//     {"error": "MCP error <code>: <message>"} (form "json-error");
//     the code / message facts are matched by substring presence of
//     their JSON form in that rendering, counted per tool message.
//   * Cline never flattens the result to plain text in the S0 set:
//     every one of the 32 Cline tool messages parses as JSON.
//     If a future run produced a plain-text tool message, this adapter
//     reports form "text" and extracts text-form candidates instead of
//     pretending the JSON form exists (see formMismatch).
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

export const CLINE_PROJECTION_CONTRACT = {
  clientId: "cline",
  clientVersion: "3.0.74",
  contractVersion: "dualchannel.projection.cline.v1",
  toolMessageForm: "json",
  toolMessageLocation: "messages[] with role=tool -> content (JSON string of the full MCP result) -> same paths as sourcePaths",
  preservesStructuredContent: true,
  preservesImageData: true,
  errorRendering: 'json-error {"error": "MCP error <code>: <message>"}',
  contentParts: "content is a single JSON string; array content parts are joined as text when present (not observed in S0)",
  notes: "Frozen from evidence/s0/captures/cline-DC-001..032 (2026-11-08). Cline retention on the S0 set: 80/81 required facts.",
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
  clientId: "cline";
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
  const override = fixture.clientProjection?.cline?.expectedMultiplicityByFact?.[factId];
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
        // OpenAI content part: image data lives in a data URL, not text.
        // Keep the URL in the raw text so image decoding can find it.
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
export function projectClineProviderBody(body: unknown): ProjectionResult {
  const problems: string[] = [];
  const toolMessages: ToolMessage[] = [];
  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    return { clientId: "cline", contractVersion: CLINE_PROJECTION_CONTRACT.contractVersion, toolMessages, problems: ["provider body is not a JSON object"] };
  }
  const messages = (body as Record<string, unknown>).messages;
  if (!Array.isArray(messages)) {
    return { clientId: "cline", contractVersion: CLINE_PROJECTION_CONTRACT.contractVersion, toolMessages, problems: ["provider body has no messages array"] };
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
      formMismatch: form !== CLINE_PROJECTION_CONTRACT.toolMessageForm && form !== "json-error",
    });
  });
  if (toolMessages.length === 0) problems.push("provider body contains no tool message");
  return { clientId: "cline", contractVersion: CLINE_PROJECTION_CONTRACT.contractVersion, toolMessages, problems };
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
 * Extract every fixture fact from a Cline Provider body. Returns one
 * MatchOutcome per fact (extraction observation only; T008 classifies).
 * `source` is the MCP result object (or protocol error object).
 */
export function extractClineFacts(
  fixture: FixtureInput,
  source: unknown,
  body: unknown,
): MatchOutcome[] {
  const projection = projectClineProviderBody(body);
  const protocolError = isProtocolErrorFixture(fixture);
  const providerText = projection.toolMessages.map((m) => m.raw).join("\n");
  return fixture.facts.map((fact) => {
    const sourceValues = extractSourceValues(fact, source);
    const candidates: CandidateValue[] = [];
    for (const message of projection.toolMessages) {
      if (message.form === "json") {
        candidates.push(...candidatesFromJsonPayload(message.parsed, fact, source, message.raw));
      } else {
        // json-error (protocol error rendering) and plain text alike:
        // match by presence in the rendering, counted per tool message.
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

export const CLINE_ALLOWED_REPRESENTATIONS: Representation[] = ["json", "json-text", "text", "image-data", "image-placeholder"];
