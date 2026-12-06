// Measures the web client's load in a real browser, with no extra packages:
// headless Microsoft Edge over the DevTools protocol, a fresh profile and an
// empty cache for every run.
//
//   node web/scripts/vitals.mjs [url ...]          (default: the live site)
//   RUNS=5 node web/scripts/vitals.mjs http://localhost:4173/
//
// Two profiles, both with the settings Lighthouse uses for them:
//   mobile:  412x823 at DPR 1.75, CPU slowed 4x, 150 ms RTT, 1.6 Mbit/s down
//   desktop: 1350x940, no throttling
// Reports the median of RUNS runs for FCP, LCP, CLS, TBT (long-task time over
// 50 ms between FCP and 5 s after load), JS and total bytes on the wire, and the
// time until the survey has drawn rooms read from the chain. Also lists
// interactive elements with no accessible name (from the browser's own
// accessibility tree). This is not Lighthouse and not axe; it says what it measured.
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

const EDGE = process.env.EDGE ?? "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const RUNS = Number(process.env.RUNS ?? 3);
const urls = process.argv.slice(2);
if (!urls.length) urls.push("https://duongnq2798.github.io/undercroft/");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const PROFILES = {
  mobile: { width: 412, height: 823, dpr: 1.75, mobile: true, cpu: 4, net: { latency: 150, downloadThroughput: (1638.4 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 } },
  desktop: { width: 1350, height: 940, dpr: 1, mobile: false, cpu: 1, net: null },
};

// Runs in the page before any of its own scripts.
const OBSERVE = `(() => {
  const v = window.__v = { lcp: 0, lcpEl: "", cls: 0, shifts: [], long: [], fcp: 0 };
  const name = (n) => !n || !n.tagName ? String(n && n.nodeName) : n.tagName.toLowerCase() + (n.className && typeof n.className === "string" ? "." + n.className.trim().split(/\\s+/).join(".") : "");
  new PerformanceObserver((l) => { for (const e of l.getEntries()) { v.lcp = e.startTime; v.lcpEl = name(e.element); } }).observe({ type: "largest-contentful-paint", buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) { v.cls += e.value; v.shifts.push([Math.round(e.startTime), Number(e.value.toFixed(4)), (e.sources || []).map((s) => name(s.node) + "@" + Math.round(s.previousRect.y) + ">" + Math.round(s.currentRect.y) + "h" + Math.round(s.previousRect.height) + ">" + Math.round(s.currentRect.height)).join(" ")]); } }).observe({ type: "layout-shift", buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) v.long.push([e.startTime, e.duration]); }).observe({ type: "longtask", buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.name === "first-contentful-paint") v.fcp = e.startTime; }).observe({ type: "paint", buffered: true });
})();`;

async function once(url, prof, port) {
  const dir = mkdtempSync(join(tmpdir(), "uc-vitals-"));
  const edge = spawn(EDGE, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, "--no-first-run", "--disable-extensions", "about:blank"], { stdio: "ignore" });
  try {
    let wsUrl;
    for (let i = 0; i < 60 && !wsUrl; i++) {
      try { wsUrl = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === "page")?.webSocketDebuggerUrl; } catch {}
      if (!wsUrl) await sleep(200);
    }
    const ws = new WebSocket(wsUrl);
    await new Promise((r) => ws.addEventListener("open", r, { once: true }));
    let seq = 0;
    const pending = new Map(), events = [];
    ws.addEventListener("message", (e) => {
      const m = JSON.parse(e.data);
      if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); }
      else events.push(m);
    });
    const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });
    const js = async (expression) => (await cdp("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result.value;

    await cdp("Page.enable"); await cdp("Network.enable"); await cdp("Runtime.enable");
    await cdp("Network.setCacheDisabled", { cacheDisabled: true });
    await cdp("Emulation.setDeviceMetricsOverride", { width: prof.width, height: prof.height, deviceScaleFactor: prof.dpr, mobile: prof.mobile });
    if (prof.cpu > 1) await cdp("Emulation.setCPUThrottlingRate", { rate: prof.cpu });
    if (prof.net) await cdp("Network.emulateNetworkConditions", { offline: false, ...prof.net });
    await cdp("Page.addScriptToEvaluateOnNewDocument", { source: OBSERVE });

    const t0 = Date.now();
    await cdp("Page.navigate", { url });
    // the survey is drawn when rooms read from the chain are in the SVG
    let surveyMs = null;
    while (Date.now() - t0 < 60000) {
      if (await js(`document.querySelectorAll('.sheet svg g.cell').length > 0`)) { surveyMs = await js(`performance.now()`); break; }
      await sleep(100);
    }
    await sleep(5000);
    const v = await js(`(() => {
      const v = window.__v, nav = performance.getEntriesByType("navigation")[0];
      const end = (nav?.loadEventEnd || 0) + 5000;
      const tbt = v.long.filter(([s]) => s >= v.fcp && s <= end).reduce((a, [, d]) => a + Math.max(0, d - 50), 0);
      return { fcp: v.fcp, lcp: v.lcp, lcpEl: v.lcpEl, cls: v.cls, shifts: v.shifts, tbt, load: nav?.loadEventEnd };
    })()`);
    // bytes on the wire, from the network log
    const types = new Map(), size = new Map();
    for (const m of events) {
      if (m.method === "Network.responseReceived") types.set(m.params.requestId, m.params.type);
      if (m.method === "Network.loadingFinished") size.set(m.params.requestId, m.params.encodedDataLength);
    }
    let js_ = 0, all = 0;
    for (const [id, n] of size) { all += n; if (types.get(id) === "Script") js_ += n; }
    // interactive elements with no accessible name
    const ax = await cdp("Accessibility.getFullAXTree");
    const roles = new Set(["button", "link", "textbox", "combobox", "checkbox", "radio", "menuitem", "tab", "slider", "searchbox", "spinbutton"]);
    const unnamed = ax.nodes.filter((n) => !n.ignored && roles.has(n.role?.value) && !(n.name?.value ?? "").trim()).map((n) => n.role.value);
    const lang = await js(`document.documentElement.lang`);
    ws.close();
    return { ...v, surveyMs, jsBytes: js_, allBytes: all, unnamed, lang };
  } finally {
    edge.kill();
    await sleep(500);
    try { rmSync(dir, { recursive: true, force: true }); } catch {}
  }
}

