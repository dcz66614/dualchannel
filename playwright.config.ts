// T010 — Playwright config for the Dashboard keyboard E2E.
// Reuses the headless Chromium already cached on this VM
// (~/.cache/ms-playwright/chromium-1254, Chrome for Testing
// 158.0.8127.18); no browser download. The webServer starts the local
// loopback API (which also serves the built Dashboard) — no network.
import { defineConfig } from "@playwright/test";
import { execSync } from "node:child_process";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

function cachedChromium(): string {
  const candidates = [
    process.env.PLAYWRIGHT_CHROMIUM_PATH,
    join(homedir(), ".cache", "ms-playwright", "chromium-1254", "chrome-linux64", "chrome"),
    join(homedir(), ".cache", "ms-playwright", "chromium_headless_shell-1254", "chrome-headless-shell-linux64", "chrome-headless-shell"),
  ].filter((p): p is string => Boolean(p));
  for (const p of candidates) {
    if (existsSync(p)) return p;
  }
  throw new Error("no cached Chromium found; expected ~/.cache/ms-playwright/chromium-1254/chrome-linux64/chrome");
}

export const CHROMIUM_PATH = cachedChromium();

try {
  execSync(`"${CHROMIUM_PATH}" --version`, { stdio: "ignore" });
} catch {
  throw new Error(`cached Chromium at ${CHROMIUM_PATH} is not executable`);
}

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 120_000,
  expect: { timeout: 15_000 },
  reporter: [["list"]],
  use: {
    baseURL: "http://127.0.0.1:8123",
    launchOptions: { executablePath: CHROMIUM_PATH },
    trace: "off",
  },
  webServer: {
    command: "node dist/api/main.js --port 8123",
    url: "http://127.0.0.1:8123/api/health",
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
