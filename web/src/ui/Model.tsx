// The model: the same survey raised into an isometric diorama. Each room is a
// block of rock with its floor dug out, back walls standing, doors where the
// passages are, and furniture worked out from the room's own verbs and items
// (look.ts). Explorers stand where they are; in lantern mode the rooms you have
// not seen stay dark. Loaded only when someone opens it, or when they play.
import { useState } from "preact/hooks";
import type { Room, RoomDetail } from "../world.ts";
import { DELTA, key, type Dir } from "../route.ts";
import { ISO_H, ISO_W, hatColor, iso, propsFor, stoneFor, type Prop } from "../look.ts";
import { frontier } from "./Survey.tsx";

const K = 0.74; // floor size inside the cell
const A = (ISO_W / 2) * K, B = (ISO_H / 2) * K;
const DEPTH = 16, WALL = 24, LOW = 6;

type Pt = [number, number];
const P = (p: Pt[]) => p.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const up = ([x, y]: Pt, h: number): Pt => [x, y - h];

/** Furniture, drawn around the floor's centre (0, 0). */
function PropArt({ p, dx = 0 }: { p: Prop; dx?: number }) {
  const s = { stroke: "var(--ink)", "stroke-width": 1.3, "stroke-linejoin": "round" as const, "stroke-linecap": "round" as const };
  const g = (children: preact.ComponentChildren) => <g transform={`translate(${dx} 0)`} {...s}>{children}</g>;
  switch (p) {
    case "lever": return g(<><path d="M-9 2 L0 -2 L9 2 L0 6 Z" fill="#7a5a36" /><path d="M-9 2 V6 L0 10 L9 6 V2" fill="#5b4220" /><path d="M0 2 L7 -16" stroke-width="2.4" /><circle cx="7.5" cy="-17" r="3" fill="var(--seal)" /><circle cx="-4" cy="-6" r="5" fill="var(--lantern-glow)" opacity="0.6" stroke="none" /></>);
    case "well": return g(<><ellipse cx="0" cy="2" rx="11" ry="5.5" fill="#8f978c" /><ellipse cx="0" cy="1" rx="7.5" ry="3.6" fill="#1c201b" /><path d="M-10 2 V-14 M10 2 V-14 M-12 -14 H12" stroke-width="1.6" /><path d="M0 -14 V-4" stroke-width="0.9" /></>);
    case "horn": return g(<><path d="M-10 4 C-6 -6 4 -10 10 -14 L12 -8 C6 -6 0 0 -4 6 Z" fill="#c9a36a" /><ellipse cx="11" cy="-11" rx="2.6" ry="3.6" fill="#1c201b" /></>);
    case "desk": return g(<><path d="M-12 -2 L0 -8 L12 -2 L0 4 Z" fill="#9b6833" /><path d="M-12 -2 V5 M12 -2 V5 M0 4 V11" /><path d="M-4 -4 L2 -7 L6 -5 L0 -2 Z" fill="var(--sheet)" stroke-width="0.9" /><path d="M7 -6 L10 -14" stroke-width="1" /></>);
    case "mushrooms": return g(<><path d="M-7 4 V-2 M3 6 V-4 M9 2 V-1" stroke-width="2.2" stroke="#e9e1cf" /><path d="M-12 -2 C-12 -9 -2 -9 -2 -2 Z" fill="var(--seal)" /><path d="M-3 -4 C-3 -13 9 -13 9 -4 Z" fill="#c2452f" /><path d="M5 -1 C5 -6 13 -6 13 -1 Z" fill="var(--seal)" /><circle cx="2" cy="-8" r="5" fill="var(--lantern-glow)" opacity="0.35" stroke="none" /></>);
    case "map-table": return g(<><path d="M-13 -2 L0 -9 L13 -2 L0 5 Z" fill="#9b6833" /><path d="M-13 -2 V5 M13 -2 V5 M0 5 V11" /><path d="M-7 -3 L0 -7 L7 -3 L0 1 Z" fill="var(--sheet)" stroke-width="0.9" /><path d="M-3 -3 L3 -4" stroke="var(--lantern)" stroke-width="0.9" /></>);
    case "crate": return g(<><path d="M-9 -4 L0 -9 L9 -4 L0 1 Z" fill="#b98d55" /><path d="M-9 -4 V5 L0 10 V1 Z" fill="#9b6833" /><path d="M9 -4 V5 L0 10 V1 Z" fill="#7a5a36" /><path d="M-9 -4 L0 1 M0 -9 L9 -4" stroke-width="0.8" /></>);
    case "gear": return g(<><circle cx="0" cy="-6" r="10" fill="#8f978c" /><circle cx="0" cy="-6" r="3.5" fill="#1c201b" />{[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <rect key={a} x="-2" y="-19" width="4" height="5" fill="#8f978c" transform={`rotate(${a} 0 -6)`} />)}</>);
    case "ladder": return g(<><path d="M-6 6 V-34 M6 6 V-34" stroke="#b98d55" stroke-width="2.4" /><path d="M-6 -2 H6 M-6 -12 H6 M-6 -22 H6 M-6 -32 H6" stroke="#b98d55" stroke-width="1.8" /><circle cx="0" cy="-30" r="12" fill="var(--lantern-glow)" opacity="0.35" stroke="none" /></>);
    case "tablet": return g(<><path d="M-7 6 V-10 C-7 -18 7 -18 7 -10 V6 Z" fill="#a9b0a5" /><path d="M-4 -8 H4 M-4 -4 H4 M-4 0 H2" stroke-width="0.8" /></>);
    case "rubble": return g(<><path d="M-12 4 L-6 -3 L0 2 L-3 7 Z M2 5 L7 -4 L13 3 L8 8 Z M-5 -5 L1 -10 L5 -4 L-1 -1 Z" fill="#8f978c" /><path d="M-10 -10 L10 8 M10 -10 L-10 8" stroke="var(--seal)" stroke-width="2.4" /></>);
    default: return g(<><ellipse cx="0" cy="4" rx="8" ry="4" fill="#7a5a36" /><path d="M-8 4 V-8 M8 4 V-8" /><path d="M-8 -8 C-8 -12 8 -12 8 -8 C8 -4 -8 -4 -8 -8 Z" fill="#9b6833" /><path d="M-8 4 C-8 8 8 8 8 4" fill="#9b6833" /><path d="M-8.4 -2 C-4 1 4 1 8.4 -2" stroke-width="0.9" fill="none" /></>);
  }
}

