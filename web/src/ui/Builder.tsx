// Write a living room in the browser: a short form becomes a Gno realm, the
// page checks it against the digging rules, and Adena deploys it.
import type { ComponentChildren } from "preact";
import { useEffect, useMemo, useState } from "preact/hooks";
import { gnomod, LIMITS, pkgPath, preflight, previewText, roomSource, slugify, starter, validPkg, validVerb, type Check, type RoomDraft } from "../builder.ts";
import { pathExists } from "../chain/rpc.ts";
import { NET, webURL } from "../chain/config.ts";
import type { PkgFile, Receipt } from "../chain/adena.ts";
import type { Room, WorldInfo } from "../world.ts";
import { Untrusted } from "./bits.tsx";

export interface Deployed {
  receipt: Receipt;
  room: Room | null;
  path: string;
}

interface Props {
  rooms: Room[];
  world: WorldInfo | null;
  addr: string | null;
  handle: string;
  busy: boolean;
  cell: { x: number; y: number } | null;
  onName(name: string): void;
  onDeploy(pkg: string, path: string, files: PkgFile[]): Promise<Deployed | null>;
  onVisit(id: number): void;
  receiptView(r: Receipt): ComponentChildren;
}

// emoji from Unicode 11 or older, so Windows 10 and older phones draw them
const GLYPHS: [string, string][] = [["🏺", "jar"], ["🗝", "key"], ["🍄", "mushroom"], ["💎", "gem"], ["📜", "scroll"], ["🕯", "candle"], ["🧪", "flask"], ["🦴", "bone"], ["🔮", "orb"], ["🌿", "herb"]];

const itemSlug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 24) || "item";

