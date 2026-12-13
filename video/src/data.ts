// Everything numeric on screen comes from here: a snapshot of gno.land mainnet
// (gnoland-1) and the measurement files (video/scripts/snapshot.mjs), never typed by hand.
import chain from "./data/chain.json";

export type Room = (typeof chain.map)[number];
export const D = chain;

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};

const goes = chain.tour.filter((t) => t.call.startsWith("Go "));
const walk5 = chain.tour.find((t) => t.call === "Walk -args ss3e")!;
const enter = chain.tour.find((t) => t.call === "Enter")!;
const world = chain.deploy.find((d) => d.tx.endsWith("/undercroft"))!;

export const M = {
  stepMin: Math.min(...goes.map((g) => g.gas)),
  stepMax: Math.max(...goes.map((g) => g.gas)),
  stepMedian: median(goes.map((g) => g.gas)),
  walk5: walk5.gas,
  enter: enter.gas,
  enterBytes: enter.storage,
  worldDeploy: world.gas,
  txs: chain.tour.length,
  allOk: chain.tour.every((t) => t.hash.length > 20),
  // fees on gno.land (mainnet and onyx-1 alike): 1 ugnot per 1000 gas wanted; storage 100 ugnot per byte
  stepFeeGnot: 30_000_000 / 1000 / 1e6,
  enterDepositGnot: (enter.storage * 100) / 1e6,
};

export const mgas = (g: number) => (g / 1e6).toFixed(1) + "M";
export const shot = (name: string) => chain.shots.find((s) => s.name === name)!;
/** "1,666,129" from a receipt line like "1,666,129 on gnoland-1, seen 7:35:25 PM" */
export const blockOf = (name: string) => shot(name).receipt?.[0].split(" on ")[0] ?? "";
// everyone who deployed a room, the Undercroft's own address included (the site counts the same way)
export const authors = new Set(chain.map.map((r) => r.owner)).size;
/** "g14vqq…xn6u2" */
export const short = (addr: string) => `${addr.slice(0, 6)}…${addr.slice(-5)}`;

// where people go after the video (GitHub Pages build of web/, and the repo)
export const LINKS = {
  app: "duongnq2798.github.io/undercroft",
  repo: "github.com/duongnq2798/undercroft",
};