/** A tiny gnome standing on a floor, for the model's scale. */
function Mini({ hat, x = 0, lit = false }: { hat: string; x?: number; lit?: boolean }) {
  return (
    <g transform={`translate(${x} 0)`} stroke="var(--ink)" stroke-width="1" stroke-linejoin="round">
      {lit && <circle cx="5" cy="-9" r="11" fill="var(--lantern-glow)" opacity="0.45" stroke="none" />}
      <path d="M-4 1 L-2.5 -8 C-1 -10 1 -10 2.5 -8 L4 1 Z" fill="var(--moss)" />
      <circle cx="0" cy="-11" r="2.8" fill="var(--cheek)" />
      <path d="M-2.8 -10.5 C-3 -6 3 -6 2.8 -10.5 Z" fill="var(--sheet)" />
      <path d="M-3.2 -12.5 C-2.5 -17 0 -20 3.5 -21 C2 -18 3.2 -15 3.2 -12.5 Z" fill={hat} />
      {lit && <path d="M4 -7 H7 L6.5 -3 H4.5 Z" fill="var(--lantern-glow)" />}
    </g>
  );
}

interface TileProps {
  r: Room;
  d?: RoomDetail;
  doors: Set<Dir>;
  dim: boolean;
  people: string[];
  me: string | null; // the reader's handle when they stand here
}

