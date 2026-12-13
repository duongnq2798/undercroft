// Turns recorded tour measurements (docs/measurements/*.tsv) into the numbers
// the page shows, so no gas or storage figure is ever typed by hand.
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const dir = new URL("../../docs/measurements/", import.meta.url);
const pick = ["mainnet-tour.tsv", "onyx-tour.tsv", "local-gnodev-tour.tsv"].find((f) => existsSync(new URL(f, dir)));
if (!pick) throw new Error("no measurements in docs/measurements/");
const lines = readFileSync(new URL(pick, dir), "utf8").trim().split("\n").slice(1);
const rows = lines.map((l) => {
  const [step, call, gas, storage, hash] = l.split("\t");
  return { step: +step, fn: call.split(" ")[0], gas: +gas, storage: +storage || 0, hash };
}).filter((r) => Number.isFinite(r.gas) && r.gas > 0);

const moves = rows.filter((r) => r.fn === "Go" || r.fn === "Do" || r.fn === "Return").map((r) => r.gas).sort((a, b) => a - b);
const enter = rows.find((r) => r.fn === "Enter");
const walk = rows.filter((r) => r.fn === "Walk").map((r) => r.gas);

/** "## Brass Foundry\n..." -> "Brass Foundry"; a refusal like "**Vault of Three** will not..." -> "Vault of Three". */
function sceneTitle(first) {
  const raw = first.replace(/^\("/, "");
  const h = /## ([^\\]+)/.exec(raw);
  if (h) return h[1].trim();
  const b = /\*\*([^*]+)\*\*/.exec(raw);
  return b ? b[1] : "";
}

// every recorded transaction of the tour, for the "what each action cost" chart
const tour = lines.map((l) => {
  const [step, call, gas, , hash, first] = l.split("\t");
  const [fn, ...rest] = call.split("-args");
  const refused = !!first && !first.includes("## ") && first.includes("**");
  return { step: +step, fn: fn.trim(), args: rest.map((a) => a.trim()).filter(Boolean), gas: +gas, hash, scene: sceneTitle(first ?? ""), refused };
}).filter((r) => Number.isFinite(r.gas) && r.gas > 0);

const network = pick.startsWith("mainnet") ? "gnoland-1" : pick.startsWith("onyx") ? "onyx-1" : "local gnodev";

// deploys: the world, its map package, the seed rooms (from the same chain as the tour),
// and rooms written in the browser (on onyx-1); each keeps the chain its receipt lives on
// the first mainnet Grotto was never enabled; its source runs at .../grotto2 (README, "Limits, honestly")
const NOT_ENABLED = new Set(["gno.land/r/g14vqqfw7m9u2ajd9utec37hyx9gsj87cchxn6u2/grotto"]);
const deploys = [];
const dep = new URL(network === "gnoland-1" ? "mainnet-deploy.tsv" : "onyx-deploy.tsv", dir);
if (existsSync(dep)) {
  for (const l of readFileSync(dep, "utf8").trim().split("\n").slice(1)) {
    const [tx, gas, , hash] = l.split("\t");
    const m = /^addpkg (\S+)/.exec(tx);
    if (m && !NOT_ENABLED.has(m[1])) deploys.push({ path: m[1], gas: +gas, hash, how: "gnokey", chain: network });
  }
}
const b = new URL("builder.json", dir);
if (existsSync(b)) {
  const o = JSON.parse(readFileSync(b, "utf8")).onyx;
  if (o) deploys.push({ path: o.path, gas: o.gasUsed, hash: o.tx, how: "room builder", chain: "onyx-1", name: o.room });
}
const a = new URL("adena-e2e.json", dir);
if (existsSync(a)) {
  const t = JSON.parse(readFileSync(a, "utf8")).transactions.find((x) => /Deploy/.test(x.step));
  if (t) deploys.push({ path: "gno.land/r/g1klc8f4g4ff0ceaxhh7agl0qpw5sx0t942wtwcg/saltmine", gas: t.gasUsed, hash: t.hash, how: "room builder, Adena", chain: "onyx-1", name: "Salt Mine" });
}

const out = {
  source: pick,
  network,
  txs: rows.length,
  move: { min: moves[0], median: moves[Math.floor(moves.length / 2)], max: moves[moves.length - 1], n: moves.length },
  walkMax: Math.max(...walk),
  enterGas: enter?.gas ?? 0,
  enterStorage: enter?.storage ?? 0,
};
writeFileSync(new URL("../src/data/measured.json", import.meta.url), JSON.stringify(out, null, 2) + "\n");
// the full rows go in their own file: only the numbers page (loaded on demand) reads them
writeFileSync(new URL("../src/data/tour.json", import.meta.url), JSON.stringify({ network: out.network, tour, deploys }, null, 2) + "\n");
console.log("measured:", out.network, out.txs, "txs, move median", out.move.median);
