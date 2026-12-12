import type { ComponentChildren } from "preact";
import { useState } from "preact/hooks";
import type { Player, Room } from "../world.ts";
import type { Receipt as R } from "../chain/adena.ts";
import { Id } from "./bits.tsx";
import { frontier } from "./Survey.tsx";
import { CHAIN_ID, REALM, TESTNET, UGNOT_PER_BYTE, UGNOT_PER_GAS, WARDEN, otherNetHref, txURL, webURL } from "../chain/config.ts";
import { gasFor } from "../chain/adena.ts";
import measured from "../data/measured.json";

const gnot = (ugnot: number) => (ugnot / 1e6).toLocaleString("en", { maximumFractionDigits: 2 });
const mgas = (g: number) => (g / 1e6).toFixed(1) + "M";

export function Intro({ onClimb, onLook, busy, rooms, scene }: { onClimb(): void; onLook(): void; busy: boolean; rooms: number; scene?: ComponentChildren }) {
  const fee = gasFor("Go") * UGNOT_PER_GAS;
  const firstDeposit = measured.enterStorage * UGNOT_PER_BYTE;
  return (
    <section class="leaf intro" aria-labelledby="intro-title">
      {scene}
      <h2 id="intro-title">What's under the tavern?</h2>
      <p class="lead">
        A dungeon dug by strangers. Each of its <span class="count">{rooms || "…"}</span> rooms is a smart contract someone deployed on gno.land, and it can
        greet you, hand you a key, or refuse you at the door. Every step you take is a transaction.
      </p>
      <div class="actions">
        <button class="btn primary" onClick={onClimb} disabled={busy}>Climb down with Adena</button>
        <button class="btn" onClick={onLook}>Look around first</button>
      </div>
      <p class="cost">
        A step costs a {gnot(fee)} GNOT {TESTNET ? "testnet " : ""}fee. Steps measured {mgas(measured.move.min)}–{mgas(measured.move.max)} gas on {measured.network};
        your first visit also leaves a storage deposit of about {gnot(firstDeposit)} GNOT for your pack and log. {TESTNET ? "Testnet GNOT is free from the faucet." : <>This is gno.land mainnet; no GNOT? <a href={otherNetHref()}>Play the free copy on the onyx-1 testnet</a>.</>}
      </p>
    </section>
  );
}

export function Rules({ onClose }: { onClose(): void }) {
  return (
    <section class="leaf" aria-labelledby="rules-title">
      <h2 id="rules-title">What a room can and cannot do</h2>
      <p>A room is code someone else wrote. When you look, act or knock, the Undercroft calls that code and hands it a <em>Visit</em>, which stops working the moment the call returns.</p>
      <h3>With a Visit, a room can</h3>
      <ul>
        <li>read your handle, how often you came, and what you carry;</li>
        <li>give you items it defined itself, at most 10 at a time;</li>
        <li>take back its own items, or the one item you offered it with Use;</li>
        <li>say up to six lines, and refuse you at its door.</li>
      </ul>
      <h3>It cannot</h3>
      <ul>
        <li>mint another room's items, or take what you did not offer;</li>
        <li>keep the Visit for later: a stored Visit panics when used;</li>
        <li>call back into the Undercroft while it runs;</li>
        <li>trap you: Return takes you to the Trapdoor without running any room's code.</li>
      </ul>
      <h3>Where this is enforced</h3>
      <p>
        In the world realm, <a href={webURL(REALM, "$source&file=visit.gno")} target="_blank" rel="noopener">visit.gno</a>, on {CHAIN_ID}.
        The warden (<Id value={WARDEN} />) can seal a room that abuses visitors; sealing walks everyone inside back to the Trapdoor.
        Text in rooms is written by their authors and shown as plain field notes: no links, images or forms get through.
      </p>
      <button class="btn" onClick={onClose}>Back to the survey</button>
    </section>
  );
}

