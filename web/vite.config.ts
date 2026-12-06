import { existsSync, readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";

const base = process.env.BASE ?? "/";

// Preload the two faces of the first paint (the h1 and the body copy), so they
// usually arrive before the text is drawn. The fallbacks are metric-matched, so
// a late font still moves nothing.
const FIRST_PAINT = [/^assets\/young-serif-latin-400-normal-.*\.woff2$/, /^assets\/atkinson-hyperlegible-latin-400-normal-.*\.woff2$/];
const preloadFonts = (): Plugin => ({
  name: "preload-first-paint-fonts",
  apply: "build",
  transformIndexHtml(_html, ctx) {
    const files = Object.keys(ctx.bundle ?? {}).filter((f) => FIRST_PAINT.some((re) => re.test(f)));
    if (files.length !== FIRST_PAINT.length) throw new Error(`preload: expected ${FIRST_PAINT.length} first-paint fonts, found ${files.length}`);
    return files.map((f) => ({ tag: "link", attrs: { rel: "preload", as: "font", type: "font/woff2", href: base + f, crossorigin: "" }, injectTo: "head" as const }));
  },
});

// Put the snapshot of the first render inside #app (see scripts/prerender.mjs).
const firstPaint = (): Plugin => ({
  name: "first-paint-snapshot",
  apply: "build",
  transformIndexHtml(html) {
    const path = new URL("./src/first-paint.html", import.meta.url);
    if (!existsSync(path)) return html;
    const snap = readFileSync(path, "utf8").replace(/^<!--.*?-->\n/, "").trim();
    return html.replace('<div id="app"></div>', `<div id="app">${snap}</div>`);
  },
});

// Static site, served from GitHub Pages under /<repo>/ (BASE) or from / locally.
export default defineConfig({
  base,
  // like GitHub Pages: unknown paths are 404s, not the app (the app routes by #hash)
  appType: "mpa",
  plugins: [preloadFonts(), firstPaint()],
  oxc: { jsx: { runtime: "automatic", importSource: "preact" } },
  build: { target: "es2022", cssMinify: true, assetsInlineLimit: 0, reportCompressedSize: true },
});
