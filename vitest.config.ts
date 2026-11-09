// T010 — Vitest config for the UI/API tests only.
// (The repo's other suites still run under node --test; see package.json.)
import { defineConfig } from "vitest/config";

export default defineConfig({
  root: ".",
  esbuild: { jsx: "automatic" },
  test: {
    include: ["tests/ui/**/*.{test,spec}.?(c|m)[jt]s?(x)"],
    environment: "node",
  },
});
