import type React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { D, type Room } from "../data";
import { C, F } from "../theme";

const U = 150; // one cell
const ease = Easing.bezier(0.65, 0, 0.35, 1);

/**
 * The survey drawn from the chain's MapJSON, room by room in the order they were
 * dug (each room records the block it was dug in). Walls are pen strokes;
 * passages appear once both rooms on either side exist.
 */
export const SurveyDraw: React.FC<{ at: number; every: number; size: number; style?: React.CSSProperties }> = ({ at, every, size, style }) => {
  const frame = useCurrentFrame();
  const rooms = [...D.map].sort((a, b) => a.height - b.height || a.id - b.id);
  const xs = rooms.map((r) => r.x), ys = rooms.map((r) => r.y);
  const minX = Math.min(...xs) - 1, maxX = Math.max(...xs) + 1, minY = Math.min(...ys) - 1, maxY = Math.max(...ys) + 1;
  const cols = maxX - minX + 1, rows = maxY - minY + 1;
  const sx = (x: number) => (x - minX) * U, sy = (y: number) => (y - minY) * U;
  const drawn = (i: number) => interpolate(frame, [at + i * every, at + i * every + every * 0.9], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
  const order = new Map(rooms.map((r, i) => [r.id, i]));
  const at2 = new Map(rooms.map((r) => [r.x + "," + r.y, r]));
  const passages: { a: Room; b: Room; horiz: boolean }[] = [];
  for (const r of rooms) {
    const e = at2.get(r.x + 1 + "," + r.y), s = at2.get(r.x + "," + (r.y + 1));
    if (e) passages.push({ a: r, b: e, horiz: true });
    if (s) passages.push({ a: r, b: s, horiz: false });
  }
  return (
    <svg viewBox={`0 0 ${cols * U} ${rows * U}`} width={size} height={(size * rows) / cols} style={style}>
      <defs>
        <pattern id="rock" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="16" stroke={C.rock} strokeWidth="1.6" />
        </pattern>
      </defs>
      <rect width={cols * U} height={rows * U} fill="url(#rock)" opacity={interpolate(frame, [at - 20, at], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      {passages.map((p, k) => {
        const t = Math.min(drawn(order.get(p.a.id)!), drawn(order.get(p.b.id)!));
        const x = p.horiz ? sx(p.b.x) - 18 : sx(p.a.x) + U / 2 - 16;
        const y = p.horiz ? sy(p.a.y) + U / 2 - 16 : sy(p.b.y) - 18;
        return <rect key={k} x={x} y={y} width={p.horiz ? 36 : 32} height={p.horiz ? 32 : 36} fill={C.sheet} stroke={C.ink} strokeWidth={2.5} opacity={t} />;
      })}
      {rooms.map((r, i) => {
        const t = drawn(i);
        const x = sx(r.x) + 12, y = sy(r.y) + 12, w = U - 24;
        const per = 4 * w;
        const house = r.kind === "house";
        const words = r.name.split(" ");
        const mid = Math.ceil(words.length / 2);
        const label = words.length > 1 ? [words.slice(0, mid).join(" "), words.slice(mid).join(" ")] : [r.name];
        const fs = Math.min(25, (w - 16) / (0.6 * Math.max(...label.map((l) => l.length)))); // long names get smaller type, never spill out
        return (
          <g key={r.id}>
            <rect x={x} y={y} width={w} height={w} fill={C.sheet} opacity={t > 0 ? 1 : 0} />
            <rect x={x} y={y} width={w} height={w} fill="none" stroke={C.ink} strokeWidth={house ? 6 : 4} strokeDasharray={per} strokeDashoffset={per * (1 - t)} />
            {house ? (
              <g stroke={C.ink} strokeWidth={3} fill="none" opacity={t}>
                <rect x={x + w / 2 - 26} y={y + w / 2 - 22} width={52} height={44} />
                <line x1={x + w / 2 - 26} y1={y + w / 2 - 7} x2={x + w / 2 + 26} y2={y + w / 2 - 7} />
                <line x1={x + w / 2 - 26} y1={y + w / 2 + 8} x2={x + w / 2 + 26} y2={y + w / 2 + 8} />
              </g>
            ) : (
              <text x={x + w / 2} y={y + w / 2 - (label.length - 1) * fs * 0.64} textAnchor="middle" fontFamily={F.notes} fontWeight={700} fontSize={fs} fill={C.ink} opacity={interpolate(t, [0.7, 1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}>
                {label.map((l, j) => <tspan key={j} x={x + w / 2} dy={j ? fs * 1.28 : fs * 0.36}>{l}</tspan>)}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
};
