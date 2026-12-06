// Plays the Undercroft for real on onyx-1 and screenshots each moment for the
// demo video. Drives a headless Microsoft Edge over the DevTools protocol
// (Node built-ins only, no extra packages). Needs:
//   - the web dev server in onyx mode on :5173  (launch config "web-onyx")
//   - web/scripts/dev-signer.mjs pointed at onyx-1 with a funded key
//
//   node video/scripts/capture.mjs
//
// Writes video/public/shots/*.png, a few screencast frame folders, and
// video/src/data/shots.json (what each shot shows, block heights, tx hashes).
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync, rmSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public", "shots");
const EDGE = process.env.EDGE ?? "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const URL_ = process.env.APP ?? "http://localhost:5173/";
const W = 1600, H = 900, DPR = 2.4; // 3840x2160 pixels: sharp when the video zooms in
const PORT = 9333;

mkdirSync(OUT, { recursive: true });
const profile = join(tmpdir(), "undercroft-capture-" + Date.now());
const edge = spawn(EDGE, [`--headless=new`, `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, `--window-size=${W},${H}`,
  "--hide-scrollbars", "--no-first-run", "--disable-extensions", "about:blank"], { stdio: "ignore" });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function target() {
  for (let i = 0; i < 50; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const p = list.find((t) => t.type === "page");
      if (p) return p.webSocketDebuggerUrl;
    } catch {}
    await sleep(200);
  }
  throw new Error("edge did not start");
}

const ws = new WebSocket(await target());
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let seq = 0;
const pending = new Map();
const listeners = new Set();
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) {
    const { res, rej } = pending.get(m.id);
    pending.delete(m.id);
    m.error ? rej(new Error(m.error.message)) : res(m.result);
  } else for (const l of listeners) l(m);
});
const cdp = (method, params = {}) => new Promise((res, rej) => {
  const id = ++seq;
  pending.set(id, { res, rej });
  ws.send(JSON.stringify({ id, method, params }));
});
async function js(expr) {
  const r = await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
  return r.result.value;
}
async function until(expr, what, ms = 90000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (await js(expr)) return;
    await sleep(250);
  }
  throw new Error("timed out waiting for " + what);
}

const shots = [];
async function shot(name, about, { full = false } = {}) {
  await sleep(1300); // let the survey ink-wipe finish
  const r = await cdp("Page.captureScreenshot", { format: "png", captureBeyondViewport: full });
  writeFileSync(join(OUT, name + ".png"), Buffer.from(r.data, "base64"));
  const meta = await js(`(() => {
    const dd = [...document.querySelectorAll('.receipt dd')].map((d) => d.innerText);
    return { scene: document.querySelector('#scene-title')?.innerText ?? null, receipt: dd.length ? dd : null,
      height: document.documentElement.scrollHeight };
  })()`);
  shots.push({ name, about, ...meta });
  console.log("shot", name, meta.scene ?? "", meta.receipt?.[0] ?? "");
}

// screencast: record frames (with timestamps) while an action plays out
async function record(name, action, tailMs = 2500) {
  const dir = join(OUT, name);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const frames = [];
  const on = (m) => {
    if (m.method !== "Page.screencastFrame") return;
    const i = frames.length;
    writeFileSync(join(dir, `${String(i).padStart(4, "0")}.jpg`), Buffer.from(m.params.data, "base64"));
    frames.push(m.params.metadata.timestamp);
    cdp("Page.screencastFrameAck", { sessionId: m.params.sessionId });
  };
  listeners.add(on);
  await cdp("Page.startScreencast", { format: "jpeg", quality: 88, maxWidth: W * DPR, maxHeight: H * DPR, everyNthFrame: 1 });
  await action();
  await sleep(tailMs);
  await cdp("Page.stopScreencast");
  listeners.delete(on);
  const t0 = frames[0] ?? 0;
  writeFileSync(join(dir, "frames.json"), JSON.stringify(frames.map((t) => Math.round((t - t0) * 1000))));
  console.log("recorded", name, frames.length, "frames");
}

const idle = `!document.querySelector('.status.busy') && !document.querySelector('button[disabled].primary')`;
const click = (text, scope = "button") => js(`(() => {
  const b = [...document.querySelectorAll(${JSON.stringify(scope)})].find((x) => x.innerText.trim() === ${JSON.stringify(text)} && !x.disabled);
  if (!b) throw new Error('no button ' + ${JSON.stringify(text)});
  b.click(); return true;
})()`);
const pickRoom = (name) => js(`(() => {
  const g = [...document.querySelectorAll('.sheet [role=button]')].find((x) => x.getAttribute('aria-label').startsWith(${JSON.stringify(name)}));
  if (!g) throw new Error('no room ' + ${JSON.stringify(name)});
  g.dispatchEvent(new MouseEvent('click', { bubbles: true })); return true;
})()`);
const fill = (id, value) => js(`(() => {
  const el = document.getElementById(${JSON.stringify(id)});
  el.value = ${JSON.stringify(value)}; el.dispatchEvent(new Event('input', { bubbles: true })); return true;
})()`);
// a signed action: wait until the receipt for it is in and the page is idle
async function act(fn, label) {
  const before = await js(`document.querySelector('.receipt dd')?.innerText ?? ''`);
  await fn();
  await until(`(document.querySelector('.receipt dd')?.innerText ?? '') !== ${JSON.stringify(before)} || !!document.querySelector('.problem')`, label);
  await until(idle, label + " (idle)");
  const problem = await js(`document.querySelector('.problem')?.innerText ?? ''`);
  if (problem) throw new Error(label + ": " + problem);
}
const go = (d) => act(() => js(`document.querySelector('.compass .btn.${d}').click()`), "step " + d);
const doVerb = (verb, words) => act(async () => { await until(`!!document.getElementById('verb')`, "verb form"); await fill("verb", verb); await fill("arg", words); await sleep(100); await click("Do it"); }, verb);

await cdp("Page.enable");
await cdp("Runtime.enable");
await cdp("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: DPR, mobile: false });
await cdp("Page.navigate", { url: URL_ });
await until(`!!document.querySelector('.sheet svg') && document.querySelectorAll('.sheet [role=button]').length > 3`, "survey");

// FROM=<step> resumes a run that stopped part way (the explorer is already in the dungeon)
const FROM = process.env.FROM;
let on = !FROM;
async function step(name, fn) {
  if (!on && name === FROM) {
    on = true;
    await click("Climb down with Adena"); // already a player: resumes without a transaction
    await until(`!!document.querySelector('#scene-title')`, "resume");
    await until(idle, "resume idle");
  }
  if (on) await fn();
}

try {
  await step("intro", async () => {
    await shot("01-intro", "First screen: the question, the live survey of onyx-1, the measured cost of a step");
    await click("Look around first");
    await pickRoom("Brass Foundry");
    await until(`!!document.querySelector('#room-title')`, "room preview");
    await shot("02-ghost-foundry", "Looking around without a wallet: the Foundry as a passer-by reads it, who wrote it, what it makes");
    await act(() => click("Climb down"), "Enter");
    await shot("03-trapdoor", "Climbed down: Enter recorded on onyx-1, the Trapdoor hands a newcomer a lantern");
  });
  await step("foundry", async () => {
    await record("rec-step-east", () => go("e"));
    await shot("04-foundry", "One step east is one transaction; the survey drafts the new room");
    await act(() => click("pull"), "pull 1");
    await act(() => click("pull"), "pull 2");
    await act(() => click("pull"), "pull 3");
    await shot("05-key", "Third pull on a third block: the Foundry's own code gives a Brass Key");
  });
  await step("door", async () => {
    await go("e");
    await shot("06-door", "The Clockwork Door read the Foundry's key and let the explorer through");
    await go("e");
    await shot("07-vault-refused", "The Vault of Three refuses: its door wants a lantern, a key and a well token");
    await act(() => js(`document.querySelector('.compass .btn.home').click()`), "Return");
    await go("n");
  });
  await step("echo", async () => {
    await doVerb("shout", "is anyone down here?");
    await shot("08-echo", "Echo Cellar keeps the last shout for the next visitor");
    await go("n");
    await doVerb("answer", "hole");
    await shot("09-well", "Riddle Well: the answer is checked against a hash, a well token is given");
  });
  await step("walk", async () => {
    await pickRoom("Vault of Three");
    await until(`!!document.querySelector('.route')`, "route");
    await shot("10-route", "Plotting: click the Vault and the route is drawn; one transaction will pace all of it");
    await record("rec-walk", () => act(() => js(`document.querySelector('.route .btn.primary').click()`), "walk"), 3000);
    await shot("11-vault", "Walked 5 rooms in one transaction; the Vault opens and carves the explorer's name");
    await shot("11-vault-full", "The Vault, full page", { full: true });
  });
  await step("pages", async () => {
    // DIG_ONLY=1 FROM=pages re-films just the Dig page (the other shots keep the original explorer's state)
    const digOnly = !!process.env.DIG_ONLY;
    if (!digOnly) {
      await js(`location.hash = '#rules'`);
      await until(`!!document.querySelector('#rules-title')`, "rules");
      await shot("12-rules", "What a room can and cannot do: the Visit capability, enforced in visit.gno");
    }
    await js(`location.hash = '#dig'`);
    await until(`!!document.querySelector('#dig-title')`, "dig");
    // the room builder: pick a free cell on the survey, describe the room, the page writes the realm
    await until(`!!document.querySelector('.builder')`, "builder");
    await js(`document.querySelector('.sheet svg g.cell.free[aria-label^="Free cell (1, 1)"]').dispatchEvent(new MouseEvent('click', { bubbles: true })), true`);
    await fill("b-name", "Salt Mine");
    await fill("b-blurb", "White walls that taste of the sea, and a pick left in a crack.");
    await fill("b-first", "The walls glitter white, {you}, and they taste of the sea. Someone left a pick wedged in a crack, as if they meant you to use it.");
    await fill("b-again", "The crack you chipped at is a little wider, {you}. The salt does not grow back.");
    await fill("b-verb", "chip");
    await fill("b-reply", "You swing the pick. A crystal the size of a thumb drops into your palm.");
    await fill("b-item", "Salt Crystal");
    await js(`(() => { const s = document.getElementById('b-glyph'); s.value = '💎'; s.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
    await fill("b-about", "A thumb of rock salt, chipped from the Salt Mine.");
    await fill("b-already", "Your pocket is already heavy with salt.");
    await until(`[...document.querySelectorAll('.checks li')].length >= 4 && !document.querySelector('.checks .wait')`, "checks");
    await shot("13-dig", "The room builder: a free cell picked on the survey is pencilled in; a short form becomes a realm");
    await js(`window.scrollTo(0, document.querySelector('.code-head').getBoundingClientRect().top + scrollY - 24), true`);
    await shot("13b-builder", "The realm it becomes, and the world's digging rules checked before anyone signs");
    if (digOnly) return;
    await js(`location.hash = ''`);
    await sleep(500);
    await js(`window.scrollTo(0, document.querySelector('#pack-title').getBoundingClientRect().top + scrollY - 80)`);
    await shot("14-pack", "Pack and lantern log: everything here was handed out by rooms' own code");
  });
} finally {
  const file = join(ROOT, "src", "data", "shots.json");
  let old = [];
  try { old = JSON.parse(readFileSync(file, "utf8")).shots.filter((o) => !shots.some((n) => n.name === o.name)); } catch {}
  const all = [...old, ...shots].sort((a, b) => a.name.localeCompare(b.name));
  writeFileSync(file, JSON.stringify({ capturedAt: new Date().toISOString(), app: URL_, shots: all }, null, 2));
  ws.close();
  edge.kill();
}
