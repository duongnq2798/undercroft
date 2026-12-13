// "What the numbers say": the Undercroft told with its own data, for someone who
// has never used a blockchain. Two kinds of numbers only: read from gno.land a
// moment ago (rooms, visitors, explorers), or measured there once and recorded
// with a transaction anyone can look up (docs/measurements). Nothing is typed in.
import { useEffect, useRef, useState } from "preact/hooks";
import type { ComponentChildren } from "preact";
import type { Ledger, Room, WorldInfo } from "../world.ts";
import { actionWords, agoText, deployName, type Clock } from "../story.ts";
import { expand } from "../route.ts";
import { CHAIN_ID, REALM, TESTNET, UGNOT_PER_GAS, receiptURL, webURL } from "../chain/config.ts";
import { gasFor } from "../chain/adena.ts";
import measured from "../data/measured.json";
import { STORY_SIZES } from "../art.ts";
import recorded from "../data/tour.json";
import { SectionArt } from "./SectionArt.tsx";

type TourRow = (typeof recorded.tour)[number];

const mil = (g: number) => (g / 1e6).toLocaleString("en", { maximumFractionDigits: 1, minimumFractionDigits: 1 });
const n0 = (v: number) => v.toLocaleString("en");

export function Numbers({ rooms, world, ledger, clock, onRoom }: {
  rooms: Room[] | null; world: WorldInfo | null; ledger: Ledger | null; clock: Clock | null; onRoom(r: Room): void;
}) {
  const fee = gasFor("Go") * UGNOT_PER_GAS / 1e6;
  const walk = recorded.tour.find((t) => t.fn === "Walk" && expand(t.args[0] ?? "").length >= 3)!;
  const walkRooms = expand(walk.args[0]).length;
  const singles = walkRooms * measured.move.median;
  const saved = Math.round((1 - walk.gas / singles) * 100);
  const worldDeploy = recorded.deploys.find((d) => d.path === REALM)!;
  const roomDeploys = recorded.deploys.filter((d) => d.path !== REALM && !d.path.endsWith("/atlas"));
  const roomMedian = [...roomDeploys].sort((a, b) => a.gas - b.gas)[Math.floor(roomDeploys.length / 2)].gas;
  const dug = (rooms ?? []).filter((r) => r.kind !== "house").sort((a, b) => a.height - b.height);
  const authors = new Set(dug.map((r) => r.owner)).size;
  const byVisitors = [...(rooms ?? [])].sort((a, b) => b.visitors - a.visitors || a.id - b.id);

  return (
    <article class="leaf numbers" aria-labelledby="numbers-title">
      <h2 id="numbers-title">What the numbers say</h2>
      <SectionArt slot="ledger" sizes={STORY_SIZES} />
      <p class="lead">
        Undercroft is a game whose rooms are written by its players. Here is what that looks like in numbers.
        Some are read from gno.land as you open this page{world ? <> (block {n0(world.height)})</> : null}; the rest were measured there once and each
        comes with a receipt you can look up.
      </p>

      <Chapter title={`Anyone can add a room, and ${authors > 1 ? `${authors} people have` : "people do"}`}
        say={<>Nobody approves a new room. Its author publishes it on gno.land, and the world fits it into the map. {dug.length} rooms have been dug so far; each step on the chart is one of them, at the moment it was dug.</>}>
        {rooms ? <RoomsOverTime rooms={dug} clock={clock} onRoom={onRoom} /> : <div class="chart skeleton" style={{ height: "14rem" }} aria-hidden="true" />}
      </Chapter>

      <Chapter title="Every move is written down, and costs about the same"
        say={<>
          Each thing you do down here (a step, a pull of a lever, an answer to a riddle) is a <Term>transaction</Term>: a request you sign that the network
          checks and writes into its shared record for good. The network measures the work in <Term>gas</Term>. These are the {measured.txs} moves
          of one full tour, as recorded on {measured.network}.
        </>}>
        <TourChart rows={recorded.tour} median={measured.move.median} highlight={walk.step} />
        <p class="takeaway">
          A step uses about {mil(measured.move.median)} million gas. You pay a fixed {fee.toLocaleString("en", { maximumFractionDigits: 2 })} GNOT for it:{" "}
          {TESTNET ? "testnet coins, given away free so anyone can try." : "real GNOT on gno.land mainnet (the free copy runs on the onyx-1 testnet)."}
        </p>
      </Chapter>

      <Chapter title={`Walking ${walkRooms} rooms in one go costs ${saved}% less than ${walkRooms} single steps`}
        say={<>You can plot a route on the map and pay for it once. The world still runs every room's door on the way, so a room can still turn you back.</>}>
        <Bars unit="million gas" rows={[
          { label: `${walkRooms} rooms in one walk, as measured`, value: walk.gas, hi: true, href: receiptURL(walk.hash, recorded.network) },
          { label: `${walkRooms} single steps, at the median of ${measured.move.n} measured steps`, value: singles },
        ]} />
      </Chapter>

      <Chapter title={`Building the world was the big job; a new room is about 1/${Math.round(worldDeploy.gas / roomMedian)} of it`}
        say={<>The world was published once. After that, every room is a small program of its own. Two of them were written in the browser, on this site's Dig page, by two other players with one signature each.</>}>
        <Bars unit="million gas" rows={recorded.deploys.slice().sort((a, b) => b.gas - a.gas).map((d) => ({
          label: deployName(d, rooms) + (d.how.startsWith("room builder") ? ` (written in the browser, on ${d.chain})` : ""),
          value: d.gas, hi: d.path === REALM, href: receiptURL(d.hash, d.chain),
        }))} />
      </Chapter>

      <Chapter title="Where people go"
        say={<>How many different explorers have stood in each room. The Trapdoor counts everyone who ever climbed down; rooms deeper in, or behind a door that says no, see fewer.</>}>
        {rooms ? (
          <Bars unit="explorers" plain rows={byVisitors.map((r) => ({ label: r.name, value: r.visitors, onPick: () => onRoom(r) }))} />
        ) : <div class="chart skeleton" style={{ height: "14rem" }} aria-hidden="true" />}
        {ledger && ledger.explorers.length > 0 && (
          <table class="table">
            <caption>Explorers, by rooms found</caption>
            <thead><tr><th scope="col">Explorer</th><th scope="col" class="num">Rooms found</th><th scope="col" class="num">Moves</th></tr></thead>
            <tbody>
              {ledger.explorers.map((x) => (
                <tr key={x.address}><td>{x.handle}</td><td class="num">{x.explored}</td><td class="num">{x.steps}</td></tr>
              ))}
            </tbody>
          </table>
        )}
      </Chapter>

      <section class="chapter" aria-labelledby="sum-title">
        <h3 id="sum-title">So what does this show?</h3>
        <ul class="conclusions">
          <li>The map grows from what players publish, not from a company's update.</li>
          <li>Every move is public and permanent, and you can check any of them yourself.</li>
          <li>A stranger's room can join without anyone's permission, and the world's rules (<a href="#rules">what rooms can do</a>) keep visitors safe in it.</li>
        </ul>
        <p class="actions"><a class="btn primary" href="#">Go down and look</a> <a class="btn" href="#dig">Dig a room</a></p>
      </section>

      <section class="chapter" aria-labelledby="words-title">
        <h3 id="words-title">Words on this page, in plain terms</h3>
        <dl class="glossary">
          <dt>gno.land</dt><dd>A public network of computers that run small programs and keep a shared record of everything they do. No single company can change that record.</dd>
          <dt>Realm</dt><dd>One of those programs. Each room in Undercroft is a realm, published by whoever wrote it.</dd>
          <dt>Transaction</dt><dd>A request you sign, such as "step east". The network checks it and writes it into the record for good.</dd>
          <dt>Block</dt><dd>A page of that record. A new one is added every few seconds{clock ? <> (lately about every {(clock.msPerBlock / 1000).toFixed(1)} seconds)</> : null}, and each has a number.</dd>
          <dt>Gas</dt><dd>How the network measures the work a request takes, like minutes on a phone plan.</dd>
          <dt>GNOT</dt><dd>The coin that pays for that work. {TESTNET ? <>On {CHAIN_ID}, a test network, it is free from a faucet.</> : <>On {CHAIN_ID}, gno.land mainnet, it is the real coin; the onyx-1 test network has a free one.</>}</dd>
          <dt>Wallet (Adena)</dt><dd>A browser extension that holds your key and asks you before anything is signed.</dd>
        </dl>
        <p class="exits">
          Check it yourself: <a href={webURL(REALM)} target="_blank" rel="noopener">the world on gnoweb</a> ·{" "}
          <a href="https://github.com/duongnq2798/undercroft/tree/main/docs/measurements" target="_blank" rel="noopener">every measurement, with its transaction</a>
        </p>
      </section>
    </article>
  );
}

function Chapter({ title, say, children }: { title: string; say: ComponentChildren; children: ComponentChildren }) {
  return (
    <section class="chapter">
      <h3>{title}</h3>
      <p>{say}</p>
      {children}
    </section>
  );
}

function Term({ children }: { children: ComponentChildren }) {
  return <dfn class="term">{children}</dfn>;
}

// ---------- charts ----------

interface BarRow { label: string; value: number; hi?: boolean; href?: string; onPick?(): void }

/** Ranked horizontal bars. Labels and values are text; the bar only shows the size. */
function Bars({ rows, unit, plain }: { rows: BarRow[]; unit: string; plain?: boolean }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  const fmt = (v: number) => (plain ? n0(v) : mil(v));
  return (
    <ul class="bars" aria-label={`In ${unit}`}>
      {rows.map((r, i) => {
        const name = r.onPick ? <button type="button" class="room-link" onClick={r.onPick}>{r.label}</button>
          : r.href ? <a href={r.href} target="_blank" rel="noopener">{r.label}</a> : r.label;
        return (
          <li key={i} class={r.hi ? "hi" : undefined}>
            <span class="bar-label">{name}</span>
            <span class="bar-track" aria-hidden="true"><span class="bar" style={{ width: `${(r.value / max) * 100}%` }} /></span>
            <span class="bar-value">{fmt(r.value)}<span class="sr"> {unit}</span></span>
          </li>
        );
      })}
    </ul>
  );
}

/** The tour: one column per recorded transaction, in the order they were made. */
function TourChart({ rows, median, highlight }: { rows: TourRow[]; median: number; highlight: number }) {
  const [at, setAt] = useState<number | null>(null);
  const [box, W] = useWidth();
  const H = 220, padL = 34, padB = 22, padT = 12;
  const max = Math.ceil(Math.max(...rows.map((r) => r.gas)) / 5e6) * 5e6;
  const y = (g: number) => padT + (H - padT - padB) * (1 - g / max);
  const col = (W - padL) / rows.length;
  const bw = Math.min(22, col - 4);
  const ticks = Array.from({ length: max / 10e6 + 1 }, (_, i) => i * 10e6);
  const shown = rows.find((r) => r.step === at) ?? rows.find((r) => r.step === highlight)!;
  const every = col < 20 ? 2 : 1; // narrow screens number every other column
  return (
    <figure class="chart" ref={box}>
      <p class="readout" aria-hidden="true">
        <strong>Move {shown.step}:</strong> {actionWords(shown)} · <span class="v">{mil(shown.gas)} million gas</span>
      </p>
      <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`Gas used by each of the ${rows.length} moves of the tour`} onPointerLeave={() => setAt(null)}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={padL} x2={W} y1={y(t)} y2={y(t)} class="grid" />
            <text x={padL - 6} y={y(t) + 4} text-anchor="end" class="tick">{t / 1e6}M</text>
          </g>
        ))}
        {rows.map((r, i) => {
          const x = padL + i * col + (col - bw) / 2;
          const on = r.step === shown.step;
          return (
            <g key={r.step} class={"col" + (r.step === highlight ? " hi" : "") + (on ? " on" : "")} tabIndex={0} role="img"
              aria-label={`Move ${r.step}: ${actionWords(r)}, ${mil(r.gas)} million gas`}
              onPointerEnter={() => setAt(r.step)} onFocus={() => setAt(r.step)} onBlur={() => setAt(null)}>
              <rect x={padL + i * col} y={padT} width={col} height={H - padT - padB} class="hit" />
              <path class="bar" d={barPath(x, y(r.gas), bw, y(0))} />
              {(i % every === 0 || on) && <text x={x + bw / 2} y={H - 6} text-anchor="middle" class="tick">{r.step}</text>}
            </g>
          );
        })}
        <line x1={padL} x2={W} y1={y(median)} y2={y(median)} class="median" />
        <text x={W - 2} y={y(median) - 5} text-anchor="end" class="note">typical step, {mil(median)}M</text>
      </svg>
      <figcaption>Hover or tab through the columns to read each move. The tall one is a walk through several rooms in one transaction.</figcaption>
      <details class="as-table">
        <summary>Show as a table</summary>
        <table class="table">
          <thead><tr><th scope="col" class="num">#</th><th scope="col">Move</th><th scope="col" class="num">Gas</th><th scope="col">Receipt</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.step}><td class="num">{r.step}</td><td>{actionWords(r)}</td><td class="num">{n0(r.gas)}</td>
                <td><a href={receiptURL(r.hash, recorded.network)} target="_blank" rel="noopener">look it up</a></td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