const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const report = [];
let port = 9440;
for (const url of urls) {
  for (const [name, prof] of Object.entries(PROFILES)) {
    const runs = [];
    for (let i = 0; i < RUNS; i++) runs.push(await once(url, prof, port++));
    const pick = (k) => median(runs.map((r) => r[k] ?? NaN));
    const row = {
      url, profile: name, runs: RUNS,
      fcpMs: Math.round(pick("fcp")), lcpMs: Math.round(pick("lcp")), cls: Number(pick("cls").toFixed(4)), tbtMs: Math.round(pick("tbt")),
      surveyMs: Math.round(pick("surveyMs")), jsBytes: pick("jsBytes"), allBytes: pick("allBytes"),
      unnamedInteractive: runs[0].unnamed, lang: runs[0].lang, lcpElement: runs[0].lcpEl, shifts: runs[0].shifts,
      each: runs.map((r) => ({ fcp: Math.round(r.fcp), lcp: Math.round(r.lcp), cls: Number(r.cls.toFixed(4)), tbt: Math.round(r.tbt), survey: Math.round(r.surveyMs ?? -1) })),
    };
    report.push(row);
    console.error(`${name.padEnd(7)} ${url}  FCP ${row.fcpMs} ms  LCP ${row.lcpMs} ms  CLS ${row.cls}  TBT ${row.tbtMs} ms  survey ${row.surveyMs} ms  JS ${row.jsBytes} B  all ${row.allBytes} B  unnamed ${row.unnamedInteractive.length}`);
  }
}
console.log(JSON.stringify({ measuredAt: new Date().toISOString(), browser: "Microsoft Edge (headless)", report }, null, 2));