export function Pack({ player, busy, onUse }: { player: Player; busy: boolean; onUse(id: string): void }) {
  return (
    <section class="leaf" aria-labelledby="pack-title">
      <h2 id="pack-title">Pack</h2>
      {player.inventory.length === 0 ? (
        <p class="empty">Empty. Rooms hand out what they make: the Trapdoor gives every newcomer a lantern.</p>
      ) : (
        <ul class="pack">
          {player.inventory.map((s) => (
            <li key={s.id}>
              <span class="glyph" aria-hidden="true">{s.glyph ?? "?"}</span>
              <span><strong>{s.name ?? s.id}</strong> × {s.n}</span>
              <button class="btn quiet" disabled={busy} onClick={() => onUse(s.id)}>Use here</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function Log({ player, addr, busy, onRename }: { player: Player; addr: string; busy: boolean; onRename(h: string): void }) {
  const [name, setName] = useState("");
  return (
    <section class="leaf" aria-labelledby="log-title">
      <h2 id="log-title">Lantern log</h2>
      <p class="byline">{player.handle} · {player.seen.length} rooms surveyed · {player.steps} steps · <Id value={addr} /></p>
      <ol class="log" reversed>
        {player.journal.slice(0, 8).map((l, i) => <li key={i}>{l.replace(/`/g, "")}</li>)}
      </ol>
      <form class="do" onSubmit={(e) => { e.preventDefault(); if (name.trim().length >= 2) onRename(name.trim()); }}>
        <label class="sr" for="handle">New name</label>
        <input id="handle" value={name} onInput={(e) => setName(e.currentTarget.value)} placeholder="go by another name" maxLength={24} pattern="[A-Za-z0-9 .'\-]{2,24}" />
        <button class="btn" disabled={busy || name.trim().length < 2}>Rename</button>
      </form>
    </section>
  );
}

export function Receipt({ r }: { r: R }) {
  return (
    <div class="receipt">
      <dl>
        <dt>Recorded in block</dt>
        <dd>{r.height.toLocaleString("en")} on {CHAIN_ID}, seen {new Date().toLocaleTimeString()}</dd>
        <dt>Gas used</dt>
        <dd>{r.gasUsed.toLocaleString("en")} of {r.gasWanted.toLocaleString("en")}</dd>
        <dt>Transaction</dt>
        <dd><Id value={r.hash} /> <a href={txURL(r.hash)} target="_blank" rel="noopener">check it on the node</a></dd>
      </dl>
    </div>
  );
}

export function Dig({ rooms, cell, onCell, onName, addr, busy, onCarve, children }: {
  rooms: Room[]; cell: { x: number; y: number } | null; onCell(c: { x: number; y: number } | null): void; onName(name: string): void;
  addr: string | null; busy: boolean; onCarve(x: number, y: number, name: string, text: string): void; children: ComponentChildren;
}) {
  const cells = frontier(rooms).sort((a, b) => Math.abs(a.x) + Math.abs(a.y) - (Math.abs(b.x) + Math.abs(b.y)));
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const value = cell ? cell.x + "," + cell.y : "";
  return (
    <section class="leaf" aria-labelledby="dig-title">
      <h2 id="dig-title">Dig a room</h2>
      <p>New rooms must touch an existing one. Pick one of the {cells.length} free cells: a dotted square on the survey, or this list.</p>
      <label for="cell"><strong>Where</strong></label>
      <div class="do">
        <select id="cell" value={value} onChange={(e) => { const v = e.currentTarget.value; onCell(v ? { x: Number(v.split(",")[0]), y: Number(v.split(",")[1]) } : null); }}>
          <option value="">Choose a free cell…</option>
          {cells.map((c) => <option key={c.x + "," + c.y} value={c.x + "," + c.y}>({c.x}, {c.y})</option>)}
        </select>
      </div>

      <h3>Write a living room</h3>
      <p>A living room is a realm of your own: it greets people, answers a verb, hands out something it made. Fill this in and the page writes the Gno; you deploy it from your address with one signature.</p>
      {children}

      <h3>Or carve a chamber: one transaction, no code</h3>
      <form onSubmit={(e) => { e.preventDefault(); if (cell && name.trim() && text.trim()) onCarve(cell.x, cell.y, name.trim(), text.trim()); }}>
        <div class="do">
          <label class="sr" for="cname">Chamber name</label>
          <input id="cname" value={name} onInput={(e) => { setName(e.currentTarget.value); onName(e.currentTarget.value); }} placeholder="Name, up to 40 characters" maxLength={40} />
        </div>
        <div class="do">
          <label class="sr" for="ctext">What visitors read</label>
          <textarea id="ctext" value={text} onInput={(e) => setText(e.currentTarget.value)} rows={4} maxLength={700}
            placeholder="What a visitor reads when they walk in. Plain text, up to 700 characters." style={{ flex: "1 1 100%", minHeight: "6rem", padding: "0.5rem 0.75rem", border: "1px solid var(--line-strong)", borderRadius: "6px", background: "#fff" }} />
        </div>
        <div class="do">
          <button class="btn primary" disabled={busy || !addr || !cell || !name.trim() || !text.trim()}>Carve it</button>
          {!addr && <span class="exits">Climb down with Adena first.</span>}
        </div>
      </form>
      <p class="exits">Prefer the command line? The full template is in <a href={webURL(REALM.replace("/undercroft", "/undercroft/rooms/foundry"), "$source")} target="_blank" rel="noopener">the Brass Foundry's code</a>; deploy with <code>gnokey maketx addpkg</code>.</p>
    </section>
  );
}
