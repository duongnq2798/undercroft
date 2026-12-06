// axe-core in headless Microsoft Edge, over the DevTools protocol, for every
// state of the page a visitor can reach, at phone and desktop widths.
//
//   node tools/audit/axe.mjs [url]     (default: the live site)
//
// Rules: WCAG 2.0/2.1/2.2 A and AA, plus axe's best practices. The "play" state
// needs a wallet; it is checked only where the page offers one (the dev server
// with web/scripts/dev-signer.mjs). Writes docs/measurements/axe.json.
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const AXE = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const AXE_VERSION = require("axe-core/package.json").version;
const REPO = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const EDGE = process.env.EDGE ?? "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const URL_ = process.argv[2] ?? "https://duongnq2798.github.io/undercroft/";
const OUT = process.env.OUT ?? join(REPO, "docs", "measurements", "axe.json");
const PORT = 9491;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const VIEWS = { phone: { width: 390, height: 844, dpr: 3, mobile: true }, desktop: { width: 1440, height: 900, dpr: 1, mobile: false } };

// state name -> how to get there from a fresh load (a JS expression), and how to know it is ready
const STATES = [
  { name: "intro", go: "true", ready: `!!document.querySelector('.sheet svg g.cell')` },
  { name: "look around (no wallet)", go: `[...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Look around first')?.click(), true`, ready: `!document.getElementById('intro-title')` },
  { name: "room picked on the survey", go: `[...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Look around first')?.click(), document.querySelectorAll('.sheet svg g.cell')[1]?.dispatchEvent(new MouseEvent('click', { bubbles: true })), true`, ready: `!!document.querySelector('.sheet svg g.cell[aria-pressed=true]')` },
  { name: "what rooms can do", go: `location.hash = '#rules', true`, ready: `!!document.getElementById('rules-title')` },
  // the numbers page with its charts drawn and every "Show as a table" opened
  { name: "what the numbers say, tables open", go: `location.hash = '#numbers', setTimeout(() => document.querySelectorAll('details.as-table').forEach((d) => (d.open = true)), 1500), true`, ready: `!!document.querySelector('.chart .dot') && !!document.querySelector('details.as-table[open]')` },
  { name: "diary, explorers and treasures drawn", go: "true", ready: `!!document.querySelector('.happenings li .when') && !!document.querySelector('.ledger li') && !!document.querySelector('.slot:not(.skeleton)')` },
  { name: "model view", go: `[...document.querySelectorAll('.views button')].find((b) => b.textContent.trim() === 'Model')?.click(), true`, ready: `!!document.querySelector('svg.model .mcell')` },
  { name: "dig a room", go: `location.hash = '#dig', true`, ready: `!!document.querySelector('select')` },
  // the room builder with a cell picked on the survey: the planned room is drawn, the code and checks are filled
  { name: "room builder, cell picked", go: `location.hash = '#dig', setTimeout(() => document.querySelector('.sheet svg g.cell.free')?.dispatchEvent(new MouseEvent('click', { bubbles: true })), 300), true`, ready: `!!document.querySelector('.sheet .planned') && !!document.querySelector('.checks li')` },
  { name: "room builder, editing the code", go: `location.hash = '#dig', setTimeout(() => { document.querySelector('.sheet svg g.cell.free')?.dispatchEvent(new MouseEvent('click', { bubbles: true })); setTimeout(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Edit the code')?.click(), 300); }, 300), true`, ready: `!!document.querySelector('textarea.code:not([readonly])')` },
  { name: "play (signed in)", needsWallet: true, go: `[...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Climb down with Adena')?.click(), true`, ready: `!!document.getElementById('scene-title')` },
];

const dir = mkdtempSync(join(tmpdir(), "uc-axe-"));
const edge = spawn(EDGE, ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${dir}`, "--no-first-run", "about:blank"], { stdio: "ignore" });
const results = [];
try {
  let wsUrl;
  for (let i = 0; i < 60 && !wsUrl; i++) {
    try { wsUrl = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((t) => t.type === "page")?.webSocketDebuggerUrl; } catch {}
    if (!wsUrl) await sleep(200);
  }
  const ws = new WebSocket(wsUrl);
  await new Promise((r) => ws.addEventListener("open", r, { once: true }));
  let seq = 0; const pending = new Map();
  ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); const p = pending.get(m.id); if (p) { pending.delete(m.id); p(m); } });
  const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pending.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); ws.send(JSON.stringify({ id, method, params })); });
  const js = async (expression) => {
    const r = await cdp("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  const until = async (expr, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await js(expr)) return true; await sleep(150); } return false; };
  await cdp("Page.enable");

  for (const [view, v] of Object.entries(VIEWS)) {
    await cdp("Emulation.setDeviceMetricsOverride", { width: v.width, height: v.height, deviceScaleFactor: v.dpr, mobile: v.mobile });
    for (const s of STATES) {
      // a fresh visitor every time: the page remembers a wallet that climbed down
      await cdp("Storage.clearDataForOrigin", { origin: new URL(URL_).origin, storageTypes: "all" });
      await cdp("Page.navigate", { url: URL_ });
      await until(`document.readyState === 'complete' && !!document.querySelector('.sheet svg g.cell')`);
      if (s.needsWallet && !(await js(`!!window.adena`))) { results.push({ view, state: s.name, skipped: "no wallet on this page" }); continue; }
      await js(s.go);
      if (!(await until(s.ready))) { results.push({ view, state: s.name, skipped: "state did not appear" }); continue; }
      await sleep(1600); // let the survey's ink settle
      await js(AXE);
      const r = await js(`axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] }, resultTypes: ["violations", "incomplete"] })
        .then((r) => ({ passes: r.passes.length, violations: r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.map((n) => n.target.join(" ") + " :: " + n.failureSummary.split("\\n").slice(1, 2).join("")) })), incomplete: r.incomplete.map((v) => ({ id: v.id, nodes: v.nodes.length })) }))`);
      results.push({ view, state: s.name, ...r });
      console.error(`${view.padEnd(7)} ${s.name.padEnd(28)} ${r.violations.length ? "VIOLATIONS " + r.violations.map((x) => `${x.id}(${x.nodes.length})`).join(", ") : "no violations"} (${r.passes} rules passed, ${r.incomplete.length} need a human look)`);
    }
  }
  ws.close();
} finally {
  edge.kill(); await sleep(400); try { rmSync(dir, { recursive: true, force: true }); } catch {}
}
writeFileSync(OUT, JSON.stringify({ axe: AXE_VERSION, url: URL_, browser: "Microsoft Edge (headless)", measuredAt: new Date().toISOString(), results }, null, 2));
const bad = results.filter((r) => r.violations?.length);
console.log(bad.length ? `${bad.length} state(s) with violations` : `no violations in ${results.filter((r) => !r.skipped).length} checked states`);
for (const b of bad) for (const v of b.violations) console.log(`  ${b.view} / ${b.state}: ${v.id} [${v.impact}] ${v.help}\n    ${v.nodes.slice(0, 4).join("\n    ")}`);
process.exitCode = bad.length ? 1 : 0;
