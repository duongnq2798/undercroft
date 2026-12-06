// Snapshots the app's first render (before any chain data arrives) into
// src/first-paint.html. The build puts it inside <div id="app">, so the intro is
// drawn straight from the HTML instead of waiting for the JavaScript to run.
// main.tsx clears it and renders the same markup in one task, so nothing paints
// in between. Needs a production build served by `vite preview` (default :4173)
// and Microsoft Edge; no extra packages.
//
//   npm run build && npx vite preview --port 4173 &   then   node scripts/prerender.mjs
//
// The file records a hash of the sources it came from; test/first-paint.test.ts
// fails when the sources change and the snapshot was not taken again.
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { sourceHash, FIRST_PAINT } from "./first-paint-hash.mjs";

const EDGE = process.env.EDGE ?? "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const APP = process.env.APP ?? "http://localhost:4173/";
const PORT = 9481;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const dir = mkdtempSync(join(tmpdir(), "uc-prerender-"));
const edge = spawn(EDGE, ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${dir}`, "--no-first-run", "--window-size=1350,940", "about:blank"], { stdio: "ignore" });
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
  const js = async (expression) => (await cdp("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result.value;

  // Hold every request that leaves the preview server, so the snapshot is the
  // state before the chain answers (paused requests are simply never resumed).
  const origin = new URL(APP).origin;
  await cdp("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
  ws.addEventListener("message", (e) => {
    const m = JSON.parse(e.data);
    if (m.method === "Fetch.requestPaused" && m.params.request.url.startsWith(origin)) cdp("Fetch.continueRequest", { requestId: m.params.requestId });
  });
  // main.tsx clears any snapshot before it renders, so what we read is Preact's own output.
  await cdp("Page.navigate", { url: APP });
  for (let i = 0; i < 100; i++) {
    if (await js(`!!document.querySelector("script[type=module]") && document.readyState === "complete" && !!document.getElementById("intro-title")`)) break;
    await sleep(100);
  }
  await sleep(500);
  const html = await js(`document.getElementById("app").innerHTML`);
  if (!html.includes('id="intro-title"')) throw new Error("the first render has no intro; is the preview a production build?");
  if (/\/assets\//.test(html)) throw new Error("the snapshot refers to built assets; their paths depend on BASE");
  writeFileSync(FIRST_PAINT, `<!-- first render of the app, from scripts/prerender.mjs; sources ${sourceHash()} -->\n${html}\n`);
  console.log(`wrote ${FIRST_PAINT} (${html.length} characters)`);
  ws.close();
} finally {
  edge.kill(); await sleep(400); try { rmSync(dir, { recursive: true, force: true }); } catch {}
}
