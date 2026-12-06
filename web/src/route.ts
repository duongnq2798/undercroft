// Route plotting on the survey grid. Mirrors the realm's rules: you can step
// into any dug, unsealed neighbour (a room's Gate may still refuse you, which
// only the chain can tell).

export type Dir = "n" | "e" | "s" | "w";
export const DIRS: Dir[] = ["n", "e", "s", "w"];
export const DELTA: Record<Dir, [number, number]> = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
export const MAX_WALK = 12; // undercroft.MaxWalk

export interface Cell {
  id: number;
  x: number;
  y: number;
  kind: string; // house | living | chamber | sealed
}

export const key = (x: number, y: number) => x + ":" + y;

export function index<T extends Cell>(cells: T[]): Map<string, T> {
  return new Map(cells.map((c) => [key(c.x, c.y), c]));
}

export function passable<T extends Cell>(c: T | undefined): c is T {
  return !!c && c.kind !== "sealed";
}

/** Shortest path of directions from `from` to `to`, or null if unreachable. */
export function plot<T extends Cell>(grid: Map<string, T>, from: T, to: T): Dir[] | null {
  if (from.id === to.id) return [];
  const prev = new Map<number, [number, Dir]>();
  const queue: T[] = [from];
  const seen = new Set([from.id]);
  while (queue.length) {
    const c = queue.shift()!;
    for (const d of DIRS) {
      const [dx, dy] = DELTA[d];
      const n = grid.get(key(c.x + dx, c.y + dy));
      if (!passable(n) || seen.has(n.id)) continue;
      seen.add(n.id);
      prev.set(n.id, [c.id, d]);
      if (n.id === to.id) {
        const path: Dir[] = [];
        for (let at = to.id; at !== from.id; ) {
          const [p, dir] = prev.get(at)!;
          path.unshift(dir);
          at = p;
        }
        return path;
      }
      queue.push(n);
    }
  }
  return null;
}

/** The cells a route passes through, starting after `from`. Stops at rock. */
export function trace<T extends Cell>(grid: Map<string, T>, from: T, route: Dir[]): T[] {
  const out: T[] = [];
  let c = from;
  for (const d of route) {
    const [dx, dy] = DELTA[d];
    const n = grid.get(key(c.x + dx, c.y + dy));
    if (!passable(n)) break;
    out.push(n);
    c = n;
  }
  return out;
}

/** "eeenn" -> "3e2n": the compact form Walk accepts. */
/**
 * A route in the world's walking notation (gno/p/atlas ParsePath). There a
 * count repeats the whole run of letters after it ("2ns" is n s n s), so a
 * counted step is closed with "-" when a letter follows: e e e s w -> "3e-sw".
 */
export function compress(route: Dir[]): string {
  let out = "";
  for (let i = 0; i < route.length; ) {
    let j = i;
    while (j < route.length && route[j] === route[i]) j++;
    if (j - i > 1) out += String(j - i) + route[i] + (j < route.length ? "-" : "");
    else out += route[i];
    i = j;
  }
  return out.replace(/-(?=\d)/g, "");
}

/** ParsePath from gno/p/atlas, for checking compress against the world's reading. */
export function expand(s: string): Dir[] {
  const out: Dir[] = [];
  let count = 0;
  for (const m of s.matchAll(/(\d+)|([nesw]+)|[ ,-]/g)) {
    if (m[1]) count = count * 10 + Number(m[1]);
    else if (m[2]) {
      for (let r = 0; r < (count || 1); r++) out.push(...(m[2].split("") as Dir[]));
      count = 0;
    }
  }
  return out;
}

export function dirName(d: Dir): string {
  return { n: "north", e: "east", s: "south", w: "west" }[d];
}

const KEYS: Record<string, Dir> = {
  ArrowUp: "n", ArrowRight: "e", ArrowDown: "s", ArrowLeft: "w",
  w: "n", d: "e", s: "s", a: "w", W: "n", D: "e", S: "s", A: "w",
};

export function dirFromKey(k: string): Dir | undefined {
  return KEYS[k];
}