/** One room as a diorama block, centred on (0, 0). */
export function Tile({ r, d, doors, dim, people, me }: TileProps) {
  const N: Pt = [0, -B], E: Pt = [A, 0], S: Pt = [0, B], W: Pt = [-A, 0];
  const dn = (p: Pt): Pt => [p[0], p[1] + DEPTH];
  const stone = r.kind === "sealed" ? "#b9a9a4" : stoneFor(r);
  const door = (a: Pt, b: Pt) => {
    const p = lerp(a, b, 0.36), q = lerp(a, b, 0.64);
    return <polygon points={P([p, q, up(q, WALL * 0.72), up(p, WALL * 0.72)])} fill="#1c201b" />;
  };
  const props = propsFor({ kind: r.kind, verbs: d?.verbs ?? [] });
  const items = d?.items ?? [];
  return (
    <g class={"tile" + (dim ? " dim" : "")}>
      {/* the rock under the floor */}
      <polygon points={P([W, S, dn(S), dn(W)])} fill="#3c4239" />
      <polygon points={P([S, E, dn(E), dn(S)])} fill="#2c312b" />
      {/* the floor, and the back walls standing on it */}
      <polygon points={P([N, E, S, W])} fill={stone} stroke="var(--ink)" stroke-width="1.2" />
      <polygon points={P([W, N, up(N, WALL), up(W, WALL)])} fill="#e3e6dd" stroke="var(--ink)" stroke-width="1.2" />
      <polygon points={P([N, E, up(E, WALL), up(N, WALL)])} fill="#c9cfc4" stroke="var(--ink)" stroke-width="1.2" />
      {doors.has("w") && door(W, N)}
      {doors.has("n") && door(N, E)}
      {r.kind === "house" && (
        // the hatch in the ceiling: daylight from the tavern falls on the floor
        <ellipse cx="0" cy="0" rx={A * 0.42} ry={B * 0.42} fill="var(--lantern-glow)" opacity="0.35" />
      )}
      {props.map((p, i) => <PropArt key={p} p={p} dx={props.length > 1 ? (i === 0 ? -14 : 14) : -6} />)}
      {items.slice(0, 1).map((it) => (
        <g key={it.id} transform="translate(16 -2)">
          <path d="M-5 2 L0 -1 L5 2 L0 5 Z M-5 2 V7 L0 10 V5 Z M5 2 V7 L0 10 V5 Z" fill="#a9b0a5" stroke="var(--ink)" stroke-width="0.9" />
          <text x="0" y="-4" text-anchor="middle" font-size="12">{it.glyph}</text>
        </g>
      ))}
      {people.slice(0, 3).map((h, i) => <Mini key={h} hat={hatColor(h)} x={-10 + i * 9} />)}
      {me && <Mini hat={hatColor(me)} x={people.length ? 18 : 2} lit />}
      {/* the front walls, low, so you can see in */}
      <polygon points={P([E, S, up(S, LOW), up(E, LOW)])} fill="#aeb5aa" stroke="var(--ink)" stroke-width="1" opacity={doors.has("e") ? 0.35 : 1} />
      <polygon points={P([S, W, up(W, LOW), up(S, LOW)])} fill="#c4cabf" stroke="var(--ink)" stroke-width="1" opacity={doors.has("s") ? 0.35 : 1} />
    </g>
  );
}

function doorsOf(r: Room, at: Map<string, Room>): Set<Dir> {
  const out = new Set<Dir>();
  if (r.kind === "sealed") return out;
  for (const d of ["n", "e", "s", "w"] as Dir[]) {
    const [dx, dy] = DELTA[d];
    const n = at.get(key(r.x + dx, r.y + dy));
    if (n && n.kind !== "sealed") out.add(d);
  }
  return out;
}

