import { defineConfig } from "vite";

// Static site, served from GitHub Pages under /<repo>/ (BASE) or from / locally.
export default defineConfig({
  base: process.env.BASE ?? "/",
  oxc: { jsx: { runtime: "automatic", importSource: "preact" } },
  build: { target: "es2022", cssMinify: true, assetsInlineLimit: 0, reportCompressedSize: true },
});
