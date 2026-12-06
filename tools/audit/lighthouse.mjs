// Lighthouse, mobile and desktop presets, RUNS runs per URL (median by
// performance score, as Lighthouse's own docs recommend). Uses the installed
// Microsoft Edge, so no browser is downloaded.
//
//   node tools/audit/lighthouse.mjs [url ...]
//
// Writes docs/measurements/lighthouse.json (every run's scores and metrics) and
// the median run's HTML report per URL and preset to docs/measurements/lighthouse/.
import lighthouse from "lighthouse";
import desktopConfig from "lighthouse/core/config/desktop-config.js";
import * as chromeLauncher from "chrome-launcher";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const REPO = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const OUT = join(REPO, "docs", "measurements");
const EDGE = process.env.EDGE ?? "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const RUNS = Number(process.env.RUNS ?? 3);
const urls = process.argv.slice(2);
if (!urls.length) urls.push("https://duongnq2798.github.io/undercroft/");
mkdirSync(join(OUT, "lighthouse"), { recursive: true });

const presets = { mobile: undefined, desktop: desktopConfig };
const summary = [];
for (const url of urls) {
  for (const [preset, config] of Object.entries(presets)) {
    const runs = [];
    for (let i = 0; i < RUNS; i++) {
      const chrome = await chromeLauncher.launch({ chromePath: EDGE, chromeFlags: ["--headless=new", "--no-first-run"] });
      try {
        const r = await lighthouse(url, { port: chrome.port, output: "html", logLevel: "error" }, config);
        const lhr = r.lhr, a = lhr.audits;
        runs.push({
          html: r.report,
          scores: Object.fromEntries(Object.entries(lhr.categories).map(([k, c]) => [k, Math.round(c.score * 100)])),
          fcp: a["first-contentful-paint"].numericValue, lcp: a["largest-contentful-paint"].numericValue,
          cls: a["cumulative-layout-shift"].numericValue, tbt: a["total-blocking-time"].numericValue, si: a["speed-index"].numericValue,
          benchmarkIndex: lhr.environment.benchmarkIndex,
          failed: Object.values(a).filter((x) => x.score !== null && x.score < 1 && ["binary", "numeric", "metricSavings"].includes(x.scoreDisplayMode)).map((x) => x.id),
        });
      } finally {
        await chrome.kill();
      }
      const last = runs[runs.length - 1];
      console.error(`${preset.padEnd(7)} ${url} run ${i + 1}: ${JSON.stringify(last.scores)} LCP ${Math.round(last.lcp)} ms CLS ${last.cls.toFixed(3)} TBT ${Math.round(last.tbt)} ms`);
    }
    const sorted = [...runs].sort((x, y) => x.scores.performance - y.scores.performance);
    const median = sorted[Math.floor(sorted.length / 2)];
    const slug = new URL(url).hostname.replace(/\W+/g, "-") + "-" + preset;
    writeFileSync(join(OUT, "lighthouse", slug + ".html"), median.html);
    summary.push({ url, preset, runs: runs.map(({ html, ...rest }) => rest), median: (({ html, ...rest }) => rest)(median), report: `lighthouse/${slug}.html` });
  }
}
writeFileSync(join(OUT, "lighthouse.json"), JSON.stringify({ lighthouse: "13.7.0", browser: "Microsoft Edge (headless)", measuredAt: new Date().toISOString(), summary }, null, 2));
for (const s of summary) console.log(`${s.preset.padEnd(7)} ${s.url}  median ${JSON.stringify(s.median.scores)}  LCP ${Math.round(s.median.lcp)} ms  TBT ${Math.round(s.median.tbt)} ms  CLS ${s.median.cls.toFixed(3)}  not passing: ${s.median.failed.join(", ") || "none"}`);
