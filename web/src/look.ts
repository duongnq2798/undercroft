// How things look, worked out from what they are: an explorer's hat colour
// from their address, a room's furniture from its verbs and items, its stone
// from its package path, and the isometric projection of the survey grid.
// Pure, so node --test can check it.
import type { Room, RoomDetail, Stack } from "./world.ts";

/** A small stable hash (FNV-1a), so the same address or path always looks the same. */
export function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

// gnome hats: dyes a gnome could buy, each dark enough for a white initial (4.5:1 or more)
export const HATS = ["#a0281d", "#7a3d8c", "#1f5f8b", "#2f6b3a", "#8a4f00", "#9b2f5e", "#3b4b8f", "#6b5a1e"];
export const hatColor = (seed: string) => HATS[hash(seed) % HATS.length];

// floor stone for a room: quiet greys and browns, never louder than the ink
const STONES = ["#cfd3c8", "#d6cfc2", "#c9cfcc", "#d3cbbf", "#cdd2c4", "#d8d1c6"];
export const stoneFor = (r: Pick<Room, "path" | "name">) => STONES[hash(r.path || r.name) % STONES.length];

export type Prop = "lever" | "well" | "horn" | "desk" | "mushrooms" | "map-table" | "crate" | "gear" | "ladder" | "tablet" | "rubble" | "barrel";

// what a verb looks like as furniture; the room's own words decide its props
const BY_VERB: [RegExp, Prop][] = [
  [/pull|lever|pump|bellows/, "lever"],
  [/answer|riddle|guess|drink/, "well"],
  [/shout|sing|call|echo|listen/, "horn"],
  [/write|read|sign|scribe/, "desk"],
  [/pick|eat|grow|harvest/, "mushrooms"],
  [/trace|map|survey|draw/, "map-table"],
  [/take|chip|mine|dig|open/, "crate"],
  [/wind|turn|crank|tick/, "gear"],
];

/** Up to two props for a room, from its kind and its verbs; a plain room gets a barrel. */
export function propsFor(d: Pick<RoomDetail, "kind" | "verbs">): Prop[] {
  if (d.kind === "sealed") return ["rubble"];
  if (d.kind === "house") return ["ladder"];
  if (d.kind === "chamber") return ["tablet"];
  const out: Prop[] = [];
  for (const v of d.verbs) {
    const hit = BY_VERB.find(([re]) => re.test(v.toLowerCase()));
    if (hit && !out.includes(hit[1])) out.push(hit[1]);
    if (out.length === 2) break;
  }
  return out.length ? out : ["barrel"];
}

/** Isometric projection of a survey cell: east runs down-right, south runs down-left. */
export const ISO_W = 120; // width of a cell's floor diamond
export const ISO_H = 60; // its height
export const iso = (x: number, y: number) => ({ X: (x - y) * (ISO_W / 2), Y: (x + y) * (ISO_H / 2) });

/** Items that appeared or grew in the pack between two reads of it. */
export function gained(before: Stack[] | null | undefined, after: Stack[] | null | undefined): Stack[] {
  if (!before || !after) return [];
  const had = new Map(before.map((s) => [s.id, s.n]));
  return after.filter((s) => s.n > (had.get(s.id) ?? 0)).map((s) => ({ ...s, n: s.n - (had.get(s.id) ?? 0) }));
}
