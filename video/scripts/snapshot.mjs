// Snapshots what the video shows from the live chain and the measurement
// files, so every number on screen comes from somewhere you can check:
//   node video/scripts/snapshot.mjs
// Reads gno.land mainnet (gnoland-1) through the web client's own read code
// (web/src/world.ts) and pairs it with the mainnet measurement files.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { execSync } from "node:child_process";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { fetchMap, fetchWorld } from "../../web/src/world.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const REPO = join(ROOT, "..");
const tsv = (f) => {
  const [head, ...rows] = readFileSync(join(REPO, f), "utf8").trim().split("\n").map((l) => l.split("\t"));
  return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ""])));
};

const [map, world] = await Promise.all([fetchMap(), fetchWorld()]);
const tour = tsv("docs/measurements/mainnet-tour.tsv").map((r) => ({
  step: Number(r.step), call: r.call.trim(), gas: Number(r.gas_used), storage: Number(r.storage_bytes), hash: r.tx_hash,
}));
const deploy = tsv("docs/measurements/mainnet-deploy.tsv").map((r) => ({ tx: r.tx, gas: Number(r.gas_used), hash: r.tx_hash }));
const shots = JSON.parse(readFileSync(join(ROOT, "src/data/shots.json"), "utf8"));

// the production build (run `npm --prefix web run build` first) and the test suites
const assets = join(REPO, "web/dist/assets");
// the entry bundle every visitor loads, and the chunks loaded on demand (the room builder)
const files = readdirSync(assets).filter((f) => f.endsWith(".js"));
const gz = (list) => list.reduce((n, f) => n + gzipSync(readFileSync(join(assets, f)), { level: 9 }).length, 0);
const entry = files.filter((f) => f.startsWith("index-")), lazy = files.filter((f) => !f.startsWith("index-"));
const web = { jsRaw: entry.reduce((n, f) => n + readFileSync(join(assets, f)).length, 0), jsGzip: gz(entry), jsLazyGzip: gz(lazy) };
const passes = (cmd, cwd, re) => (execSync(cmd, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).match(re) ?? []).length;
const tests = {
  gno: passes("gno test -v ./... 2>&1", join(REPO, "gno"), /^--- PASS/gm),
  web: passes("npm test", join(REPO, "web"), /^✔ /gm),
};

// real source excerpts for the code cards
const excerpt = (file, start, until) => {
  const lines = readFileSync(join(REPO, file), "utf8").split("\n");
  const i = lines.findIndex((l) => l.startsWith(start));
  let j = i;
  if (typeof until === "number") j = i + until - 1;
  else while (j < lines.length && !lines[j].startsWith(until)) j++;
  return { file, line: i + 1, code: lines.slice(i, j + 1).join("\n").replace(/\t/g, "  ") };
};
const code = {
  door: excerpt("gno/r/rooms/door/door.gno", "func (door) Admit", "}"),
  check: excerpt("gno/r/undercroft/visit.gno", "func (v *Visit) check", "}"),
  give: excerpt("gno/r/undercroft/visit.gno", "func (v *Visit) Give", 10),
  grotto: excerpt("gno/r/rooms/grotto/grotto.gno", "func init", "}"),
};

const out = { web, tests, code, takenAt: new Date().toISOString(), chain: "gnoland-1", map, world, tour, deploy, shots: shots.shots, shotsAt: shots.capturedAt };
writeFileSync(join(ROOT, "src/data/chain.json"), JSON.stringify(out, null, 2));
console.log("web", web, "tests", tests);
console.log("rooms", map.length, "explorers", world.players, "height", world.height, "tour txs", tour.length);
