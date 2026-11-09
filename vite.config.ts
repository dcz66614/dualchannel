// T010 — Vite build for the local Dashboard.
// Output goes to dist/ui (served by the loopback API server); base
// './' keeps asset paths relative so the build also opens offline.
// No remote resources, no CDN, no web fonts.
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  root: "src/ui",
  base: "./",
  plugins: [react()],
  build: {
    outDir: "../../dist/ui",
    emptyOutDir: true,
    sourcemap: false,
  },
});
