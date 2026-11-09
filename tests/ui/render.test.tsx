// T010 — Vitest render tests (node renderToString, no jsdom):
// the Dashboard shell renders all five view labels, and the Field
// Diff view renders text labels + path evidence for every
// classification it is given (never colour alone).
import { describe, expect, test } from "vitest";
import { renderToString } from "react-dom/server";
import { App } from "../../src/ui/App";
import { FieldDiffView, OverviewView } from "../../src/ui/views";
import type { Analysis } from "../../src/ui/api";
import { CLASSIFICATIONS } from "../../src/ui/labels";

describe("App shell", () => {
  test("renders the five view labels and selectors", () => {
    const html = renderToString(<App />);
    expect(html).toContain("双通道镜 DualChannel");
    for (const label of ["总览", "Fixture Lab", "双边时间线", "Field Diff", "Report"]) {
      expect(html).toContain(label);
    }
    expect(html).toContain("选择客户端");
    expect(html).toContain("选择 fixture");
  });
});

describe("OverviewView", () => {
  test("renders text labels for every classification", () => {
    const html = renderToString(
      <OverviewView
        matrix={{
          clients: [
            {
              id: "cline",
              version: "3.0.74",
              fixtures: 32,
              captures: 32,
              linkable: 32,
              meetsExpectation: 32,
              factsTotal: 83,
              requiredTotal: 81,
              preservedRequired: 80,
              retentionRate: 80 / 81,
              classificationCounts: { PRESERVED: 80, MISSING: 0, DUPLICATED: 0, REWRITTEN: 0, CONFLICTED: 1, EXPECTED_CLIENT_HANDLED: 0, CAPTURE_INCOMPLETE: 0 },
            },
          ],
          total: 32,
          factsTotal: 83,
          classificationCounts: { PRESERVED: 80, MISSING: 0, DUPLICATED: 0, REWRITTEN: 0, CONFLICTED: 1, EXPECTED_CLIENT_HANDLED: 0, CAPTURE_INCOMPLETE: 0 },
        }}
        fixtures={[]}
      />,
    );
    for (const c of CLASSIFICATIONS) {
      expect(html).toContain(c);
    }
    expect(html).toContain("保留 PRESERVED");
    expect(html).toContain("矛盾 CONFLICTED");
    expect(html).toContain("98.8%");
  });
});

describe("FieldDiffView", () => {
  test("renders every classification with text label and path evidence", () => {
    const facts = CLASSIFICATIONS.map((c, i) => ({
      factId: `fact-${c.toLowerCase()}`,
      classification: c,
      expectedValue: `expected-${i}`,
      observedValues: [`observed-${i}`],
      multiplicity: 1,
      allowedMultiplicity: 1,
      sourcePaths: [`$.content[${i}].text`],
      providerPaths: [`$.messages[1].content`],
      representation: "text",
      witness: `witness-${i}`,
      expectedClassification: c,
      agreesWithExpected: true,
      conflictOrigin: "none",
      sourceConflict: false,
      evidence: { source: [`mcp-response.json:$.content[${i}].text`], provider: ["provider-request.json:$.messages[1].content"] },
    }));
    const analysis: Analysis = {
      schemaVersion: "dualchannel.classification.v1",
      fixtureId: "DC-TEST",
      clientId: "cline",
      facts,
      summary: {
        counts: { PRESERVED: 1, MISSING: 1, DUPLICATED: 1, REWRITTEN: 1, CONFLICTED: 1, EXPECTED_CLIENT_HANDLED: 1, CAPTURE_INCOMPLETE: 1 },
        requiredTotal: 7,
        preservedRequired: 1,
        retentionRate: 1 / 7,
        predictionAgreement: "7/7",
      },
      problems: [],
      fixtureSha256: "0".repeat(64),
    };
    const html = renderToString(<FieldDiffView analysis={analysis} />);
    expect(html).toContain("丢失 MISSING");
    expect(html).toContain("重复 DUPLICATED");
    expect(html).toContain("改写 REWRITTEN");
    expect(html).toContain("矛盾 CONFLICTED");
    expect(html).toContain("预期由客户端处理 EXPECTED_CLIENT_HANDLED");
    expect(html).toContain("捕获不完整 CAPTURE_INCOMPLETE");
    expect(html).toContain("mcp-response.json:$.content[0].text");
    expect(html).toContain("provider-request.json:$.messages[1].content");
    expect(html).toContain("允许");
    expect(html).toContain("出现次数");
  });
});