/** Rooms on the map over time: a step for each room, at the block it was dug in. */
function RoomsOverTime({ rooms, clock, onRoom }: { rooms: Room[]; clock: Clock | null; onRoom(r: Room): void }) {
  const [at, setAt] = useState<number | null>(null);
  const [box, W] = useWidth();
  if (rooms.length === 0) return <p class="empty">No rooms have been dug yet.</p>;
  const H = 220, padL = 28, padR = 12, padB = 24, padT = 14;
  const h0 = rooms[0].height, h1 = Math.max(clock?.height ?? 0, rooms[rooms.length - 1].height + 1);
  const x = (h: number) => padL + (W - padL - padR) * ((h - h0) / Math.max(1, h1 - h0));
  const y = (k: number) => padT + (H - padT - padB) * (1 - k / rooms.length);
  let d = `M${x(h0)} ${y(0)}`;
  rooms.forEach((r, i) => { d += `H${x(r.height)}V${y(i + 1)}`; });
  d += `H${x(h1)}`;
  const shown = rooms.find((r) => r.id === at) ?? rooms[rooms.length - 1];
  const when = (h: number) => (clock ? agoText(h, clock) : `block ${n0(h)}`);
  // the rooms published together when the world opened (within ~100 blocks of the first),
  // and the ones added later, which are named on the chart
  const opening = rooms.filter((r) => r.height - h0 <= 100);
  const later = rooms.slice(opening.length);
  return (
    <figure class="chart" ref={box}>
      <p class="readout" aria-hidden="true">
        <strong>{shown.name}</strong>, by {shown.ownerHandle} · <span class="v">room {rooms.indexOf(shown) + 1} of {rooms.length}</span> · {when(shown.height)}
      </p>
      <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Rooms on the map over time" onPointerLeave={() => setAt(null)}>
        {[0, Math.round(rooms.length / 2), rooms.length].map((k) => (
          <g key={k}>
            <line x1={padL} x2={W - padR} y1={y(k)} y2={y(k)} class="grid" />
            <text x={padL - 6} y={y(k) + 4} text-anchor="end" class="tick">{k}</text>
          </g>
        ))}
        <path d={d} class="line" />
        {opening.length > 1 && (
          <text x={x(h0) + 14} y={y(opening.length) + 18} class="note">{opening.length} rooms {W < 520 ? "when it opened" : "published together when the world opened"}</text>
        )}
        {later.map((r, i) => {
          const k = opening.length + i + 1;
          // wide: beside its dot; narrow: from the left edge, where the line has not risen yet
          const narrow = W < 520;
          const right = !narrow && x(r.height) > W * 0.62;
          return (
            <text key={"l" + r.id} x={narrow ? padL + 22 : x(r.height) + (right ? -10 : 10)} y={y(k) - 10} text-anchor={right ? "end" : "start"} class="note">
              {r.name}{narrow ? "" : `, by ${r.ownerHandle}`}
            </text>
          );
        })}
        {rooms.map((r, i) => (
          <g key={r.id} class={"dot" + (r.id === shown.id ? " on" : "")} tabIndex={0} role="button"
            aria-label={`${r.name}, by ${r.ownerHandle}, room ${i + 1}, dug at block ${n0(r.height)}`}
            onPointerEnter={() => setAt(r.id)} onFocus={() => setAt(r.id)} onBlur={() => setAt(null)}
            onClick={() => onRoom(r)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onRoom(r))}>
            <circle cx={x(r.height)} cy={y(i + 1)} r="14" class="hit" />
            <circle cx={x(r.height)} cy={y(i + 1)} r="4" />
          </g>
        ))}
        <text x={padL} y={H - 6} class="tick">{when(h0)}</text>
        <text x={W - padR} y={H - 6} text-anchor="end" class="tick">now</text>
      </svg>
      <figcaption>Hover or tab to a dot to read it; pick one to find that room on the map.</figcaption>
      <details class="as-table">
        <summary>Show as a table</summary>
        <table class="table">
          <thead><tr><th scope="col">Room</th><th scope="col">Written by</th><th scope="col" class="num">Dug at block</th><th scope="col" class="num">Explorers</th></tr></thead>
          <tbody>
            {rooms.map((r) => (
              <tr key={r.id}><td>{r.name}</td><td>{r.ownerHandle}</td><td class="num">{n0(r.height)}</td><td class="num">{r.visitors}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

/** The chart's real width in CSS pixels, so its text is set at true size on any screen. */
function useWidth(fallback = 640): [preact.RefObject<HTMLElement | null>, number] {
  const ref = useRef<HTMLElement>(null);
  const [w, setW] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

/** A bar with a 4 px rounded top and a square foot on the baseline. */
function barPath(x: number, top: number, w: number, base: number): string {
  const r = Math.min(4, w / 2, (base - top) / 2);
  return `M${x} ${base}V${top + r}Q${x} ${top} ${x + r} ${top}H${x + w - r}Q${x + w} ${top} ${x + w} ${top + r}V${base}Z`;
}
