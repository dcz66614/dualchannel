// T010 — Dashboard keyboard E2E (Playwright, cached Chromium, local
// loopback only). Flow, all by keyboard:
//   focus fixture select -> ArrowDown to DC-002
//   -> Tab to 双边时间线 -> Enter
//   -> Tab to Field Diff -> Enter
//   -> Tab to Report -> Enter -> load preview -> export JSON (download)
// Every request is recorded; external (non-loopback) requests must be 0.
// Screenshots: evidence/tests/t010/screenshots/ (desktop + narrow).
import { expect, test, type Page } from "@playwright/test";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const SHOT_DIR = resolve("evidence", "tests", "t010", "screenshots");
const EXPORT_PATH = resolve("evidence", "tests", "t010", "report-export.json");
const LOOPBACK = "http://127.0.0.1:8123";

async function activeText(page: Page): Promise<string> {
  return page.evaluate(() => document.activeElement?.textContent ?? "");
}

test.describe("dashboard keyboard flow", () => {
  test.beforeAll(() => {
    mkdirSync(SHOT_DIR, { recursive: true });
    mkdirSync(resolve("evidence", "tests", "t010"), { recursive: true });
  });

  test("desktop: keyboard select fixture -> timeline -> field diff -> export report", async ({ page }) => {
    const external: string[] = [];
    const all: string[] = [];
    page.on("request", (req) => {
      all.push(req.url());
      if (!req.url().startsWith(LOOPBACK)) external.push(req.url());
    });

    await page.goto("/");
    await expect(page.getByText(/本地证据已加载|已加载 cline \/ DC-001/)).toBeVisible();
    await page.screenshot({ path: join(SHOT_DIR, "desktop-overview.png") });

    // 1. Keyboard: focus the fixture select, ArrowDown to DC-002.
    const fixtureSelect = page.locator('select[aria-label="选择 fixture"]');
    await fixtureSelect.focus();
    expect(await activeText(page)).toContain("DC-001");
    await page.keyboard.press("ArrowDown");
    await expect(page.getByText(/已加载 cline \/ DC-002/)).toBeVisible();

    // 2. Keyboard: Tab x3 from the fixture select -> 双边时间线, Enter.
    await page.keyboard.press("Tab");
    expect(await activeText(page)).toContain("总览");
    await page.keyboard.press("Tab");
    expect(await activeText(page)).toContain("Fixture Lab");
    await page.keyboard.press("Tab");
    expect(await activeText(page)).toContain("双边时间线");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: /双边时间线 — cline \/ DC-002/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: "步骤 1 — MCP request" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "步骤 3 — Provider request" })).toBeVisible();

    // 3. Keyboard: Tab -> Field Diff, Enter.
    await page.keyboard.press("Tab");
    expect(await activeText(page)).toContain("Field Diff");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: /Field Diff — cline \/ DC-002/ })).toBeVisible();
    await expect(page.getByText("保留 PRESERVED").first()).toBeVisible();
    await expect(page.getByText(/mcp-response\.json:/).first()).toBeVisible();
    await page.screenshot({ path: join(SHOT_DIR, "desktop-field-diff.png") });

    // 4. Keyboard: Tab -> Report, Enter; Tab -> 加载报告预览, Enter.
    await page.keyboard.press("Tab");
    expect(await activeText(page)).toContain("Report");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: /Report — cline \/ DC-002/ })).toBeVisible();
    await page.keyboard.press("Tab");
    expect(await activeText(page)).toContain("加载报告预览");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: "JSON 报告" })).toBeVisible();
    await expect(page.getByText(/"runHash"/).first()).toBeVisible();

    // 5. Keyboard: Tab -> 导出 JSON link, Enter -> download.
    await page.keyboard.press("Tab");
    expect(await activeText(page)).toContain("导出 JSON");
    const downloadPromise = page.waitForEvent("download");
    await page.keyboard.press("Enter");
    const download = await downloadPromise;
    await download.saveAs(EXPORT_PATH);
    expect(existsSync(EXPORT_PATH)).toBe(true);
    const exported = readFileSync(EXPORT_PATH, "utf8");
    expect(exported).toContain('"runHash"');
    expect(exported).toContain("DC-002");

    // 6. Offline: no external requests at all.
    expect(all.length).toBeGreaterThan(0);
    expect(external).toEqual([]);
  });

  test("narrow: readable list view at 390px", async ({ page }) => {
    const external: string[] = [];
    page.on("request", (req) => {
      if (!req.url().startsWith(LOOPBACK)) external.push(req.url());
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await expect(page.getByText(/本地证据已加载|已加载 cline \/ DC-001/)).toBeVisible();
    await page.screenshot({ path: join(SHOT_DIR, "narrow-overview.png") });

    // Keyboard: focus Field Diff nav button, Enter.
    await page.locator('button:has-text("Field Diff")').focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: /Field Diff — cline \/ DC-001/ })).toBeVisible();
    await expect(page.getByText("保留 PRESERVED").first()).toBeVisible();
    await expect(page.getByText(/mcp-response\.json:/).first()).toBeVisible();
    await page.screenshot({ path: join(SHOT_DIR, "narrow-field-diff.png") });
    expect(external).toEqual([]);
  });
});
