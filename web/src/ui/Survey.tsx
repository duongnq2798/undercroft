// The survey: a drafting sheet of the Undercroft. Rock is hatched, rooms you
// have visited are inked with a double wall, rooms you have not are faint
// pencil, the frontier is dotted, sealed rooms are crossed out in red.
import { Fragment, type ComponentChildren } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import type { Room } from "../world.ts";
import { DELTA, DIRS, key, type Dir } from "../route.ts";
import { hatColor } from "../look.ts";
import { Gnome } from "./Gnome.tsx";

const U = 100; // svg units per cell
const RADIUS = 12;

export interface View {
  minX: number;
  minY: number;
  size: number; // cells per side
}

/** A square window around the dug rooms, with room for the frontier. */
export function viewOf(rooms: Room[], margin = 1, min = 7): View {
  if (!rooms.length) return { minX: -3, minY: -3, size: 7 };
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const r of rooms) {
    x0 = Math.min(x0, r.x); x1 = Math.max(x1, r.x);
    y0 = Math.min(y0, r.y); y1 = Math.max(y1, r.y);
  }
  x0 -= margin; y0 -= margin; x1 += margin; y1 += margin;
  const size = Math.max(min, x1 - x0 + 1, y1 - y0 + 1);
  // centre the content in the square
  const minX = x0 - Math.floor((size - (x1 - x0 + 1)) / 2);
  const minY = y0 - Math.floor((size - (y1 - y0 + 1)) / 2);
  return { minX, minY, size };
}

/** Empty cells that touch a room: where the next room can be dug. */
export function frontier(rooms: Room[]): { x: number; y: number }[] {
  const dug = new Set(rooms.map((r) => key(r.x, r.y)));
  const out = new Map<string, { x: number; y: number }>();
  for (const r of rooms) {
    for (const d of DIRS) {
      const [dx, dy] = DELTA[d];
      const x = r.x + dx, y = r.y + dy;
      const k = key(x, y);
      if (!dug.has(k) && Math.abs(x) <= RADIUS && Math.abs(y) <= RADIUS) out.set(k, { x, y });
    }
  }
  return [...out.values()];
}

interface Props {
  rooms: Room[];
  visited: Set<number>;
  here: number | null; // room id the lantern is in
  selected: number | null;
  route: Room[]; // rooms the plotted route passes through, in order
  fresh: { ids: number[]; dir: Dir | null; nonce: number }; // rooms to ink now
  onPick(room: Room): void;
  loading?: boolean;
  stats?: { explorers: number; height: number } | null;
  plan?: { x: number; y: number; name: string } | null; // a room being written, pencilled in
  onPlan?(x: number, y: number): void; // when set, free cells can be picked
  others?: Map<number, string[]>; // other explorers, by the room they stand in
  dark?: boolean; // lantern mode: below ground, the unvisited dark is fog
  walking?: Dir | null; // a move signed and waiting for its block: the gnome waits at that door
  me?: string; // the reader's address, for their hat
  children?: ComponentChildren; // the legend: drawn under the sheet, above the key, so the key can arrive without moving it
}

