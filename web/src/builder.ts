// The room builder: turns a short form into a living room (a Gno realm), and
// checks it against the world's digging rules before anyone signs anything.
// Pure functions only; the page and the tests share them.
import type { Room } from "./world.ts";
import { WARDEN, REALM } from "./chain/config.ts";

export interface RoomDraft {
  pkg: string; // package name, also the last element of the path
  x: number;
  y: number;
  name: string; // up to 40 characters
  blurb: string; // one line on the survey, up to 140
  first: string; // what a visitor reads the first time; "{you}" becomes their name
  again: string; // what they read when they come back
  verb?: { word: string; reply: string };
  item?: { slug: string; name: string; glyph: string; about: string; already: string };
}

export const LIMITS = { name: 40, blurb: 140, text: 600, verb: 24, slug: 24, itemName: 32 } as const;

const GO_KEYWORDS = new Set("break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var".split(" "));

/** A package name from a room name: "The Salt Mine" -> "saltmine". */
export function slugify(name: string): string {
  const words = name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9 ]+/g, "").split(/\s+/).filter((w) => w && !/^(the|a|an|of)$/.test(w));
  let s = words.join("").replace(/^[0-9]+/, "").slice(0, 24);
  if (s.length < 2 || GO_KEYWORDS.has(s)) s = "room" + s;
  return s.slice(0, 24);
}

export function validPkg(pkg: string): boolean {
  return /^[a-z][a-z0-9]{1,23}$/.test(pkg) && !GO_KEYWORDS.has(pkg);
}

export function validVerb(word: string): boolean {
  return /^[a-z0-9][a-z0-9 -]{0,23}$/.test(word) && word.trim() === word;
}

export function validSlug(slug: string): boolean {
  return /^[a-z0-9-]{1,24}$/.test(slug);
}

export const pkgPath = (addr: string, pkg: string) => `gno.land/r/${addr}/${pkg}`;

/** A Go string literal. JSON's escapes (\" \\ \n \t \uXXXX) are all valid Go. */
export const goString = (s: string) => JSON.stringify(s);

/** A Go expression for author text, with "{you}" read from the Visit. */
export function textExpr(text: string): string {
  const parts = text.split("{you}");
  return parts.map((p, i) => (i ? "v.Handle() + " : "") + goString(p)).join(" + ").replace(/ \+ ""$/, "").replace(/^"" \+ /, "");
}

/** The whole realm source for a draft. */
export function roomSource(d: RoomDraft): string {
  const L: string[] = [];
  L.push(`// Package ${d.pkg} is ${goString(d.name)}, a living room in the Undercroft,`);
  L.push(`// written with the room builder. Package paths are permanent: to change`);
  L.push(`// the room, edit this file and deploy it under a new name.`);
  L.push(`package ${d.pkg}`, "");
  L.push(`import "${REALM}"`, "");
  L.push(`type room struct{}`, "");
  L.push(`// Look runs every time someone walks in. It returns markdown.`);
  L.push(`func (room) Look(v *undercroft.Visit) string {`);
  L.push(`\tif v.First() {`);
  L.push(`\t\treturn ${textExpr(d.first)}`);
  L.push(`\t}`);
  L.push(`\treturn ${textExpr(d.again)}`);
  L.push(`}`);
  if (d.verb) {
    const w = goString(d.verb.word);
    L.push("", `// Act answers a verb typed in this room.`);
    L.push(`func (room) Act(v *undercroft.Visit, verb, arg string) string {`);
    L.push(`\tif verb != ${w} {`);
    L.push(`\t\treturn ${goString(`Nothing happens. Try **${d.verb.word}**.`)}`);
    L.push(`\t}`);
    if (d.item) {
      L.push(`\tif v.Has(v.Item(${goString(d.item.slug)})) {`);
      L.push(`\t\treturn ${textExpr(d.item.already)}`);
      L.push(`\t}`);
      L.push(`\tv.Give(${goString(d.item.slug)}, 1)`);
    }
    L.push(`\treturn ${textExpr(d.verb.reply)}`);
    L.push(`}`, "");
    L.push(`// Verbs are offered as buttons in the web client.`);
    L.push(`func (room) Verbs() []string { return []string{${w}} }`);
  }
  L.push("", `// ID is this room's number in the Undercroft.`, `var ID int`, "");
  L.push(`func init(cur realm) {`);
  L.push(`\tID = undercroft.Dig(cross(cur), ${d.x}, ${d.y}, ${goString(d.name)}, ${goString(d.blurb)}, room{})`);
  if (d.verb && d.item) {
    const it = d.item;
    L.push(`\tundercroft.DefineItem(cross(cur), ${goString(it.slug)}, ${goString(it.name)}, ${goString(it.glyph)}, ${goString(it.about)})`);
  }
  L.push(`}`, "");
  return L.join("\n");
}

