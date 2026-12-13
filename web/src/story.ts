// Plain helpers behind the diary, the explorer pins and the numbers page.
// Kept free of JSX and JSON imports so node --test can load them directly.
import { dirName, expand, type Dir } from "./route.ts";
import { REALM } from "./chain/config.ts";
import type { Room } from "./world.ts";

export interface Clock { height: number; time: number; msPerBlock: number }

/** "about 3 hours ago", from a block height and the chain's measured pace. */
export function agoText(height: number, clock: Clock | null, now = Date.now()): string {
  if (!clock || !(clock.msPerBlock > 0)) return "";
  const ms = now - clock.time + (clock.height - height) * clock.msPerBlock;
  const min = Math.round(ms / 60_000);
  if (min < 2) return "just now";
  if (min < 60) return `about ${min} minutes ago`;
  const h = Math.round(min / 60);
  if (h < 36) return `about ${h} ${h === 1 ? "hour" : "hours"} ago`;
  return `about ${Math.round(h / 24)} days ago`;
}

/** Who else stands where: room id -> handles, without the reader themself. */
export function othersByRoom(people: { address: string; handle: string; at: number }[], me?: string | null): Map<number, string[]> {
  const m = new Map<number, string[]>();
  for (const p of people) {
    if (p.address === me) continue;
    m.set(p.at, [...(m.get(p.at) ?? []), p.handle]);
  }
  return m;
}

/** What a recorded call did, in everyday words. */
export function actionWords(t: { fn: string; args: string[]; scene: string; refused?: boolean }): string {
  const room = t.scene || "the next room";
  switch (t.fn) {
    case "Enter": return "Climb down the trapdoor for the first time";
    case "Go": {
      const d = dirName(t.args[0] as Dir) ?? t.args[0];
      return t.refused ? `Try to step ${d}: ${room} refused` : `Step ${d} into ${room}`;
    }
    case "Walk": {
      const k = expand(t.args[0] ?? "").length;
      return `Walk ${k} ${k === 1 ? "room" : "rooms"} in one go` + (t.scene ? `, to ${t.scene}` : "");
    }
    case "Do": return `“${t.args[0]}”${t.args[1] ? `: “${t.args[1]}”` : ""} in ${room}`;
    case "Return": return "Go back up to the Trapdoor";
    case "SetHandle": return "Choose a name to be known by";
    default: return t.fn;
  }
}

/** A deployed package, named the way a reader knows it. */
export function deployName(d: { path: string; name?: string }, rooms: Room[] | null): string {
  if (d.path === REALM) return "The world itself (rules, map, players)";
  if (d.path.endsWith("/atlas")) return "The map maths it uses";
  const r = rooms?.find((x) => x.path === d.path);
  if (r) return r.name;
  if (d.name) return d.name;
  const last = d.path.split("/").pop() ?? d.path;
  return last.charAt(0).toUpperCase() + last.slice(1);
}
