// The way down, drawn as a cross-section under the tavern floor: a gnome holds
// a lantern over the open hatch, a ladder drops through dark rock, and at the
// bottom runs the real east-west row of the Undercroft (every room dug at
// y = 0), each glowing while an explorer stands in it.
import { useEffect, useRef } from "preact/hooks";
import type { Room } from "../world.ts";
import { reveal } from "../reveal.ts";

const CELL = 70; // drawing units per survey cell
const MID = 300; // x of the Trapdoor
const FLOOR = 100; // top of the floorboards
const TOP = 206; // ceiling of the row of rooms
const H = 40; // room height
const WOOD = "#b98d55";

export function Descent({ rooms, others, going }: { rooms: Room[] | null; others: Map<number, string[]>; going: boolean }) {
  // the row the ladder lands in, clipped to what the drawing can hold
  const row = (rooms ?? []).filter((r) => r.y === 0 && Math.abs(r.x) <= 4).sort((a, b) => a.x - b.x);
  const xs = row.map((r) => MID + r.x * CELL);
  // the climb usually starts at the hero; on a phone this drawing is a screen or more below it
  const ref = useRef<HTMLElement>(null);
  useEffect(() => { if (going && ref.current) reveal(ref.current); }, [going]);
  return (
    <figure ref={ref} class={"descent" + (going ? " going" : "")} aria-hidden="true">
      <svg viewBox="0 0 600 260" preserveAspectRatio="xMidYMid slice">
        <defs>
          <pattern id="d-rock" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="10" stroke="var(--rock-ink)" stroke-width="0.8" opacity="0.16" />
          </pattern>
          <radialGradient id="d-glow">
            <stop offset="0" stop-color="var(--lantern-glow)" stop-opacity="0.85" />
            <stop offset="0.45" stop-color="var(--lantern-glow)" stop-opacity="0.35" />
            <stop offset="1" stop-color="var(--lantern-glow)" stop-opacity="0" />
          </radialGradient>
          <radialGradient id="d-warm" cx="0.5" cy="1" r="0.9">
            <stop offset="0" stop-color="var(--lantern-glow)" stop-opacity="0.22" />
            <stop offset="1" stop-color="var(--lantern-glow)" stop-opacity="0" />
          </radialGradient>
          <linearGradient id="d-shaft" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="var(--lantern-glow)" stop-opacity="0.7" />
            <stop offset="1" stop-color="var(--lantern-glow)" stop-opacity="0.12" />
          </linearGradient>
        </defs>

        {/* the tavern, warm above the floor */}
        <rect x="0" y="0" width="600" height={FLOOR} fill="url(#d-warm)" />
        <g fill="none" stroke="var(--ink)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
          <path d="M44 100 C37 82 37 62 44 44 L88 44 C95 62 95 82 88 100 Z" fill="var(--sheet)" />
          <path d="M40 58 H92 M40 86 H92" stroke-width="1.2" />
          <circle cx="66" cy="72" r="4" fill="var(--ink)" />
          <path d="M432 70 H540 M444 70 L439 100 M528 70 L533 100" />
          <path d="M480 70 V54 H498 V70 M498 57 C506 57 506 66 498 66" fill="var(--sheet)" />
          <path d="M512 70 V60 H522 V70" fill="var(--sheet)" stroke-width="1.3" />
          <path d="M160 0 V22" stroke-width="1" />
          <path d="M152 22 H168 L165 36 H155 Z" fill="var(--lantern-glow)" />
        </g>
        <circle cx="160" cy="30" r="26" fill="url(#d-glow)" opacity="0.6" />

        {/* the rock everything is dug into */}
        <rect x="0" y={FLOOR + 12} width="600" height={260 - FLOOR - 12} fill="var(--rock)" />
        <rect x="0" y={FLOOR + 12} width="600" height={260 - FLOOR - 12} fill="url(#d-rock)" />
        <g fill="var(--rock-ink)" opacity="0.22">
          <circle cx="62" cy="150" r="2" /><circle cx="140" cy="182" r="1.5" /><circle cx="210" cy="136" r="1.8" />
          <circle cx="420" cy="146" r="2.2" /><circle cx="505" cy="176" r="1.6" /><circle cx="560" cy="132" r="1.4" />
        </g>

        {/* the floorboards, with the hatch cut out */}
        <rect x="0" y={FLOOR} width="272" height="12" fill={WOOD} />
        <rect x="328" y={FLOOR} width="272" height="12" fill={WOOD} />
        <path d={`M0 ${FLOOR} H272 M328 ${FLOOR} H600 M0 ${FLOOR + 12} H272 M328 ${FLOOR + 12} H600`} stroke="var(--ink)" stroke-width="1.6" />
        <path d={`M48 ${FLOOR} V${FLOOR + 12} M130 ${FLOOR} V${FLOOR + 12} M212 ${FLOOR} V${FLOOR + 12} M392 ${FLOOR} V${FLOOR + 12} M474 ${FLOOR} V${FLOOR + 12} M556 ${FLOOR} V${FLOOR + 12}`} stroke="var(--ink)" stroke-width="1" />
        {/* the lid, swung open on its hinge */}
        <g class="lid">
          <rect x="328" y="46" width="11" height="56" fill={WOOD} stroke="var(--ink)" stroke-width="1.6" />
          <path d="M331 56 H336 M331 88 H336" stroke="var(--ink)" stroke-width="1.2" />
          <circle cx="333.5" cy="72" r="2.2" fill="var(--ink)" />
        </g>

        {/* light falling down the shaft, and the ladder in it */}
        <path d={`M272 ${FLOOR + 12} L328 ${FLOOR + 12} L352 ${TOP} L248 ${TOP} Z`} fill="url(#d-shaft)" />
        <path d={`M272 ${FLOOR + 12} V${TOP} M328 ${FLOOR + 12} V${TOP}`} stroke="var(--rock-ink)" stroke-width="1.2" opacity="0.5" />
        <g stroke={WOOD} stroke-width="2.4" stroke-linecap="round">
          <path d={`M287 ${FLOOR - 4} V${TOP + 20} M313 ${FLOOR - 4} V${TOP + 20}`} />
          <path d="M287 118 H313 M287 136 H313 M287 154 H313 M287 172 H313 M287 190 H313" stroke-width="2" />
        </g>

        {/* the real row of rooms the ladder lands in */}
        <g class="row">
          {row.length > 1 && <path d={`M${xs[0]} ${TOP + H / 2} H${xs[xs.length - 1]}`} stroke="#3c4239" stroke-width="10" stroke-linecap="round" />}
          {row.map((r, i) => {
            const lit = (others.get(r.id)?.length ?? 0) > 0;
            return (
              <g key={r.id}>
                <rect x={xs[i] - 27} y={TOP} width="54" height={H} rx="4" fill={lit ? "#4a4334" : "#3c4239"}
                  stroke={r.kind === "sealed" ? "var(--seal)" : "var(--rock-ink)"} stroke-opacity={r.kind === "sealed" ? 1 : 0.55} stroke-width="1.4" />
                {lit && <circle cx={xs[i]} cy={TOP + 16} r="22" fill="url(#d-glow)" />}
                {lit && <circle cx={xs[i]} cy={TOP + 16} r="3.4" fill="var(--lantern-glow)" />}
              </g>
            );
          })}
        </g>

        {/* the gnome, holding the lantern over the hatch */}
        <g class="gnome">
          <circle class="glow" cx="262" cy="78" r="48" fill="url(#d-glow)" />
          <g stroke="var(--ink)" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">
            <path d="M216 99 C216 94 222 94 224 99 Z M228 99 C228 94 234 94 236 99 Z" fill="var(--ink)" />
            <path d="M214 98 L219 75 C222 71 230 71 233 75 L238 98 Z" fill="var(--moss)" />
            <path d="M214 90 H238" stroke-width="2.4" stroke="#5b4220" />
            <path d="M233 79 L256 70" fill="none" />
            <path d="M262 66 V70" />
            <path d="M256 70 H268 L266 86 H258 Z" fill="var(--lantern-glow)" />
            <circle cx="226" cy="66" r="7" fill="var(--cheek)" />
            <path d="M218.5 67 C218 81 234 81 233.5 67 C230 71 222 71 218.5 67 Z" fill="var(--sheet)" />
            <path d="M216.5 62 C218 50 222 34 233 27 C229.5 38 234 52 235.5 62 Z" fill="var(--seal)" />
          </g>
          <circle cx="229" cy="65" r="1.1" fill="var(--ink)" />
        </g>
      </svg>
    </figure>
  );
}