export function Survey({ rooms, visited, here, selected, route, fresh, onPick, loading, stats, plan, onPlan, others, dark, walking, me, children }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [px, setPx] = useState(400);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setPx(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const v = viewOf(rooms);
  const cellPx = px / v.size;
  const showNames = cellPx >= 58;
  const minFont = 700 / cellPx; // svg units for 7 px on screen: names never set smaller
  const authors = new Set(rooms.filter((r) => r.kind !== "house").map((r) => r.owner)).size;
  const sx = (x: number) => (x - v.minX) * U;
  const sy = (y: number) => (y - v.minY) * U;
  const pct = (n: number) => `${(n / (v.size * U)) * 100}%`;
  const at = new Map(rooms.map((r) => [key(r.x, r.y), r]));
  const hereRoom = rooms.find((r) => r.id === here);

  // passages: every pair of neighbouring, unsealed rooms
  const passages: { x: number; y: number; horiz: boolean }[] = [];
  for (const r of rooms) {
    for (const d of ["e", "s"] as Dir[]) {
      const [dx, dy] = DELTA[d];
      const n = at.get(key(r.x + dx, r.y + dy));
      if (n && r.kind !== "sealed" && n.kind !== "sealed") passages.push({ x: r.x, y: r.y, horiz: d === "e" });
    }
  }

  const numbered = rooms.filter((r) => r.kind !== "house" && !(showNames && fitName(r.name, minFont)));
  return (
    <>
    <div class="sheet" ref={box} aria-busy={loading ? "true" : undefined}>
      <svg viewBox={`0 0 ${v.size * U} ${v.size * U}`} role="group" aria-label="Survey of the Undercroft">
        <defs>
          <pattern id="rock" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="14" stroke="rgb(92 62 30 / 0.26)" stroke-width="1.4" />
          </pattern>
          <pattern id="rock-dark" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
            <line x1="0" y1="0" x2="0" y2="7" stroke="rgb(92 62 30 / 0.16)" stroke-width="1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#rock)" />
        {/* survey grid ticks, like a drafting sheet */}
        {Array.from({ length: v.size + 1 }, (_, i) => (
          <g key={"t" + i} stroke="#a9b2a6" stroke-width="1">
            <line x1={i * U} y1="0" x2={i * U} y2="10" />
            <line x1="0" y1={i * U} x2="10" y2={i * U} />
          </g>
        ))}

        {frontier(rooms).map((c) => {
          const dot = <rect x={sx(c.x) + 28} y={sy(c.y) + 28} width={U - 56} height={U - 56}
            fill="none" stroke="#8d978f" stroke-width="1.6" stroke-dasharray="0.1 6" stroke-linecap="round" />;
          if (!onPlan) return <g key={"f" + key(c.x, c.y)}>{dot}</g>;
          const on = plan?.x === c.x && plan?.y === c.y;
          return (
            <g key={"f" + key(c.x, c.y)} class="cell free" role="button" tabIndex={0} aria-pressed={on ? "true" : "false"}
              aria-label={`Free cell (${c.x}, ${c.y}): dig here`}
              onClick={() => onPlan(c.x, c.y)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onPlan(c.x, c.y))}>
              <rect x={sx(c.x) + 4} y={sy(c.y) + 4} width={U - 8} height={U - 8} fill="transparent" />
              {dot}
              <rect class="focus-ring" x={sx(c.x) + 3} y={sy(c.y) + 3} width={U - 6} height={U - 6} fill="none" stroke="transparent" stroke-width="2.5" />
            </g>
          );
        })}

        {plan && (
          // the room being written: drafted in lantern ink, not yet built
          <g class="planned" pointer-events="none" aria-hidden="true">
            <rect x={sx(plan.x) + 9} y={sy(plan.y) + 9} width={U - 18} height={U - 18} fill="#fbf3e4"
              stroke="var(--lantern)" stroke-width="2" stroke-dasharray="7 4" />
            {(() => {
              const fit = showNames ? fitName(plan.name.trim(), minFont) : null;
              return (
                <text x={sx(plan.x) + U / 2} y={sy(plan.y) + U / 2} text-anchor="middle" font-size={fit?.size ?? 18} fill="var(--lantern)">
                  {fit ? fit.lines.map((line, i) => (
                    <tspan key={i} x={sx(plan.x) + U / 2} dy={i === 0 ? fit.first : fit.lead}>{line}</tspan>
                  )) : <tspan dy="6">+</tspan>}
                </text>
              );
            })()}
          </g>
        )}

        {rooms.map((r) => {
          const seen = visited.has(r.id) || r.kind === "house";
          const x = sx(r.x) + 9, y = sy(r.y) + 9, w = U - 18;
          // The name opens with what the cell shows, so a voice user can say what they see
          // (WCAG 2.5.3): the room's name, or its number when the cell is too small for names.
          // A name that cannot fit in full is never cut short: the cell shows the number instead.
          const fit = showNames && r.kind !== "house" ? fitName(r.name, minFont) : null;
          const shown = fit || r.kind === "house" ? "" : `${r.id}, `;
          const crowd = others?.get(r.id) ?? [];
          const label = shown + r.name + (r.kind === "sealed" ? ", sealed by the warden" : seen ? ", surveyed" : ", not yet visited") +
            (r.id === here ? ", you are here" : "") +
            (crowd.length ? `, ${crowd.length === 1 ? "1 explorer" : crowd.length + " explorers"} here: ${crowd.join(", ")}` : "");
          return (
            <g key={r.id} class={"cell" + (seen ? "" : " unvisited")} role="button" tabIndex={0} aria-label={label}
              aria-pressed={selected === r.id ? "true" : "false"}
              onClick={() => onPick(r)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onPick(r))}>
              <rect x={x} y={y} width={w} height={w} fill="var(--sheet)" />
              {r.kind === "sealed" ? (
                <>
                  <rect x={x} y={y} width={w} height={w} fill="url(#rock-dark)" stroke="var(--seal)" stroke-width="2" />
                  <path d={`M${x + 8} ${y + 8}L${x + w - 8} ${y + w - 8}M${x + w - 8} ${y + 8}L${x + 8} ${y + w - 8}`} stroke="var(--seal)" stroke-width="3" />
                </>
              ) : seen ? (
                <>
                  <rect x={x} y={y} width={w} height={w} fill="none" stroke="var(--ink)" stroke-width="2.4" />
                  {r.kind !== "chamber" && <rect x={x + 5} y={y + 5} width={w - 10} height={w - 10} fill="none" stroke="var(--ink)" stroke-width="1" />}
                  {r.kind === "house" && (
                    <g stroke="var(--ink)" stroke-width="1.2" fill="none">
                      <rect x={x + w / 2 - 10} y={y + w / 2 - 10} width="20" height="20" />
                      <path d={`M${x + w / 2 - 10} ${y + w / 2 - 3}h20M${x + w / 2 - 10} ${y + w / 2 + 4}h20`} />
                    </g>
                  )}
                </>
              ) : (
                <rect x={x} y={y} width={w} height={w} fill="none" stroke="var(--pencil)" stroke-width="1.6" stroke-dasharray="9 4" />
              )}
              <rect class="focus-ring" x={x - 6} y={y - 6} width={w + 12} height={w + 12} fill="none" stroke="transparent" stroke-width="2.5" />
              {selected === r.id && <rect x={x - 6} y={y - 6} width={w + 12} height={w + 12} fill="none" stroke="var(--lantern)" stroke-width="2" stroke-dasharray="10 5" />}
              {fit ? (
                <text x={x + w / 2} y={y + w / 2} text-anchor="middle" font-size={fit.size} aria-hidden="true">
                  {fit.lines.map((line, i) => (
                    <Fragment key={i}>
                      {/* the space between lines is a chunk of its own, so the text reads "Brass Foundry"
                          (not "BrassFoundry") and no line is pushed off centre by it */}
                      {i > 0 && <tspan x={x + w / 2} dy="0"> </tspan>}
                      <tspan x={x + w / 2} dy={i === 0 ? fit.first : fit.lead}>{line}</tspan>
                    </Fragment>
                  ))}
                </text>
              ) : r.kind !== "house" ? (
                <text x={x + w / 2} y={y + w / 2 + 6} text-anchor="middle" font-size="18" aria-hidden="true">{r.id}</text>
              ) : null}
            </g>
          );
        })}

        {passages.map((p) => {
          // a doorway: paper over the two walls, with jambs either side
          const cx = p.horiz ? sx(p.x) + U : sx(p.x) + U / 2;
          const cy = p.horiz ? sy(p.y) + U / 2 : sy(p.y) + U;
          const len = 26, gap = 18;
          return p.horiz ? (
            <g key={"p" + p.x + ":" + p.y + "h"} pointer-events="none">
              <rect x={cx - len / 2} y={cy - gap / 2} width={len} height={gap} fill="var(--sheet)" />
              <path d={`M${cx - len / 2} ${cy - gap / 2}h${len}M${cx - len / 2} ${cy + gap / 2}h${len}`} stroke="var(--ink)" stroke-width="1.2" />
            </g>
          ) : (
            <g key={"p" + p.x + ":" + p.y + "v"} pointer-events="none">
              <rect x={cx - gap / 2} y={cy - len / 2} width={gap} height={len} fill="var(--sheet)" />
              <path d={`M${cx - gap / 2} ${cy - len / 2}v${len}M${cx + gap / 2} ${cy - len / 2}v${len}`} stroke="var(--ink)" stroke-width="1.2" />
            </g>
          );
        })}

        {dark && (
          // lantern mode: what you have not seen is dark rock. Rooms you surveyed stay lit,
          // and your lantern reaches a little way through the doors around you.
          <g class="fog" pointer-events="none" aria-hidden="true">
            <defs>
              <radialGradient id="fog-hole">
                <stop offset="0.5" stop-color="#000" />
                <stop offset="1" stop-color="#000" stop-opacity="0" />
              </radialGradient>
              <mask id="fog-mask" maskUnits="userSpaceOnUse" x="0" y="0" width={v.size * U} height={v.size * U}>
                <rect width={v.size * U} height={v.size * U} fill="#fff" />
                {rooms.filter((r) => visited.has(r.id) || r.kind === "house").map((r) => (
                  <circle key={r.id} cx={sx(r.x) + U / 2} cy={sy(r.y) + U / 2} r={U * 0.8} fill="url(#fog-hole)" />
                ))}
                {hereRoom && <circle cx={sx(hereRoom.x) + U / 2} cy={sy(hereRoom.y) + U / 2} r={U * 1.75} fill="url(#fog-hole)" />}
              </mask>
            </defs>
            <rect width={v.size * U} height={v.size * U} fill="#1c201b" opacity="0.9" mask="url(#fog-mask)" />
          </g>
        )}

        {/* explorers standing in rooms: pins stuck on each room's north wall, one per person, up to three.
            A layer of its own, so the initials are not part of the room button's name */}
        <g class="pins" aria-hidden="true" pointer-events="none">
          {rooms.map((r) => {
            const crowd = others?.get(r.id) ?? [];
            if (!crowd.length) return null;
            const x = sx(r.x) + 9, y = sy(r.y) + 9;
            const shown = crowd.length > 3 ? [...crowd.slice(0, 2).map(initial), "+" + (crowd.length - 2)] : crowd.map(initial);
            return (
              <g key={"pin" + r.id}>
                {shown.map((t, i) => (
                  <g key={i}>
                    {dark && <circle class="far-lantern" cx={x + 15 + i * 17} cy={y} r="18" />}
                    <circle cx={x + 15 + i * 17} cy={y} r="8" fill={t.startsWith("+") ? "var(--ink)" : hatColor(crowd[i] ?? t)} />
                    <text x={x + 15 + i * 17} y={y + 3.4} text-anchor="middle" font-size={t.length > 1 ? 8.5 : 9.5}>{t}</text>
                  </g>
                ))}
              </g>
            );
          })}
        </g>

        {route.length > 0 && hereRoom && (
          <g pointer-events="none">
            <polyline
              points={[hereRoom, ...route].map((r) => `${sx(r.x) + U / 2},${sy(r.y) + U / 2}`).join(" ")}
              fill="none" stroke="var(--lantern)" stroke-width="2.2" stroke-dasharray="2 6" stroke-linecap="round" stroke-linejoin="round" />
            <circle cx={sx(route[route.length - 1].x) + U - 12} cy={sy(route[route.length - 1].y) + 12} r="13" fill="var(--lantern)" />
            <text x={sx(route[route.length - 1].x) + U - 12} y={sy(route[route.length - 1].y) + 16.5} text-anchor="middle"
              font-size="13" font-family="var(--ui)" font-weight="700" fill="#fffdf6">{route.length}</text>
          </g>
        )}
      </svg>

      <div class="overlay" aria-hidden="true">
        {fresh.ids.map((id) => {
          const r = rooms.find((x) => x.id === id);
          if (!r) return null;
          // revealed in the direction of travel: the paper shrinks toward the far wall
          const origin = fresh.dir ? { e: "right center", w: "left center", n: "center top", s: "center bottom" }[fresh.dir] : "center";
          return (
            <div key={id + ":" + fresh.nonce} class={"wipe" + (fresh.dir === "n" || fresh.dir === "s" ? " vertical" : "")}
              style={{ left: pct(sx(r.x) + 8), top: pct(sy(r.y) + 8), width: pct(U - 16), height: pct(U - 16), "--origin": origin }} />
          );
        })}
        <div class="north"><svg viewBox="0 0 24 40"><path d="M12 2 L18 22 L12 18 L6 22 Z" fill="var(--ink)" /><path d="M12 18 L18 22 L12 38 L6 22 Z" fill="none" stroke="var(--ink)" stroke-width="1" /></svg><span>N</span></div>
        <div class="cartouche">
          <b>Survey of the Undercroft</b>
          <span>{rooms.length} rooms by {authors} {authors === 1 ? "author" : "authors"}</span>
          {stats && <span>{stats.explorers} {stats.explorers === 1 ? "explorer" : "explorers"} · block {stats.height.toLocaleString("en")}</span>}
        </div>
        {hereRoom && (
          <div class="lantern" style={{ "--x": pct(sx(hereRoom.x) + U / 2), "--y": pct(sy(hereRoom.y) + U / 2), "--r": `${Math.max(14, cellPx * 0.36)}px` }} />
        )}
        {hereRoom && (() => {
          // you, as a gnome: in the lower left of your room (clear of its name), or at the door you are waiting to go through
          const [dx, dy] = walking ? DELTA[walking] : [-0.75, 0.92];
          const k = 0.4;
          return (
            <div class={"you-gnome" + (walking ? " waiting" : "")} style={{ "--x": pct(sx(hereRoom.x) + U / 2 + dx * U * k), "--y": pct(sy(hereRoom.y) + U / 2 + dy * U * k), "--s": `${Math.max(18, cellPx * (walking ? 0.42 : 0.34))}px` }}>
              <span class="body"><Gnome hat={me ? hatColor(me) : undefined} /></span>
              {walking && <span class="bubble">…</span>}
            </div>
          );
        })()}
      </div>
    </div>
    {children}
    {numbered.length > 0 && (
      // the cells too small for a name show a number; this is the key to them
      <ol class="room-key" aria-label="Rooms shown by number">
        {numbered.map((r) => (
          <li key={r.id}>
            <button type="button" aria-pressed={selected === r.id ? "true" : "false"} onClick={() => onPick(r)}>
              <span class="n">{r.id}</span> {r.name}
            </button>
          </li>
        ))}
      </ol>
    )}
    </>
  );
}

