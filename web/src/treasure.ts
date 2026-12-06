// The treasure cabinet: every item the rooms below can make, read from the
// rooms themselves (RoomJSON), with how many exist and whether you carry one.
// Pure, so node --test can check it.
import type { Player, Room, RoomDetail } from "./world.ts";

export interface Treasure {
  id: string;
  name: string;
  glyph: string;
  about: string;
  room: Room; // where it is found
  made: number; // minted so far, all explorers together
  carried: number; // how many the reader holds (0 when not signed in)
}

/** Every item of every readable room, in survey order (room id), then by name. */
export function treasures(details: RoomDetail[], player: Player | null): Treasure[] {
  const held = new Map((player?.inventory ?? []).map((s) => [s.id, s.n]));
  const out: Treasure[] = [];
  for (const d of [...details].sort((a, b) => a.id - b.id)) {
    if (d.kind === "sealed") continue;
    for (const it of [...d.items].sort((a, b) => a.name.localeCompare(b.name))) {
      out.push({ id: it.id, name: it.name, glyph: it.glyph || "◆", about: it.about ?? "", room: d, made: it.minted ?? 0, carried: held.get(it.id) ?? 0 });
    }
  }
  return out;
}

/** Rooms worth asking for their items: the ones that run code. */
export const roomsWithCode = (rooms: Room[]) => rooms.filter((r) => r.kind === "living" || r.kind === "house");

export interface QuestStep {
  title: string;
  how: string;
  room?: Room;
  done: boolean;
}

/**
 * The long way down: the seed rooms' own puzzle. The Vault of Three's gate (in
 * its code) wants the Lantern, the Foundry's key and the Well's token. Steps are
 * checked against the reader's pack and the rooms they have stood in. Null when
 * the Vault is not on the map.
 */
export function quest(rooms: Room[], player: Player | null): QuestStep[] | null {
  const byName = (n: string) => rooms.find((r) => r.name === n);
  const vault = byName("Vault of Three");
  if (!vault) return null;
  const has = (suffix: string) => (player?.inventory ?? []).some((s) => s.id.endsWith(suffix) && s.n > 0);
  const seen = new Set((player?.seen ?? []).map(([id]) => id));
  return [
    { title: "Take a Lantern", how: "The Trapdoor hands one to every newcomer.", room: byName("The Trapdoor"), done: has(":lantern") },
    { title: "Cast the Brass Key", how: "Pull the Foundry's bellows lever on three different blocks.", room: byName("Brass Foundry"), done: has("/foundry:key") },
    { title: "Earn the Well Token", how: "Answer the Riddle Well. Only the answer's hash is in its code.", room: byName("Riddle Well"), done: has("/well:token") },
    { title: "Open the Vault of Three", how: "It lets in only those who carry all three, and carves their name.", room: vault, done: seen.has(vault.id) },
  ];
}

/** How far the reader has got, from their own record on chain. */
export function progress(player: Player | null, rooms: Room[], found: Treasure[]) {
  const seen = new Set((player?.seen ?? []).map(([id]) => id));
  return {
    explored: rooms.filter((r) => seen.has(r.id)).length,
    rooms: rooms.length,
    kinds: found.filter((t) => t.carried > 0).length,
    treasures: found.length,
  };
}