export function gnomod(path: string): string {
  return `module = ${goString(path)}\ngno = "0.9"\n`;
}

/** What the source itself says: its package name and the cell its init digs. */
export function readSource(src: string): { pkg?: string; x?: number; y?: number } {
  const pkg = /^package\s+([A-Za-z_][A-Za-z0-9_]*)\s*$/m.exec(src)?.[1];
  const dig = /undercroft\.Dig\(\s*cross\(cur\)\s*,\s*(-?\d+)\s*,\s*(-?\d+)\s*,/.exec(src);
  return { pkg, x: dig ? Number(dig[1]) : undefined, y: dig ? Number(dig[2]) : undefined };
}

/** What a visitor reads, for the preview ({you} filled in). */
export function previewText(text: string, handle: string): string {
  return text.split("{you}").join(handle);
}

export interface Check {
  ok: boolean | null; // null: still checking
  text: string;
}

export interface PreflightInput {
  addr: string | null;
  rooms: Room[];
  height: number | null; // current block height
  maxRooms: number;
  cooldown: number;
  radius: number;
  src: string;
  pkg: string; // the package name the path will end in
  name: string;
  pathTaken: boolean | null; // null: not known yet
}

/**
 * The world's digging rules (gno/r/undercroft/world.gno, assertDiggable and
 * Dig), checked against the map we already have. The chain checks them
 * again; this only saves a failed transaction.
 */
export function preflight(i: PreflightInput): Check[] {
  const out: Check[] = [];
  const s = readSource(i.src);
  out.push(i.addr ? { ok: true, text: "Signed in with Adena." } : { ok: false, text: "Climb down with Adena first: the room is deployed from your address." });

  if (!validPkg(i.pkg)) out.push({ ok: false, text: "The package name needs 2 to 24 lowercase letters or digits, starting with a letter." });
  else if (s.pkg !== i.pkg) out.push({ ok: false, text: `The code must start with "package ${i.pkg}".` });
  else if (i.addr) {
    const path = pkgPath(i.addr, i.pkg);
    out.push(i.pathTaken === null ? { ok: null, text: `Checking that ${path} is free…` }
      : i.pathTaken ? { ok: false, text: `${path} already exists. Package paths are permanent: pick another name.` }
      : { ok: true, text: `${path} is free.` });
  }

  const name = i.name.trim();
  if (!name || name.length > LIMITS.name) out.push({ ok: false, text: `A room needs a name of 1 to ${LIMITS.name} characters.` });

  if (s.x === undefined || s.y === undefined) {
    out.push({ ok: false, text: "The code must call undercroft.Dig(cross(cur), x, y, …) in its init." });
  } else {
    const at = `(${s.x}, ${s.y})`;
    const taken = new Set(i.rooms.map((r) => r.x + "," + r.y));
    const touches = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => taken.has(s.x! + dx + "," + (s.y! + dy)));
    if (Math.abs(s.x) > i.radius || Math.abs(s.y) > i.radius) out.push({ ok: false, text: `${at} is outside the survey (radius ${i.radius}).` });
    else if (taken.has(s.x + "," + s.y)) out.push({ ok: false, text: `${at} is already dug.` });
    else if (!touches) out.push({ ok: false, text: `${at} must touch an existing room.` });
    else out.push({ ok: true, text: `${at} is free and touches a room.` });
  }

  if (i.addr && i.addr !== WARDEN) {
    const mine = i.rooms.filter((r) => r.owner === i.addr);
    if (mine.length >= i.maxRooms) out.push({ ok: false, text: `You have dug ${mine.length} rooms; each address may dig ${i.maxRooms}.` });
    else out.push({ ok: true, text: `You have dug ${mine.length} of ${i.maxRooms} rooms.` });
    const last = Math.max(0, ...mine.map((r) => r.height));
    if (last && i.height !== null && last + i.cooldown > i.height) {
      out.push({ ok: false, text: `Your last dig was in block ${last}; the dust settles in ${last + i.cooldown - i.height} more blocks.` });
    }
  }
  return out;
}

/** A starting draft for a cell, so the form is never empty. */
export function starter(x: number, y: number): RoomDraft {
  return {
    pkg: "lamplit",
    x,
    y,
    name: "Lamplit Cellar",
    blurb: "Shelves of jars glow faintly. Someone lives here.",
    first: "Shelves of jars line the walls, each holding a slow green light. A note on the door says: _Welcome, {you}. Take one, leave the rest._",
    again: "The jars hum when you come back, {you}. They seem to recognise you.",
    verb: { word: "take", reply: "You lift a jar from the shelf. It is warm, and it stays lit." },
    item: { slug: "jar", name: "Glow Jar", glyph: "🏺", about: "A jar of slow green light from the Lamplit Cellar.", already: "You already carry a jar. The rest stay on the shelf." },
  };
}
