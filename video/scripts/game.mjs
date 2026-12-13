// Films the game layer of the Undercroft for the demo video and the README:
// the descent, lantern mode, the explorer's gnome, the finds, the model view.
// Drives a headless Microsoft Edge over the DevTools protocol (Node built-ins only).
//
//   node video/scripts/game.mjs gallery   no wallet: home, survey, model, cabinet, a room, numbers, rules, dig, phone
//   node video/scripts/game.mjs play      real transactions on onyx-1 through web/scripts/dev-signer.mjs
//   node video/scripts/game.mjs as        dev build only: an existing explorer's state (?as=), nothing signed
//   node video/scripts/game.mjs film      real transactions on mainnet for the demo: a new explorer climbs down,
//                                         finds a Glowcap, walks to the Foundry, casts the key, is refused by the Vault
//
// SIGNER_PORT points the page's dev signer calls at another port (8765 by default).
// NO_DOCS=1 leaves docs/screenshots alone.
// DOCS_ONLY=1 refreshes docs/screenshots alone: the video's shots, screencasts and game.json are left as filmed.
// APP picks the page (a dev server for "as"; the production preview is fine for "gallery"), AS the explorer.
//
// Needs the web dev server in onyx mode on :5173 (launch config "web-onyx"); "play"
// also needs the dev signer running with a test key that is already an explorer.
// Writes video/public/shots/game/*.png (3840x2160), screencast folders with
// frames.json (frame times and the moments a block landed), docs/screenshots/*.png
// for the README, and video/src/data/game.json (what each shot shows, tx hashes).
import { spawn, execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, rmSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DOCS_ONLY = process.env.DOCS_ONLY === "1";
const NO_DOCS = process.env.NO_DOCS === "1";
const SIGNER_PORT = process.env.SIGNER_PORT;
const OUT = DOCS_ONLY ? join(tmpdir(), "undercroft-docshots") : join(ROOT, "public", "shots", "game");
const DOCS = join(ROOT, "..", "docs", "screenshots");
const FFMPEG = process.env.FFMPEG ?? join(ROOT, "node_modules", "@remotion", "compositor-win32-x64-msvc", "ffmpeg.exe");
const EDGE = process.env.EDGE ?? "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const APP = process.env.APP ?? "http://localhost:5173/";
const W = 1600, H = 900, DPR = 2.4; // 3840x2160: sharp when the video zooms in
const PORT = 9334;
const MODE = process.argv[2] ?? "gallery";

mkdirSync(OUT, { recursive: true });
mkdirSync(DOCS, { recursive: true });
const profile = join(tmpdir(), "undercroft-game-" + Date.now());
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
async function until(expr, what, ms = 120000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (await js(expr)) return;
    await sleep(250);
  }
  throw new Error("timed out waiting for " + what);
}