/** The first letter of a handle, for an explorer's pin. */
function initial(handle: string): string {
  const c = [...handle.trim()][0] ?? "?";
  return c.toUpperCase();
}

/**
 * A room name set in full inside its cell, or null when it cannot be. Courier
 * Prime advances 0.6 em per character; the cell leaves 74 units of measure.
 * Tries 12.5 units down to `min` (at least 8), up to three lines, never cutting a word.
 */
export function fitName(name: string, min = 9): { lines: string[]; size: number; first: number; lead: number } | null {
  const words = name.split(/\s+/).filter(Boolean);
  if (!words.length) return null;
  for (let size = 12.5; size >= Math.max(8, min); size -= 0.5) {
    const max = Math.floor(74 / (0.6 * size));
    if (words.some((w) => w.length > max)) continue;
    const lines: string[] = [];
    let cur = "";
    for (const w of words) {
      if (cur && (cur + " " + w).length > max) { lines.push(cur); cur = w; } else cur = cur ? cur + " " + w : w;
    }
    lines.push(cur);
    const lead = Math.round(size * 1.28 * 10) / 10;
    if (lines.length <= 3 && lines.length * lead <= 74) return { lines, size, lead, first: -((lines.length - 1) * lead) / 2 + size * 0.4 };
  }
  return null;
}
