// Computes the metric-adjusted fallback faces in src/styles.css from the real
// font files, so the swap from fallback to web font moves nothing on the page.
// Measures in headless Microsoft Edge (canvas text metrics), no extra packages.
//
//   node web/scripts/fallback-metrics.mjs
//
// For each family: size-adjust = width of real copy in the web font / width in
// the local fallback; ascent/descent overrides = the web font's own ascent and
// descent. Then it builds the fallback face with those values and measures it
// again, printing the remaining width and height error.
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const EDGE = process.env.EDGE ?? "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 9471;
const FAMILIES = [
  { css: "Young Serif fallback", file: "young-serif-latin-400-normal.woff2", local: "Georgia", weight: 400 },
  { css: "Courier fallback", file: "courier-prime-latin-400-normal.woff2", local: "Courier New", weight: 400 },
  { css: "Atkinson fallback", file: "atkinson-hyperlegible-latin-400-normal.woff2", local: "Arial", weight: 400 },
  { css: "Courier fallback", file: "courier-prime-latin-700-normal.woff2", local: "Courier New Bold", weight: 700 },
  { css: "Atkinson fallback", file: "atkinson-hyperlegible-latin-700-normal.woff2", local: "Arial Bold", weight: 700 },
];
// Real copy from the page: what actually wraps on first paint.
const SAMPLE = [
  "What's under the tavern?",
  "A dungeon dug by strangers. Each of its 8 rooms is a smart contract someone deployed on gno.land, and it can greet you, hand you a key, or refuse you at the door. Every step you take is a transaction.",
  "Climb down with Adena. Look around first. A step costs a 0.03 GNOT testnet fee. Steps measured 14.3M–17.7M gas on onyx-1;",
  "Worn steps lead down from the tavern into a low brick vault. Through the floorboards above you hear mugs, a fiddle, somebody losing at dice.",
  "Riddle Well Echo Cellar Brass Foundry Clockwork Door Vault of Three Scribe's Alcove Mushroom Grotto",
].join(" ");

const dir = mkdtempSync(join(tmpdir(), "uc-fm-"));
const edge = spawn(EDGE, ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${dir}`, "--no-first-run", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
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
  const js = (expression) => new Promise((res, rej) => {
    const id = ++seq;
    pending.set(id, (m) => m.result?.exceptionDetails ? rej(new Error(m.result.exceptionDetails.exception?.description)) : res(m.result.result.value));
    ws.send(JSON.stringify({ id, method: "Runtime.evaluate", params: { expression, awaitPromise: true, returnByValue: true } }));
  });

  const out = [];
  for (const [i, f] of FAMILIES.entries()) {
    const b64 = readFileSync(join(ROOT, "src", "fonts", f.file)).toString("base64");
    // Every face is registered under its own name at the default weight, so
    // nothing is synthesised and earlier faces cannot be picked by mistake.
    const r = await js(`(async () => {
      const bytes = Uint8Array.from(atob(${JSON.stringify(b64)}), (c) => c.charCodeAt(0));
      const add = async (face) => { await face.load(); document.fonts.add(face); };
      await add(new FontFace("Real${i}", bytes));
      await add(new FontFace("Loc${i}", 'local("${f.local}")'));
      const ctx = new OffscreenCanvas(10, 10).getContext("2d");
      const S = ${JSON.stringify(SAMPLE)};
      const m = (fam) => { ctx.font = "100px " + fam; const t = ctx.measureText(S); return { w: t.width, a: t.fontBoundingBoxAscent, d: t.fontBoundingBoxDescent }; };
      const R = m('"Real${i}"'), L = m('"Loc${i}"');
      const size = R.w / L.w;
      // Edge scales the overrides by size-adjust too, so divide it out.
      const asc = R.a / 100 / size, desc = R.d / 100 / size;
      await add(new FontFace("Fb${i}", 'local("${f.local}")', { sizeAdjust: (size * 100).toFixed(2) + "%", ascentOverride: (asc * 100).toFixed(2) + "%", descentOverride: (desc * 100).toFixed(2) + "%", lineGapOverride: "0%" }));
      const F = m('"Fb${i}"');
      return { size, asc, desc, check: { width: F.w / R.w - 1, ascent: F.a - R.a, descent: F.d - R.d } };
    })()`);
    out.push({ ...f, ...r });
  }
  for (const o of out) {
    console.log(`@font-face { font-family: "${o.css}";${o.weight === 700 ? " font-weight: 700;" : ""} src: local("${o.local}"); size-adjust: ${(o.size * 100).toFixed(2)}%; ascent-override: ${(o.asc * 100).toFixed(2)}%; descent-override: ${(o.desc * 100).toFixed(2)}%; line-gap-override: 0%; }`);
    console.error(`  ${o.css}: width error ${(o.check.width * 100).toFixed(3)}%, ascent ${o.check.ascent.toFixed(2)} px, descent ${o.check.descent.toFixed(2)} px at 100 px`);
  }
  ws.close();
} finally {
  edge.kill(); await sleep(400); try { rmSync(dir, { recursive: true, force: true }); } catch {}
}
