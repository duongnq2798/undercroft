import { AbsoluteFill } from "remotion";
import { authors, D } from "./data";
import { C, F } from "./theme";
import "./fonts";

// The BUIDL cover: the survey of gno.land mainnet as a measured drawing with a title block.
const U = 126;
const OX = 196, OY = 176; // plan origin on the canvas

export const Cover: React.FC = () => {
  const rooms = D.map;
  const xs = rooms.map((r) => r.x), ys = rooms.map((r) => r.y);
  const minX = Math.min(...xs) - 1, maxX = Math.max(...xs) + 1, minY = Math.min(...ys) - 1, maxY = Math.max(...ys) + 1;
  const cols = maxX - minX + 1, rows = maxY - minY + 1;
  const px = (x: number) => OX + (x - minX) * U, py = (y: number) => OY + (y - minY) * U;
  const at = new Map(rooms.map((r) => [r.x + "," + r.y, r]));
  const trap = rooms.find((r) => r.kind === "house")!;
  const lx = px(trap.x) + U / 2, ly = py(trap.y) + U / 2;
  return (
    <AbsoluteFill style={{ backgroundColor: C.linen }}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <pattern id="hatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="12" stroke={C.rock} strokeWidth="1.3" />
          </pattern>
          <radialGradient id="lamp">
            <stop offset="0" stopColor={C.glow} stopOpacity="0.55" />
            <stop offset="0.6" stopColor={C.glow} stopOpacity="0.16" />
            <stop offset="1" stopColor={C.glow} stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* the sheet */}
        <rect x={96} y={88} width={1086} height={904} fill={C.sheet} stroke={C.lineStrong} strokeWidth={1.5} />
        {/* rock */}
        <rect x={OX} y={OY} width={cols * U} height={rows * U} fill="url(#hatch)" />
        <rect x={OX} y={OY} width={cols * U} height={rows * U} fill="none" stroke={C.ink} strokeWidth={1.2} />
        {/* coordinate ticks */}
        {Array.from({ length: cols }, (_, i) => (
          <g key={"c" + i}>
            <line x1={OX + i * U} y1={OY - 12} x2={OX + i * U} y2={OY} stroke={C.ink} strokeWidth={1.2} />
            <text x={OX + i * U + U / 2} y={OY - 20} textAnchor="middle" fontFamily={F.notes} fontSize={18} fill={C.pencil}>{minX + i}</text>
          </g>
        ))}
        {Array.from({ length: rows }, (_, j) => (
          <g key={"r" + j}>
            <line x1={OX - 12} y1={OY + j * U} x2={OX} y2={OY + j * U} stroke={C.ink} strokeWidth={1.2} />
            <text x={OX - 22} y={OY + j * U + U / 2 + 6} textAnchor="end" fontFamily={F.notes} fontSize={18} fill={C.pencil}>{minY + j}</text>
          </g>
        ))}
        {/* passages */}
        {rooms.flatMap((r) => {
          const out = [];
          if (at.has(r.x + 1 + "," + r.y)) out.push(<rect key={r.id + "e"} x={px(r.x + 1) - 16} y={py(r.y) + U / 2 - 14} width={32} height={28} fill={C.sheet} stroke={C.ink} strokeWidth={2} />);
          if (at.has(r.x + "," + (r.y + 1))) out.push(<rect key={r.id + "s"} x={px(r.x) + U / 2 - 14} y={py(r.y + 1) - 16} width={28} height={32} fill={C.sheet} stroke={C.ink} strokeWidth={2} />);
          return out;
        })}
        {/* rooms */}
        {rooms.map((r) => {
          const x = px(r.x) + 10, y = py(r.y) + 10, w = U - 20;
          const house = r.kind === "house";
          const words = r.name.split(" ");
          const mid = Math.ceil(words.length / 2);
          const label = words.length > 1 ? [words.slice(0, mid).join(" "), words.slice(mid).join(" ")] : [r.name];
          const fs = Math.min(16, (w - 16) / (0.6 * Math.max(...label.map((l) => l.length))));
          return (
            <g key={r.id}>
              <rect x={x} y={y} width={w} height={w} fill={C.sheet} stroke={C.ink} strokeWidth={house ? 5 : 3} />
              <rect x={x + 6} y={y + 6} width={w - 12} height={w - 12} fill="none" stroke={C.ink} strokeWidth={0.8} />
              {house ? (
                <g stroke={C.ink} strokeWidth={2.4} fill="none">
                  <rect x={x + w / 2 - 20} y={y + w / 2 - 17} width={40} height={34} />
                  <line x1={x + w / 2 - 20} y1={y + w / 2 - 5} x2={x + w / 2 + 20} y2={y + w / 2 - 5} />
                  <line x1={x + w / 2 - 20} y1={y + w / 2 + 6} x2={x + w / 2 + 20} y2={y + w / 2 + 6} />
                </g>
              ) : (
                <>
                  <text x={x + w / 2} y={y + 42} textAnchor="middle" fontFamily={F.notes} fontWeight={700} fontSize={fs} fill={C.ink}>
                    {label.map((l, k) => <tspan key={k} x={x + w / 2} dy={k ? fs * 1.31 : 0}>{l}</tspan>)}
                  </text>
                  <text x={x + w / 2} y={y + w - 16} textAnchor="middle" fontFamily={F.notes} fontSize={13} fill={C.pencil}>blk {r.height}</text>
                </>
              )}
            </g>
          );
        })}
        {/* the one light */}
        <circle cx={lx} cy={ly} r={78} fill="url(#lamp)" />
        <circle cx={lx} cy={ly} r={44} fill="none" stroke={C.lantern} strokeWidth={2} />
        {/* north arrow and scale bar */}
        <g transform={`translate(${OX + cols * U - 48} ${OY + 64})`}>
          <path d="M0 -16 L9 14 L0 8 L-9 14 Z" fill={C.ink} />
          <path d="M0 8 L9 14 L0 40 L-9 14 Z" fill="none" stroke={C.ink} strokeWidth={1} />
          <text x={0} y={-24} textAnchor="middle" fontFamily={F.notes} fontWeight={700} fontSize={18} fill={C.ink}>N</text>
        </g>
        <g transform={`translate(${OX} ${OY + rows * U + 40})`}>
          <rect x={0} y={0} width={U} height={8} fill={C.ink} />
          <rect x={U} y={0} width={U} height={8} fill={C.sheet} stroke={C.ink} strokeWidth={1.2} />
          <text x={2 * U + 18} y={9} fontFamily={F.notes} fontSize={18} fill={C.pencil}>one cell, one realm</text>
        </g>
      </svg>

      {/* title */}
      <div style={{ position: "absolute", left: 1262, top: 150, width: 580 }}>
        <div style={{ fontFamily: F.proclaim, fontSize: 104, lineHeight: 1, color: C.ink, letterSpacing: "-0.02em" }}>Undercroft</div>
        <div style={{ fontFamily: F.ui, fontSize: 32, lineHeight: 1.35, color: C.ink, marginTop: 34 }}>
          A dungeon under the Gnome Tavern. Every room is a realm someone deployed on gno.land, and every step is a transaction.
        </div>
      </div>

      {/* title block, as on a real drawing */}
      <div style={{ position: "absolute", left: 1262, top: 760, width: 580, border: `1.5px solid ${C.ink}`, backgroundColor: C.sheet, fontFamily: F.notes, fontSize: 21, color: C.ink }}>
        {[
          ["Drawing", "Survey of the Undercroft"],
          ["Chain", D.chain],
          ["Rooms", `${D.map.length}, by ${authors} authors`],
          ["Surveyed", `block ${D.world.height.toLocaleString("en")}`],
          ["Source", "MapJSON(), read live"],
        ].map(([k, v], i) => (
          <div key={k} style={{ display: "grid", gridTemplateColumns: "150px 1fr", borderTop: i ? `1px solid ${C.line}` : "none" }}>
            <span style={{ padding: "11px 16px", color: C.pencil, borderRight: `1px solid ${C.line}` }}>{k}</span>
            <span style={{ padding: "11px 16px", fontWeight: 700 }}>{v}</span>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