async function viewport(w, h, dpr, mobile = false) {
  await cdp("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: dpr, mobile });
}

const shots = [];
/** A screenshot for the video; `doc` also writes a README copy, `docW` pixels wide. */
async function shot(name, about, { doc, docW = 1600, settle = 1300 } = {}) {
  await sleep(settle);
  const r = await cdp("Page.captureScreenshot", { format: "png" });
  const file = join(OUT, name + ".png");
  writeFileSync(file, Buffer.from(r.data, "base64"));
  // README copies are JPEG: the paintings make a PNG of the page five to seven times larger
  if (doc && !NO_DOCS) execFileSync(FFMPEG, ["-v", "error", "-y", "-i", file, "-vf", `scale=${docW}:-2:flags=lanczos`, "-q:v", "3", join(DOCS, doc + ".jpg")]);
  const meta = await js(`(() => {
    const dd = [...document.querySelectorAll('.receipt dd')].map((d) => d.innerText);
    return { scene: document.querySelector('#scene-title')?.innerText ?? null, receipt: dd.length ? dd : null };
  })()`);
  shots.push({ name, about, doc: doc && !NO_DOCS ? `docs/screenshots/${doc}.jpg` : null, ...meta });
  console.log("shot", name, meta.scene ?? "", meta.receipt?.[0] ?? "");
}

// screencast: record frames while an action plays out; marks are named moments (ms from the first frame)
async function record(name, action, tailMs = 3000) {
  if (DOCS_ONLY) return action(() => {});
  const dir = join(OUT, name);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const frames = [];
  let t0 = null;
  const marks = {};
  const mark = (k) => (marks[k] = t0 === null ? 0 : Date.now() - t0);
  const on = (m) => {
    if (m.method !== "Page.screencastFrame") return;
    if (t0 === null) t0 = Date.now();
    writeFileSync(join(dir, `${String(frames.length).padStart(4, "0")}.jpg`), Buffer.from(m.params.data, "base64"));
    frames.push(Date.now() - t0);
    cdp("Page.screencastFrameAck", { sessionId: m.params.sessionId });
  };
  listeners.add(on);
  await cdp("Page.startScreencast", { format: "jpeg", quality: 86, maxWidth: W * DPR, maxHeight: H * DPR, everyNthFrame: 1 });
  await sleep(400);
  await action(mark);
  await sleep(tailMs);
  await cdp("Page.stopScreencast");
  listeners.delete(on);
  writeFileSync(join(dir, "frames.json"), JSON.stringify({ frames, marks }));
  console.log("recorded", name, frames.length, "frames", JSON.stringify(marks));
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
const scrollTo = (sel, pad = 24) => js(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) throw new Error('no ' + ${JSON.stringify(sel)}); window.scrollTo(0, el.getBoundingClientRect().top + scrollY - ${pad}); return true; })()`);
const top = () => js(`window.scrollTo(0, 0), true`);

// a signed action: wait for its receipt, then for the page to settle
async function act(fn, label, mark) {
  const before = await js(`document.querySelector('.receipt dd')?.innerText ?? ''`);
  mark?.("sent");
  await fn();
  // the receipt clears when the transaction is sent; it is back, with a new block, once it lands
  await until(`(() => { const t = document.querySelector('.receipt dd')?.innerText ?? ''; return (t !== '' && t !== ${JSON.stringify(before)}) || !!document.querySelector('.problem'); })()`, label);
  mark?.("landed");
  await until(idle, label + " (idle)");
  const problem = await js(`document.querySelector('.problem')?.innerText ?? ''`);
  if (problem) throw new Error(label + ": " + problem);
}
const go = (d, mark) => act(() => js(`document.querySelector('.compass .btn.${d}').click(), true`), "step " + d, mark);
const verb = (v, mark) => act(() => click(v), v, mark);
const closeFind = async () => { if (await js(`!!document.querySelector('.loot')`)) await click("Put it in the pack"); await sleep(300); };

async function digShots() {
  await js(`location.hash = '#dig'`);
  await until(`!!document.querySelector('.builder')`, "builder");
  await js(`(() => { const c = document.querySelector('.sheet svg g.cell.free'); c.dispatchEvent(new MouseEvent('click', { bubbles: true })); return true; })()`);
  await fill("b-name", "Lamplighter's Stair");
  await fill("b-blurb", "A spiral of worn steps, and a lamp that wants lighting.");
  await fill("b-first", "The stair turns and turns, {you}. At the top a cold lamp waits on a hook.");
  await fill("b-again", "Your lamp still burns at the top of the stair, {you}.");
  await fill("b-verb", "light");
  await fill("b-reply", "The wick takes the flame. The stair is brighter for the next one up.");
  await fill("b-item", "Tallow Stub");
  await fill("b-about", "The end of a candle from the Lamplighter's Stair.");
  await fill("b-already", "You have a stub already.");
  await until(`[...document.querySelectorAll('.checks li')].length >= 4 && !document.querySelector('.checks .wait')`, "checks");
  await scrollTo("#dig-title", 40);
  await shot("g09-dig", "Dig a room: pick a free cell, describe the room; the page writes the realm", { doc: "dig" });
  await scrollTo(".code-head", 24);
  await shot("g09b-dig-code", "The Gno it writes, and the digging rules checked before anyone signs", { doc: "dig-code" });
}

await cdp("Page.enable");
await cdp("Runtime.enable");
if (SIGNER_PORT) await cdp("Page.addScriptToEvaluateOnNewDocument", { source: `(() => {
  const f = window.fetch.bind(window);
  window.fetch = (u, o) => f(typeof u === "string" ? u.replace("http://127.0.0.1:8765", "http://127.0.0.1:${SIGNER_PORT}") : u, o);
})();` });
await viewport(W, H, DPR);
await cdp("Page.navigate", { url: APP });
await until(`!!document.querySelector('.sheet svg') && document.querySelectorAll('.sheet [role=button]').length > 5`, "survey");

try {
  if (MODE === "gallery") {
    await until(`!!document.querySelector('.slot:not(.skeleton)')`, "treasures");
    await shot("g01-home", "First screen: the tavern floor, the hatch, the rooms below glowing where explorers stand", { doc: "home" });
    await scrollTo(".sheet", 90);
    await shot("g02-survey", "The survey, drawn from the chain: rooms, doors, explorers' hats", { doc: "survey" });
    await click("Model");
    await until(`!!document.querySelector('.model-sheet svg')`, "model");
    await scrollTo(".model-sheet", 90);
    await shot("g03-model", "The model view: the same rooms raised in 2.5D, furniture from each room's own verbs", { doc: "model" });
    await record("rec-model", async () => {
      for (const n of ["Brass Foundry", "Riddle Well", "Mushroom Grotto", "Salt Mine", "Vault of Three"]) {
        await js(`(() => { const b = [...document.querySelectorAll('.model-sheet [aria-label]')].find((x) => x.getAttribute('aria-label').startsWith(${JSON.stringify(n)})); b?.dispatchEvent(new MouseEvent('mouseover', { bubbles: true })); b?.focus({ preventScroll: true }); return !!b; })()`);
        await sleep(1100);
      }
    }, 600);
    await click("Plan");
    await scrollTo("#cabinet-title", 40);
    await shot("g04-cabinet", "The treasure cabinet: every item rooms' code has minted, how many ever made, and the Vault quest", { doc: "cabinet" });
    await scrollTo("#lately-title", 40);
    await shot("g05-diary", "The diary and the explorers, read from recent transactions", { doc: "diary" });
    await top();
    await click("Look around first");
    await pickRoom("Mushroom Grotto");
    await until(`!!document.querySelector('#room-title')`, "room");
    await scrollTo("#room-title", 120);
    await shot("g06-room", "Looking around without a wallet: a room written by another explorer, and its code", { doc: "room" });
    await js(`location.hash = '#numbers'`);
    await until(`!!document.querySelector('#numbers-title')`, "numbers");
    await top();
    await shot("g07-numbers", "What the numbers say: every figure measured on onyx-1, with its transaction", { doc: "numbers" });
    await js(`(() => { const h = document.querySelectorAll('.leaf h3')[1]; window.scrollTo(0, h.getBoundingClientRect().top + scrollY - 40); return true; })()`);
    await shot("g07b-numbers", "What a move costs, measured on onyx-1, each bar with its transaction", { doc: "numbers-charts" });
    await js(`location.hash = '#rules'`);
    await until(`!!document.querySelector('#rules-title')`, "rules");
    await top();
    await shot("g08-rules", "What a room can and cannot do", { doc: "rules" });
  }
  if (MODE === "numbers") {
    await js(`location.hash = '#numbers'`);
    await until(`!!document.querySelector('#numbers-title') && !document.querySelector('.chart.skeleton')`, "numbers");
    await js(`(() => { const h = document.querySelectorAll('.leaf h3')[1]; window.scrollTo(0, h.getBoundingClientRect().top + scrollY - 40); return true; })()`);
    await shot("g07b-numbers", "What a move costs, measured on onyx-1, each bar with its transaction", { doc: "numbers-charts" });
  }
  if (MODE === "gallery" || MODE === "phone") {
    // a phone
    await js(`location.hash = ''`);
    await viewport(390, 844, 3, true);
    await cdp("Page.reload");
    await until(`!!document.querySelector('.sheet svg')`, "phone survey");
    await top();
    await shot("g10-phone", "On a phone", { doc: "phone-home", docW: 780 });
    await scrollTo(".sheet", 70);
    await shot("g10b-phone-survey", "On a phone: the survey", { doc: "phone-survey", docW: 780 });
  }

  if (MODE === "play") {
    await click("Climb down with Adena"); // already an explorer: resumes without a transaction
    await until(`!!document.querySelector('#scene-title')`, "resume");
    await until(idle, "resume idle");
    await top();
    await shot("p01-lantern", "Climbed down: lantern mode, the survey fogged except where you have been", { doc: "play-lantern" });
    if (await js(`document.querySelector('#scene-title').innerText !== 'The Trapdoor'`)) {
      await act(() => js(`document.querySelector('.compass .btn.home').click(), true`), "Return");
    }
    await scrollTo("#scene-title", 160);
    await shot("p02-trapdoor", "At the Trapdoor, the gnome in the room it stands in", { doc: "play-trapdoor" });
    await record("rec-step-s", (m) => go("s", m));
    await shot("p03-grotto", "One step south, one transaction: the Mushroom Grotto, written by Mason", { doc: "play-grotto" });
    await record("rec-pick", (m) => verb("pick", m), 4500);
    await shot("p04-find-glowcap", "A find: the Grotto's own code minted a Glowcap", { doc: "find" });
    await closeFind();
    await record("rec-step-w", (m) => go("w", m));
    await record("rec-trace", (m) => verb("trace", m), 4500);
    await shot("p05-find-rubbing", "The Cartographer's Nook, by Tobias: a Survey Rubbing");
    await closeFind();
    await pickRoom("Salt Mine");
    await until(`!!document.querySelector('.route')`, "route");
    await scrollTo("#scene-title", 160);
    await shot("p06-route", "Plotting a walk to the Salt Mine: one transaction for the whole route", { doc: "play-route" });
    await record("rec-walk", (m) => act(() => js(`document.querySelector('.route .btn.primary').click(), true`), "walk", m));
    await record("rec-take", (m) => verb("take", m), 4500);
    await shot("p07-find-jar", "The Salt Mine, dug with the room builder: a Glow Jar");
    await closeFind();
    await scrollTo("#cabinet-title", 40);
    await shot("p08-cabinet", "The cabinet with the explorer's own finds stamped", { doc: "play-cabinet" });
    await top();
    await click("Model");
    await until(`!!document.querySelector('.model-sheet svg')`, "model");
    await scrollTo(".model-sheet", 90);
    await shot("p09-model", "The model view in lantern mode", { doc: "play-model" });
    await click("Plan");
    await digShots();
  }
  if (MODE === "film") {
    // a new explorer on mainnet: every action below is a real transaction, signed by the dev signer
    await until(`!!document.querySelector('.slot:not(.skeleton)')`, "treasures");
    await record("rec-enter", (m) => act(() => click("Climb down with Adena"), "Enter", m), 3500);
    await until(`!!document.querySelector('#scene-title')`, "landed");
    await top();
    await shot("p10-lantern", "Climbed down: lantern mode, the survey dark except where this explorer has been", { settle: 2500 });
    await scrollTo("#scene-title", 160);
    await shot("p02-trapdoor", "At the Trapdoor, the gnome in the room it stands in");
    await record("rec-step-s", (m) => go("s", m));
    await shot("p03-grotto", "One step south, one transaction: the Mushroom Grotto, written by a second address");
    await record("rec-pick", (m) => verb("pick", m), 4500);
    await shot("p04-find-glowcap", "A find: the Grotto's own code minted a Glowcap", { settle: 2500 });
    await closeFind();
    await pickRoom("Brass Foundry");
    await until(`!!document.querySelector('.route')`, "route");
    await scrollTo("#scene-title", 160);
    await shot("p06-route", "A walk plotted to the Brass Foundry: one transaction for the whole route");
    await record("rec-walk", (m) => act(() => js(`document.querySelector('.route .btn.primary').click(), true`), "walk", m));
    await shot("p05-foundry", "The Brass Foundry: a lever that wants three pulls");
    for (const n of [1, 2, 3]) await record("rec-pull" + n, (m) => verb("pull", m), n === 3 ? 4500 : 2500);
    await shot("p12-key", "Three pulls on three blocks: the Foundry casts a Brass Key", { settle: 2500 });
    await closeFind();
    await record("rec-door", (m) => go("e", m));
    await shot("p13-door", "The Clockwork Door imports the Foundry's code and lets the key holder through");
    await record("rec-vault", (m) => go("e", m), 3500);
    await shot("p14-refused", "The Vault of Three says no: a lantern, the key, and a token from the well");
    await scrollTo("#cabinet-title", 40);
    await shot("p08-cabinet", "The cabinet with the explorer's own finds stamped");
    await top();
    await click("Model");
    await until(`!!document.querySelector('.model-sheet svg')`, "model");
    await scrollTo(".model-sheet", 90);
    await shot("p09-model", "The model view in lantern mode");
    await click("Plan");
    await digShots();
  }
  if (MODE === "as") {
    // development build only: ?as=<address> shows that explorer's real state from the chain, signs nothing
    const who = process.env.AS ?? "g1z99m0pm964rh05wsfvnuurentl05zugektkhvf";
    await cdp("Page.navigate", { url: APP + "?as=" + who });
    await until(`!!document.querySelector('#scene-title') && !!document.querySelector('.slot:not(.skeleton)')`, "explorer");
    await top();
    await shot("p10-lantern", "Lantern mode: the survey is fogged except where this explorer has been", { doc: "play-lantern", settle: 2500 });
    await scrollTo(".compass", 140);
    await shot("p11-scene", "Below the room's text: the compass, the room's own verbs, and the pack", { doc: "play-scene" });
    if (process.env.ROUTE_TO) {
      await pickRoom(process.env.ROUTE_TO);
      await until(`!!document.querySelector('.route')`, "route");
      await scrollTo("#scene-title", 160);
      await shot("p06-route", "A walk plotted on the survey: one transaction for the whole route", { doc: "play-route" });
      await js(`(() => { const b = [...document.querySelectorAll('.route button')].find((x) => /clear|cancel/i.test(x.innerText)); b?.click(); return true; })()`);
    }
    await scrollTo("#cabinet-title", 40);
    await shot("p08-cabinet", "The cabinet with the explorer's own finds stamped", { doc: "play-cabinet" });
    await top();
    await click("Model");
    await until(`!!document.querySelector('.model-sheet svg')`, "model");
    await scrollTo(".model-sheet", 90);
    await shot("p09-model", "The model view in lantern mode", { doc: "play-model" });
    await click("Plan");
    await digShots();
    // the find card for the last thing in this explorer's pack, as the chain describes it
    await cdp("Page.navigate", { url: APP + "?as=" + who + "&find=1" });
    await until(`!!document.querySelector('.loot')`, "find card");
    await shot("p04-find", "A find: the room's own code minted it", { doc: "find", settle: 3000 });
  }
} finally {
  const file = join(ROOT, "src", "data", "game.json");
  if (DOCS_ONLY) { ws.close(); edge.kill(); process.exit(0); }
  let old = [];
  try { old = JSON.parse(readFileSync(file, "utf8")).shots.filter((o) => !shots.some((n) => n.name === o.name)); } catch {}
  const all = [...old, ...shots].sort((a, b) => a.name.localeCompare(b.name));
  writeFileSync(file, JSON.stringify({ capturedAt: new Date().toISOString(), app: APP, shots: all }, null, 2) + "\n");
  ws.close();
  edge.kill();
}