export function Model({ rooms, details, visited, here, selected, others, dark, me, onPick }: {
  rooms: Room[];
  details: RoomDetail[] | null;
  visited: Set<number>;
  here: number | null;
  selected: number | null;
  others: Map<number, string[]>;
  dark: boolean;
  me: string | null;
  onPick(r: Room): void;
}) {
  const [hot, setHot] = useState<number | null>(null);
  const at = new Map(rooms.map((r) => [key(r.x, r.y), r]));
  const byId = new Map((details ?? []).map((d) => [d.id, d]));
  const free = frontier(rooms);
  const pts = [...rooms, ...free].map((c) => iso(c.x, c.y));
  const x0 = Math.min(...pts.map((p) => p.X)) - ISO_W / 2 - 10, x1 = Math.max(...pts.map((p) => p.X)) + ISO_W / 2 + 10;
  const y0 = Math.min(...pts.map((p) => p.Y)) - ISO_H / 2 - WALL - 30, y1 = Math.max(...pts.map((p) => p.Y)) + ISO_H / 2 + DEPTH + 16;
  const order = [...rooms].sort((a, b) => a.x + a.y - (b.x + b.y) || a.x - b.x);
  // passages east and south, drawn first as floor between the blocks
  const bridges: { a: Pt; b: Pt }[] = [];
  for (const r of rooms) {
    if (r.kind === "sealed") continue;
    for (const d of ["e", "s"] as Dir[]) {
      const [dx, dy] = DELTA[d];
      const n = at.get(key(r.x + dx, r.y + dy));
      if (!n || n.kind === "sealed") continue;
      const p = iso(r.x, r.y), q = iso(n.x, n.y);
      bridges.push({ a: [p.X, p.Y], b: [q.X, q.Y] });
    }
  }
  return (
    <svg class="model" viewBox={`${x0} ${y0} ${x1 - x0} ${y1 - y0}`} style={{ aspectRatio: `${x1 - x0} / ${y1 - y0}` }} role="group" aria-label="Model of the Undercroft">
      {free.map((c) => {
        const { X, Y } = iso(c.x, c.y);
        return <polygon key={"f" + key(c.x, c.y)} points={P([[X, Y - B * 0.7], [X + A * 0.7, Y], [X, Y + B * 0.7], [X - A * 0.7, Y]])} fill="none" stroke="#8d978f" stroke-width="1.4" stroke-dasharray="0.1 5" stroke-linecap="round" />;
      })}
      {bridges.map((br, i) => (
        <g key={i}>
          <line x1={br.a[0]} y1={br.a[1] + 3} x2={br.b[0]} y2={br.b[1] + 3} stroke="#2c312b" stroke-width="16" />
          <line x1={br.a[0]} y1={br.a[1]} x2={br.b[0]} y2={br.b[1]} stroke="#cfd3c8" stroke-width="13" />
        </g>
      ))}
      {order.map((r) => {
        const { X, Y } = iso(r.x, r.y);
        const seen = visited.has(r.id) || r.kind === "house";
        const crowd = others.get(r.id) ?? [];
        const label = r.name + (r.kind === "sealed" ? ", sealed by the warden" : seen ? ", surveyed" : ", not yet visited") +
          (r.id === here ? ", you are here" : "") + (crowd.length ? `, ${crowd.length === 1 ? "1 explorer" : crowd.length + " explorers"} here: ${crowd.join(", ")}` : "");
        return (
          <g key={r.id} class="mcell" transform={`translate(${X} ${Y})`} role="button" tabIndex={0} aria-label={label}
            aria-pressed={selected === r.id ? "true" : "false"}
            onClick={() => onPick(r)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onPick(r))}
            onMouseEnter={() => setHot(r.id)} onMouseLeave={() => setHot((h) => (h === r.id ? null : h))}
            onFocus={() => setHot(r.id)} onBlur={() => setHot((h) => (h === r.id ? null : h))}>
            <Tile r={r} d={byId.get(r.id)} doors={doorsOf(r, at)} dim={dark && !seen && r.id !== here} people={crowd} me={r.id === here ? me : null} />
            {(selected === r.id) && <polygon points={P([[0, -B - 6], [A + 8, 0], [0, B + 6], [-A - 8, 0]])} fill="none" stroke="var(--lantern)" stroke-width="2" stroke-dasharray="8 5" />}
            <polygon class="focus-ring" points={P([[0, -B - 6], [A + 8, 0], [0, B + 6], [-A - 8, 0]])} fill="none" stroke="transparent" stroke-width="2.5" />
          </g>
        );
      })}
      {/* names last, so no block stands in front of one */}
      <g aria-hidden="true" pointer-events="none">
        {order.filter((r) => r.id === hot || r.id === selected || r.id === here).map((r) => {
          const { X, Y } = iso(r.x, r.y);
          return <text key={r.id} class="mlabel" x={X} y={Y + B + DEPTH / 2 + 4} text-anchor="middle">{r.name}</text>;
        })}
      </g>
    </svg>
  );
}

/** The room you stand in, as a diorama of its own: what it looks like when you arrive. */
export function Vignette({ r, d, rooms, people, me }: { r: Room; d: RoomDetail | null; rooms: Room[]; people: string[]; me: string | null }) {
  const at = new Map(rooms.map((x) => [key(x.x, x.y), x]));
  return (
    <svg class="vignette" viewBox={`${-A - 14} ${-B - WALL - 22} ${2 * A + 28} ${2 * B + WALL + DEPTH + 30}`} aria-hidden="true">
      <Tile r={r} d={d ?? undefined} doors={doorsOf(r, at)} dim={false} people={people} me={me} />
    </svg>
  );
}
