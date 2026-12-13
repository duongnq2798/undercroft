// Painted illustrations (docs/design/assets.md), encoded by scripts/art.mjs into public/art/.
// A room's painting is chosen by its package path, never by its name: anyone can dig a room
// called "Echo Cellar", but only the house's own package lives at the house's path.
import shipped from "./data/art.json" with { type: "json" };

export type Manifest = Record<string, { w: number; h: number; widths: number[] }>;
export type Art = { name: string; w: number; h: number; widths: number[] };
export type Slot = "hero-desktop" | "hero-phone" | "dig" | "treasures" | "ledger" | "cta-trapdoor" | "parchment";

const WARDEN = "g1qxrget3ve4rcvg89m4cl39r5h6waxr5xy624ee";
const HOUSE = `gno.land/r/${WARDEN}/undercroft`;

const ROOMS: Record<string, string> = {
  [HOUSE]: "room-trapdoor",
  [`${HOUSE}/rooms/foundry`]: "room-foundry",
  [`${HOUSE}/rooms/door`]: "room-door",
  [`${HOUSE}/rooms/echo`]: "room-echo",
  [`${HOUSE}/rooms/well`]: "room-well",
  [`${HOUSE}/rooms/scribe`]: "room-scribe",
  [`${HOUSE}/rooms/vault`]: "room-vault",
  "gno.land/r/g14vqqfw7m9u2ajd9utec37hyx9gsj87cchxn6u2/grotto": "room-grotto",
  "gno.land/r/g14vqqfw7m9u2ajd9utec37hyx9gsj87cchxn6u2/grotto2": "room-grotto", // mainnet: the same room, redeployed
  // Player rooms dug on onyx-1 (docs/measurements, tour.json).
  "gno.land/r/g1klc8f4g4ff0ceaxhh7agl0qpw5sx0t942wtwcg/saltmine": "room-saltmine",
  "gno.land/r/g1xxlfhlt0sqn4rmr23wh690qqus8hkfr673mhmh/nook": "room-nook",
};

function lookup(name: string | undefined, manifest: Manifest): Art | null {
  const entry = name ? manifest[name] : undefined;
  return entry ? { name: name!, ...entry } : null;
}

export function roomArt(path: string, manifest: Manifest = shipped): Art | null {
  return lookup(ROOMS[path], manifest);
}

export function sectionArt(slot: Slot, manifest: Manifest = shipped): Art | null {
  return lookup(slot, manifest);
}

export function artSrcset(a: Art, ext: "avif" | "webp"): string {
  return a.widths.map((w) => `art/${a.name}-${w}.${ext} ${w}w`).join(", ");
}

// The house's own treasures, drawn in survey ink; matched by item id (package path + ":" + key),
// so a stranger's "Lantern" keeps the glyph its author chose.
export type Icon = "lantern" | "key" | "token" | "glowcap";
const MASON = "gno.land/r/g14vqqfw7m9u2ajd9utec37hyx9gsj87cchxn6u2";
const ICONS: Record<string, Icon> = {
  [`${HOUSE}:lantern`]: "lantern",
  [`${HOUSE}/rooms/foundry:key`]: "key",
  [`${HOUSE}/rooms/well:token`]: "token",
  [`${MASON}/grotto:glowcap`]: "glowcap",
  [`${MASON}/grotto2:glowcap`]: "glowcap",
};

export function itemIcon(id: string): Icon | null {
  return ICONS[id] ?? null;
}