export function Builder({ rooms, world, addr, handle, busy, cell, onName, onDeploy, onVisit, receiptView }: Props) {
  const seed = useMemo(() => starter(0, 0), []);
  const [d, setD] = useState(seed);
  const [pkgTouched, setPkgTouched] = useState(false);
  const [hasVerb, setHasVerb] = useState(true);
  const [hasItem, setHasItem] = useState(true);
  const [hand, setHand] = useState<string | null>(null);
  const [view, setView] = useState<"first" | "again">("first");
  const [taken, setTaken] = useState<boolean | null>(null);
  const [done, setDone] = useState<Deployed | null>(null);

  const x = cell?.x ?? 0, y = cell?.y ?? 0;
  const draft: RoomDraft = {
    ...d, x, y,
    verb: hasVerb ? d.verb : undefined,
    item: hasVerb && hasItem && d.item ? { ...d.item, slug: itemSlug(d.item.name) } : undefined,
  };
  const src = hand ?? (cell ? roomSource(draft) : "");
  const path = addr ? pkgPath(addr, d.pkg) : "";

  useEffect(() => onName(d.name), [d.name]);

  // is the package path still free? (paths are permanent on gno.land)
  useEffect(() => {
    setTaken(null);
    if (!addr || !validPkg(d.pkg)) return;
    const c = new AbortController();
    const t = setTimeout(() => pathExists(pkgPath(addr, d.pkg), c.signal).then(setTaken).catch(() => {}), 350);
    return () => { clearTimeout(t); c.abort(); };
  }, [addr, d.pkg, done]);

  const set = <K extends keyof RoomDraft>(k: K, v: RoomDraft[K]) => setD((o) => ({ ...o, [k]: v }));
  // Sub-fields merge into the latest draft, not the one this render saw: several
  // edits before a re-render (autofill, a quick script) must not undo each other.
  const setVerb = (p: Partial<NonNullable<RoomDraft["verb"]>>) => setD((o) => (o.verb ? { ...o, verb: { ...o.verb, ...p } } : o));
  const setItem = (p: Partial<NonNullable<RoomDraft["item"]>>) => setD((o) => (o.item ? { ...o, item: { ...o.item, ...p } } : o));
  const setName = (name: string) => setD((o) => ({ ...o, name, pkg: pkgTouched ? o.pkg : slugify(name) }));

  const checks: Check[] = [];
  if (!cell) checks.push({ ok: false, text: "Pick a free cell: a dotted square on the survey, or the list above." });
  if (hand === null) {
    if (hasVerb && !validVerb(d.verb!.word)) checks.push({ ok: false, text: "A verb is up to 24 lowercase letters, digits, spaces or '-'." });
    if (hasVerb && hasItem && !d.item!.name.trim()) checks.push({ ok: false, text: "The gift needs a name." });
  }
  if (cell) {
    checks.push(...preflight({
      addr, rooms, height: world?.height ?? null, maxRooms: world?.maxRoomsPerOwner ?? 4, cooldown: world?.digCooldown ?? 30,
      radius: world?.radius ?? 12, src, pkg: d.pkg, name: d.name, pathTaken: taken,
    }));
  }
  const ready = checks.every((c) => c.ok === true);

  async function deploy() {
    if (!addr || !ready) return;
    const files: PkgFile[] = [{ name: d.pkg + ".gno", body: src }, { name: "gnomod.toml", body: gnomod(path) }];
    const r = await onDeploy(d.pkg, path, files);
    if (r) setDone(r);
  }

  if (done) {
    return (
      <div class="dug" role="status">
        <p class="dug-title">{done.room ? <>Dug. <strong>{done.room.name}</strong> is room {done.room.id} at ({done.room.x}, {done.room.y}).</> : NET.approval
          ? <>Submitted. gno.land's package approver checks new code before it runs, usually within the hour; the survey shows your room once it is enabled.</>
          : <>Deployed. The survey will show it after its next refresh.</>}</p>
        <p class="exits">{NET.approval && !done.room ? "Its code waits on chain at" : "Its code is a realm of yours on chain now:"} <a href={webURL(done.path, "$source")} target="_blank" rel="noopener">{done.path.replace(/^gno\.land/, "")}</a></p>
        <div class="actions">
          {done.room && <button class="btn primary" onClick={() => onVisit(done.room!.id)}>Show it on the survey</button>}
          <button class="btn quiet" onClick={() => { setDone(null); setHand(null); }}>Write another</button>
        </div>
        {receiptView(done.receipt)}
      </div>
    );
  }

  const text = (k: "first" | "again", label: string) => (
    <div class="field">
      <label for={"b-" + k}>{label}</label>
      <textarea id={"b-" + k} rows={3} maxLength={LIMITS.text} value={d[k]} onInput={(e) => set(k, e.currentTarget.value)} aria-describedby="b-you" />
    </div>
  );

  return (
    <div class="builder">
      <fieldset disabled={hand !== null}>
        <legend class="sr">The room</legend>
        <div class="field">
          <label for="b-name">Name</label>
          <input id="b-name" value={d.name} maxLength={LIMITS.name} onInput={(e) => setName(e.currentTarget.value)} autocomplete="off" />
        </div>
        <div class="field">
          <label for="b-blurb">One line for the survey</label>
          <input id="b-blurb" value={d.blurb} maxLength={LIMITS.blurb} onInput={(e) => set("blurb", e.currentTarget.value)} autocomplete="off" />
        </div>
        {text("first", "What a visitor reads the first time")}
        {text("again", "What they read when they come back")}
        <p class="hint" id="b-you">Write <code>{"{you}"}</code> where the visitor's name goes. <code>_italic_</code> and <code>**bold**</code> work; links and pictures never do.</p>

        <label class="toggle"><input type="checkbox" checked={hasVerb} onChange={(e) => setHasVerb(e.currentTarget.checked)} /> Visitors can do something here</label>
        {hasVerb && (
          <div class="sub">
            <div class="field">
              <label for="b-verb">The verb</label>
              <input id="b-verb" value={d.verb!.word} maxLength={LIMITS.verb} onInput={(e) => setVerb({ word: e.currentTarget.value })} autocomplete="off" />
            </div>
            <div class="field">
              <label for="b-reply">What happens</label>
              <textarea id="b-reply" rows={2} maxLength={LIMITS.text} value={d.verb!.reply} onInput={(e) => setVerb({ reply: e.currentTarget.value })} />
            </div>
            <label class="toggle"><input type="checkbox" checked={hasItem} onChange={(e) => setHasItem(e.currentTarget.checked)} /> It hands over a gift, once to each visitor</label>
            {hasItem && (
              <div class="sub">
                <div class="row">
                  <div class="field grow">
                    <label for="b-item">Gift</label>
                    <input id="b-item" value={d.item!.name} maxLength={LIMITS.itemName} onInput={(e) => setItem({ name: e.currentTarget.value })} autocomplete="off" />
                  </div>
                  <div class="field">
                    <label for="b-glyph">Mark</label>
                    <select id="b-glyph" value={d.item!.glyph} onChange={(e) => setItem({ glyph: e.currentTarget.value })}>
                      {GLYPHS.map(([g, n]) => <option key={g} value={g}>{g} {n}</option>)}
                    </select>
                  </div>
                </div>
                <div class="field">
                  <label for="b-about">What it is</label>
                  <input id="b-about" value={d.item!.about} maxLength={LIMITS.blurb} onInput={(e) => setItem({ about: e.currentTarget.value })} autocomplete="off" />
                </div>
                <div class="field">
                  <label for="b-already">If they already have one</label>
                  <input id="b-already" value={d.item!.already} maxLength={LIMITS.blurb} onInput={(e) => setItem({ already: e.currentTarget.value })} autocomplete="off" />
                </div>
              </div>
            )}
          </div>
        )}
      </fieldset>

      <h4>What {handle} would read</h4>
      <div class="slip">
        <div class="slip-tabs" role="group" aria-label="Which visit">
          <button class={"chip" + (view === "first" ? " on" : "")} aria-pressed={view === "first"} onClick={() => setView("first")}>First visit</button>
          <button class={"chip" + (view === "again" ? " on" : "")} aria-pressed={view === "again"} onClick={() => setView("again")}>Coming back</button>
        </div>
        <p class="slip-name">{d.name || "Unnamed room"}</p>
        {hand !== null ? <p class="exits">The preview follows the form; your hand edits run as written.</p>
          : <Untrusted text={previewText(view === "first" ? d.first : d.again, handle)} />}
        {hand === null && draft.verb && (
          <p class="exits">Verb: <strong>{draft.verb.word}</strong>{draft.item && <>, gives <span aria-hidden="true">{draft.item.glyph}</span> {draft.item.name} once to each visitor</>}</p>
        )}
      </div>

      <div class="code-head">
        <h4 id="b-code-label">The realm it becomes{cell ? ` (${src.split("\n").length} lines of Gno)` : ""}</h4>
        {hand === null
          ? <button class="btn quiet" disabled={!cell} onClick={() => setHand(src)}>Edit the code</button>
          : <button class="btn quiet" onClick={() => setHand(null)}>Back to the form</button>}
      </div>
      <textarea class="code" aria-labelledby="b-code-label" readOnly={hand === null} spellcheck={false} rows={14}
        value={src || "Pick a free cell to see the code."} onInput={(e) => setHand(e.currentTarget.value)} />
      <p class="exits">Deployed to <code>{path ? path.replace(/^gno\.land/, "") : "/r/<your address>/" + d.pkg}</code>, with a <code>gnomod.toml</code>.{" "}
        <label for="b-pkg" class="inline">Package name</label>{" "}
        <input id="b-pkg" class="inline-input" value={d.pkg} maxLength={24} disabled={hand !== null} autocomplete="off" spellcheck={false}
          onInput={(e) => { setPkgTouched(true); set("pkg", e.currentTarget.value); }} />
      </p>

      <ul class="checks" aria-label="Before you sign">
        {checks.map((c) => (
          <li key={c.text} class={c.ok === true ? "ok" : c.ok === false ? "no" : "wait"}>
            <span aria-hidden="true">{c.ok === true ? "✓" : c.ok === false ? "✗" : "…"}</span>
            <span class="sr">{c.ok === true ? "Passes: " : c.ok === false ? "Fix: " : "Checking: "}</span>{c.text}
          </li>
        ))}
      </ul>
      <div class="actions">
        <button class="btn primary" disabled={busy || !ready} onClick={deploy}>Deploy {d.name.trim() || "the room"}</button>
      </div>
      <p class="cost">You sign one transaction in Adena, which shows the fee and the storage deposit first. The world checks the same rules again on chain.</p>
    </div>
  );
}
