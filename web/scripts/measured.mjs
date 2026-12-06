// Turns recorded tour measurements (docs/measurements/*.tsv) into the numbers
// the page shows, so no gas or storage figure is ever typed by hand.
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const dir = new URL("../../docs/measurements/", import.meta.url);
const pick = ["onyx-tour.tsv", "local-gnodev-tour.tsv"].find((f) => existsSync(new URL(f, dir)));
if (!pick) throw new Error("no measurements in docs/measurements/");
const rows = readFileSync(new URL(pick, dir), "utf8").trim().split("\n").slice(1).map((l) => {
  const [step, call, gas, storage, hash] = l.split("\t");
  return { step: +step, fn: call.split(" ")[0], gas: +gas, storage: +storage || 0, hash };
}).filter((r) => Number.isFinite(r.gas) && r.gas > 0);

const moves = rows.filter((r) => r.fn === "Go" || r.fn === "Do" || r.fn === "Return").map((r) => r.gas).sort((a, b) => a - b);
const enter = rows.find((r) => r.fn === "Enter");
const walk = rows.filter((r) => r.fn === "Walk").map((r) => r.gas);
const out = {
  source: pick,
  network: pick.startsWith("onyx") ? "onyx-1" : "local gnodev",
  txs: rows.length,
  move: { min: moves[0], median: moves[Math.floor(moves.length / 2)], max: moves[moves.length - 1], n: moves.length },
  walkMax: Math.max(...walk),
  enterGas: enter?.gas ?? 0,
  enterStorage: enter?.storage ?? 0,
};
writeFileSync(new URL("../src/data/measured.json", import.meta.url), JSON.stringify(out, null, 2) + "\n");
console.log("measured:", out.network, out.txs, "txs, move median", out.move.median);
