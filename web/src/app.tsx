import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "preact/hooks";
import { Survey } from "./ui/Survey.tsx";
import { Id, Problem, Untrusted } from "./ui/bits.tsx";
import { Intro, Rules, Pack, Log, Receipt as ReceiptView, Dig } from "./ui/leaves.tsx";
import type { Deployed } from "./ui/Builder.tsx";
import { fetchLedger, fetchMap, fetchPlayer, fetchPreview, fetchRecent, fetchRoom, fetchWorld, type Happening, type Ledger, type Player, type Room, type RoomDetail, type WorldInfo } from "./world.ts";
import { Explorers, FieldLog } from "./ui/lately.tsx";
import { Descent } from "./ui/Descent.tsx";
import { Cabinet } from "./ui/Cabinet.tsx";
import { Loot, type Find } from "./ui/Loot.tsx";
import { gained } from "./look.ts";
import { progress, quest, roomsWithCode, treasures } from "./treasure.ts";
import { othersByRoom, type Clock } from "./story.ts";
import { blockClock, retry } from "./chain/rpc.ts";
import { heroHidden, showHero } from "./hero.ts";
import { Closing, Hero } from "./ui/Hero.tsx";
import { DemoDialog } from "./ui/Demo.tsx";
import { DEMO } from "./demo.ts";
import { RoomArt, RoomSketch } from "./ui/RoomArt.tsx";
import { ItemMark } from "./ui/ItemMark.tsx";
import { roomArt, COLUMN_SIZES } from "./art.ts";
import { compress, dirFromKey, dirName, index, MAX_WALK, plot, trace, DELTA, key, type Dir } from "./route.ts";
import { splitScene } from "./md.ts";
import * as wallet from "./chain/adena.ts";
import { CHAIN_ID, NET, REALM, otherNetHref, webURL } from "./chain/config.ts";

type Phase = "idle" | "wallet" | "loading";
interface Trouble { title: string; body: string; raw?: string; fix?: "switch" | "install" }

/** Work that can wait until the survey is drawn and the browser has a free moment. */
const whenIdle = (f: () => unknown) =>
  "requestIdleCallback" in window ? requestIdleCallback(() => f(), { timeout: 2000 }) : setTimeout(f, 200);

export function App() {
  const [rooms, setRooms] = useState<Room[] | null>(null);
  const [world, setWorld] = useState<WorldInfo | null>(null);
  const [mapTrouble, setMapTrouble] = useState<Trouble | null>(null);
  const [addr, setAddr] = useState<string | null>(null);
  const [player, setPlayer] = useState<Player | null>(null);
  const [mode, setMode] = useState<"intro" | "ghost" | "play">("intro");
  const [selected, setSelected] = useState<number | null>(null);
  const [preview, setPreview] = useState<{ id: number; text: string; detail: RoomDetail } | null>(null);
  const [here, setHere] = useState<RoomDetail | null>(null);
  const [draft, setDraft] = useState<Dir[]>([]);
  const [phase, setPhase] = useState<Phase>("idle");
  const [status, setStatus] = useState("");
  const [scene, setScene] = useState("");
  const [receipt, setReceipt] = useState<wallet.Receipt | null>(null);
  const [trouble, setTrouble] = useState<Trouble | null>(null);
  const [fresh, setFresh] = useState<{ ids: number[]; dir: Dir | null; nonce: number }>({ ids: [], dir: null, nonce: 0 });
  const [page, setPage] = useState(location.hash);
  // "Look around first" takes the visitor (and keyboard focus) to the survey, where the next pick is
  const [looked, setLooked] = useState(false);
  const [watching, setWatching] = useState(false);
  const surveyRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!looked) return;
    setLooked(false);
    surveyRef.current?.focus({ preventScroll: true });
    surveyRef.current?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }, [looked]);
  // a returning explorer is checked for once; until that settles the hero stays hidden
  const [checking, setChecking] = useState(() => { try { return localStorage.getItem("undercroft.climbed") === "1"; } catch { return false; } });
  const [cell, setCell] = useState<{ x: number; y: number } | null>(null); // where the Dig page will dig
  const [planName, setPlanName] = useState("");
  // the room builder is loaded only when someone opens the Dig page
  const [builder, setBuilder] = useState<typeof import("./ui/Builder.tsx") | null>(null);
  useEffect(() => {
    if (page === "#dig" && !builder) import("./ui/Builder.tsx").then((m) => setBuilder(m)).catch(() => {});
  }, [page]);
  // the numbers page is loaded only when someone opens it
  const [numbers, setNumbers] = useState<typeof import("./ui/Numbers.tsx") | null>(null);
  useEffect(() => {
    if (page === "#numbers" && !numbers) import("./ui/Numbers.tsx").then((m) => setNumbers(m)).catch(() => {});
  }, [page]);
  // the model view (isometric) and the room vignettes: loaded when someone opens the model, or plays
  const [view, setView] = useState<"plan" | "model">("plan");
  const [model, setModel] = useState<typeof import("./ui/Model.tsx") | null>(null);
  useEffect(() => {
    if ((view === "model" || mode === "play") && !model) import("./ui/Model.tsx").then((m) => setModel(m)).catch(() => {});
  }, [view, mode]);
  const sceneHeading = useRef<HTMLHeadingElement>(null);
  // the world's own diary, the explorers ledger, and where each explorer stands
  const [recent, setRecent] = useState<Happening[] | null>(null);
  const [ledger, setLedger] = useState<Ledger | null>(null);
  const [people, setPeople] = useState<{ address: string; handle: string; at: number }[]>([]);
  const [clock, setClock] = useState<Clock | null>(null);
  const [lifeTrouble, setLifeTrouble] = useState(false);
  // every room that runs code, asked for what it can make (the treasure cabinet)
  const [details, setDetails] = useState<RoomDetail[] | null>(null);
  // a move signed and waiting for its block (the gnome waits at that door), and what the last one found
  const [going, setGoing] = useState<Dir | null>(null);
  const [finds, setFinds] = useState<Find[] | null>(null);

  const grid = useMemo(() => index(rooms ?? []), [rooms]);
  const visited = useMemo(() => new Set((player?.seen ?? []).map(([id]) => id)), [player]);
  const hereRoom = rooms?.find((r) => r.id === player?.at) ?? null;
  const routeRooms = hereRoom ? trace(grid, hereRoom, draft) : [];

  // switched to the right chain inside Adena: the "wrong network" notice is no longer true
  useEffect(() => {
    wallet.whenAdena().then((ok) => ok && wallet.onNetworkChange((chain) => chain === CHAIN_ID && setTrouble((t) => (t?.fix === "switch" ? null : t))));
  }, []);

  useEffect(() => {
    const on = () => setPage(location.hash);
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);

  const loadMap = useCallback(async () => {
    try {
      const [m, w] = await retry(() => Promise.all([fetchMap(), fetchWorld()]));
      setRooms(m);
      setWorld(w);
      setMapTrouble(null);
    } catch (e) {
      setMapTrouble({ title: "The survey could not be read.", body: "The gno.land node did not answer in time. It is usually back within a minute.", raw: String((e as Error).message) });
    }
  }, []);

  const loadLife = useCallback(async () => {
    try {
      const [r, l] = await retry(() => Promise.all([fetchRecent(), fetchLedger()]));
      setRecent(r);
      setLedger(l);
      setLifeTrouble(false);
      const ps = await Promise.all(l.explorers.map((x) => fetchPlayer(x.address).catch(() => null)));
      setPeople(ps.filter((p): p is Player => !!p).map((p) => ({ address: p.address, handle: p.handle, at: p.at })));
    } catch {
      setLifeTrouble(true);
    }
    blockClock().then(setClock).catch(() => {});
  }, []);

  useEffect(() => {
    if (!rooms) return;
    let live = true;
    whenIdle(() => Promise.all(roomsWithCode(rooms).map((r) => fetchRoom(r.id).catch(() => null)))
      .then((ds) => live && setDetails(ds.filter((d): d is RoomDetail => !!d))));
    return () => { live = false; };
  }, [rooms]);
  // development only: look at the game as an existing explorer (?as=<address>), read-only, nothing is signed
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const as = new URLSearchParams(location.search).get("as");
    if (as) refreshPlayer(as).then(async (p) => {
      if (!p) return;
      setAddr(as); setMode("play"); setScene(p.scene);
      // &find=1: show the find card for the last thing in this explorer's pack, as the chain describes it
      const g = p.inventory[p.inventory.length - 1];
      if (new URLSearchParams(location.search).has("find") && g?.room !== undefined) {
        const d = await fetchRoom(g.room);
        const it = d.items.find((x) => x.id === g.id);
        setFinds([{ id: g.id, name: g.name ?? "", glyph: g.glyph ?? "◆", n: 1, about: it?.about ?? "", room: d.name, made: it?.minted ?? null }]);
      }
    });
  }, []);
  // the whole page is the rock the Undercroft is dug into (index.html sets html.below before first paint);
  // in play the survey is still lit only where you have been (Survey's dark prop)
  const found = useMemo(() => (details ? treasures(details, player) : null), [details, player]);
  const vaultQuest = useMemo(() => (rooms ? quest(rooms, player) : null), [rooms, player]);
  const mine = useMemo(() => (player && rooms && found ? progress(player, rooms, found) : null), [player, rooms, found]);

  useEffect(() => {
    // the survey first; the diary and the explorers once it is drawn
    loadMap().then(() => whenIdle(loadLife));
    // other people dig and walk too: refresh while the tab is open
    const t = setInterval(() => document.visibilityState === "visible" && (loadMap(), loadLife()), 30_000);
    return () => clearInterval(t);
  }, [loadMap, loadLife]);
  const others = useMemo(() => othersByRoom(people, addr), [people, addr]);
  // the survey key; under the sheet and above the list of numbered rooms, so neither moves it
  const legend = (
    <ul class="legend">
      <li><svg viewBox="0 0 20 20"><rect x="2" y="2" width="16" height="16" fill="none" stroke="var(--ink)" stroke-width="2" /><rect x="5" y="5" width="10" height="10" fill="none" stroke="var(--ink)" stroke-width="0.8" /></svg>Surveyed</li>
      <li><svg viewBox="0 0 20 20"><rect x="2" y="2" width="16" height="16" fill="none" stroke="var(--pencil)" stroke-width="1.2" stroke-dasharray="4 2" /></svg>Not visited</li>
      <li><svg viewBox="0 0 20 20"><rect x="4" y="4" width="12" height="12" fill="none" stroke="var(--pencil)" stroke-width="1.2" stroke-dasharray="1 3" stroke-linecap="round" /></svg>Free to dig</li>
      <li><svg viewBox="0 0 20 20"><path d="M3 3L17 17M17 3L3 17" stroke="var(--seal)" stroke-width="2.4" /></svg>Sealed</li>
      {others.size > 0 && <li><svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="7" fill="#1f5f8b" stroke="var(--ink)" stroke-width="1.4" /><text x="10" y="13.4" text-anchor="middle" font-size="9.5" font-family="var(--notes)" font-weight="700" fill="#fff">T</text></svg>Explorer standing there</li>}
    </ul>
  );

  // the room you stand in: verbs and items for the action bar
  useEffect(() => {
    if (player == null) return;
    const c = new AbortController();
    fetchRoom(player.at, c.signal).then(setHere).catch(() => setHere(null));
    return () => c.abort();
  }, [player?.at, player?.steps]);

  // a room picked on the sheet: what a passer-by would read there
  useEffect(() => {
    if (selected == null) return setPreview(null);
    const c = new AbortController();
    Promise.all([fetchPreview(selected, c.signal), fetchRoom(selected, c.signal)])
      .then(([text, detail]) => setPreview({ id: selected, text, detail }))
      .catch(() => {});
    return () => c.abort();
  }, [selected]);

  const refreshPlayer = useCallback(async (a: string) => {
    const p = await fetchPlayer(a);
    setPlayer(p);
    return p;
  }, []);

  function walletTrouble(e: unknown): Trouble {
    if (e instanceof wallet.WalletError) {
      const p = e.problem;
      if (p.kind === "missing") return { title: "Adena isn't installed.", body: "Install the Adena wallet extension to walk. You can still read every room as a ghost.", fix: "install" };
      if (p.kind === "rejected") return { title: "Nothing was signed.", body: "Adena closed without signing, so nothing happened on chain. Try again when you are ready." };
      if (p.kind === "locked") return { title: "Adena is locked.", body: "Unlock Adena, then try again." };
      if (p.kind === "network") return { title: `Adena is on ${p.current}.`, body: `The Undercroft lives on ${CHAIN_ID}. Switch Adena's network to walk.`, fix: "switch" };
      return { title: "The transaction did not go through.", body: p.message, raw: p.raw };
    }
    return { title: "Something went wrong.", body: String((e as Error)?.message ?? e) };
  }

  // a returning explorer whose wallet is already connected goes straight back
  // to where they stand; nothing is signed for this
  useEffect(() => {
    if (!checking) return;
    wallet.whenAdena().then((ok) => (ok ? wallet.account() : Promise.reject())).then(async (a) => {
      const p = await refreshPlayer(a);
      if (!p) return;
      setAddr(a);
      setScene(p.scene);
      setMode("play");
    }).catch(() => {}).finally(() => setChecking(false));
  }, []);

  // index.html hid the hero before first paint for the other pages and for a returning explorer;
  // keep <html class="no-hero"> in step from here on, before each paint
  useLayoutEffect(() => {
    document.documentElement.classList.toggle("no-hero", heroHidden(mode, page, checking));
  }, [mode, page, checking]);

  async function climb() {
    setTrouble(null);
    setPhase("wallet");
    setStatus("Connecting to Adena…");
    try {
      const a = await wallet.connect();
      setAddr(a);
      localStorage.setItem("undercroft.climbed", "1");
      const p = await refreshPlayer(a);
      setMode("play");
      setSelected(null);
      if (p) {
        setScene(p.scene);
        setStatus("");
        setPhase("idle");
      } else {
        await send("Enter", [], { steps: 1, label: "Sign in Adena to climb down. You land with the next block." });
      }
    } catch (e) {
      setTrouble(walletTrouble(e));
      setPhase("idle");
      setStatus("");
    }
  }

  async function switchNet() {
    try {
      await wallet.switchNetwork();
      setTrouble(null);
      await climb();
    } catch (e) {
      setTrouble(walletTrouble(e));
    }
  }

  /** Every write goes through here: sign, wait for the block, show the receipt. */
  async function send(func: string, args: string[], opt: { steps?: number; dir?: Dir | null; door?: Dir; label: string }) {
    if (!addr && func !== "Enter") return;
    const who = addr ?? (await wallet.account());
    const before = new Set(visited);
    const pack = player?.inventory;
    setTrouble(null);
    setFinds(null);
    setGoing(opt.door ?? opt.dir ?? null);
    setPhase("wallet");
    setStatus(opt.label);
    try {
      const r = await wallet.call(who, func, args, opt.steps ?? 1);
      setReceipt(r);
      if (r.result) setScene(r.result);
      setStatus("");
      setDraft([]);
      setSelected(null);
      if (func === "Carve") setCell(null);
      const [p] = await Promise.all([refreshPlayer(who), loadMap()]);
      loadLife();
      if (p) {
        const now = p.seen.map(([id]) => id).filter((id) => !before.has(id));
        if (now.length) setFresh((f) => ({ ids: now, dir: opt.dir ?? null, nonce: f.nonce + 1 }));
        if (!r.result) setScene(p.scene);
        const got = gained(pack, p.inventory);
        if (got.length) {
          // what the chain says about each find, read after the block that made it
          const rooms = await Promise.all(got.map((g) => (g.room !== undefined ? fetchRoom(g.room).catch(() => null) : Promise.resolve(null))));
          setFinds(got.map((g, i) => {
            const it = rooms[i]?.items.find((x) => x.id === g.id);
            return { id: g.id, name: g.name ?? it?.name ?? "something", glyph: g.glyph || it?.glyph || "◆", n: g.n, about: it?.about ?? "", room: rooms[i]?.name ?? "a room", made: it?.minted ?? null };
          }));
        }
      }
      sceneHeading.current?.focus();
    } catch (e) {
      setTrouble(walletTrouble(e));
      setStatus("");
    } finally {
      setPhase("idle");
      setGoing(null);
    }
  }

  /** Deploy a room realm written on the Dig page; the world digs it in from its init. */
  async function deployRoom(pkg: string, path: string, files: wallet.PkgFile[]): Promise<Deployed | null> {
    if (!addr) return null;
    setTrouble(null);
    setPhase("wallet");
    setStatus(NET.approval
      ? "Sign the deploy in Adena. gno.land checks new code before it runs: your room is dug once it is approved, usually within the hour."
      : "Sign the deploy in Adena. Your room is dug with the next block.");
    try {
      const receipt = await wallet.deploy(addr, pkg, path, files);
      setStatus("");
      // the node we read from can trail the block by several seconds (seen on onyx-1
      // with Adena): keep looking for about 18 s before leaving it to the next refresh.
      // On mainnet the package is parked until approved, so there is nothing to wait for.
      let m = await fetchMap(), room = m.find((r) => r.path === path) ?? null;
      for (let i = 0; !room && !NET.approval && i < 12; i++) {
        await new Promise((ok) => setTimeout(ok, 1500));
        m = await fetchMap();
        room = m.find((r) => r.path === path) ?? null;
      }
      setRooms(m);
      if (room) {
        setCell(null);
        setFresh((f) => ({ ids: [room.id], dir: null, nonce: f.nonce + 1 }));
      }
      return { receipt, room, path };
    } catch (e) {
      setTrouble(walletTrouble(e));
      setStatus("");
      return null;
    } finally {
      setPhase("idle");
    }
  }

  const busy = phase !== "idle";
  const step = (d: Dir) => send("Go", [d], { dir: d, label: `Sign the step ${dirName(d)} in Adena. It lands with the next block.` });
  const pace = () => {
    if (!draft.length || busy) return;
    const target = routeRooms[routeRooms.length - 1];
    send("Walk", [compress(draft)], {
      steps: draft.length,
      dir: draft[draft.length - 1],
      door: draft[0],
      label: `Sign the route (${draft.length} ${draft.length === 1 ? "step" : "steps"} to ${target?.name ?? "the end"}) in Adena.`,
    });
  };

  /** A room named in the diary or a table: pick it on the survey and bring the survey into view. */
  function show(r: Room) {
    if (page !== "") location.hash = "";
    pick(r);
    document.querySelector(".sheet")?.scrollIntoView({ block: "nearest" });
  }

  function pick(r: Room) {
    if (mode === "play" && hereRoom) {
      setSelected(r.id);
      if (r.id === hereRoom.id) return setDraft([]);
      const p = plot(grid, hereRoom, r);
      if (!p) {
        setDraft([]);
        setStatus(`No open way to ${r.name} from here.`);
      } else if (p.length > MAX_WALK) {
        setDraft(p.slice(0, MAX_WALK));
        setStatus(`${r.name} is ${p.length} steps away; a walk covers ${MAX_WALK}. Plotted the first ${MAX_WALK}.`);
      } else {
        setDraft(p);
        setStatus("");
      }
    } else {
      setSelected(r.id === selected ? null : r.id);
    }
  }

  // keyboard plotting: arrows / WASD extend the route, Enter paces, Esc clears
  useEffect(() => {
    if (mode !== "play") return;
    const on = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select, [contenteditable]") || e.metaKey || e.ctrlKey || e.altKey) return;
      const d = dirFromKey(e.key);
      if (d && hereRoom) {
        e.preventDefault();
        const end = routeRooms[routeRooms.length - 1] ?? hereRoom;
        const [dx, dy] = DELTA[d];
        const next = grid.get(key(end.x + dx, end.y + dy));
        if (!next) return setStatus(`Solid rock to the ${dirName(d)} of ${end.name}. Nobody has dug there yet.`);
        if (next.kind === "sealed") return setStatus(`${next.name} is sealed by the warden.`);
        if (draft.length >= MAX_WALK) return setStatus(`A walk covers at most ${MAX_WALK} steps.`);
        setDraft([...draft, d]);
        setStatus("");
      } else if (e.key === "Backspace" && draft.length) {
        e.preventDefault();
        setDraft(draft.slice(0, -1));
      } else if (e.key === "Enter" && draft.length && !t.closest("button, a, [role=button]")) {
        e.preventDefault();
        pace();
      } else if (e.key === "Escape") {
        setDraft([]);
        setSelected(null);
      }
    };
    addEventListener("keydown", on);
    return () => removeEventListener("keydown", on);
  });

  const parts = splitScene(scene);
  const refused = scene && !parts.title;
  // the scene arrives with the transaction, the explorer's position a moment later:
  // credit the room the scene is titled with, so the byline never names the last room's author
  const titled = parts.title && hereRoom?.name !== parts.title ? rooms?.find((r) => r.name === parts.title) : undefined;
  const byRoom = titled ?? hereRoom;
  const author = byRoom && (
    <p class="byline">
      {byRoom.kind === "house" ? "The Undercroft's own room" : byRoom.kind === "chamber" ? "Carved by " : "Written by "}
      {byRoom.kind !== "house" && <strong>{byRoom.ownerHandle}</strong>}
      {byRoom.kind === "living" && <> · <a href={webURL(byRoom.path, "$source")} target="_blank" rel="noopener">read its code</a></>}
    </p>
  );

  return (
    <>
      <nav class="proof" aria-label="Where this runs">
        <span class="wide">Every room below is a realm on gno.land {CHAIN_ID}, deployed by whoever dug it.</span>
        <span class="narrow">Live on gno.land {CHAIN_ID}</span>
        <a href={webURL(REALM, "$source")} target="_blank" rel="noopener">Source</a>
        <a href="#numbers">What the numbers say</a>
        <a href="#rules">What rooms can do</a>
      </nav>
      <header class="top">
        <h1 class="site">
          <a class="mark" href="#" onClick={() => setPage("")}>
            <svg class="mark-icon" viewBox="0 0 32 32" aria-hidden="true"><path d="M7 11 L12 4 H29 L25 11 Z" fill="#b98d55" stroke="#17211d" stroke-width="1.2" stroke-linejoin="round" /><rect x="7" y="11" width="18" height="15" fill="#e3a03a" /><path d="M13 11 V26 M19 11 V26 M13 15.5 H19 M13 20.5 H19" stroke="#5b4220" stroke-width="1.8" /><rect x="7" y="11" width="18" height="15" fill="none" stroke="#f3f5ef" stroke-width="2" /></svg>
            <b>Undercroft</b>
            <span>under the Gnome Tavern</span>
          </a>
        </h1>
        <div class="who">
          {addr ? (
            <a href={webURL(REALM, ":player/" + addr)} target="_blank" rel="noopener" title={addr}>
              {player?.handle ?? "You"}
            </a>
          ) : mode === "ghost" && !showHero(mode, page) ? (
            <button class="btn" onClick={climb} disabled={busy}>Climb down</button>
          ) : null}
        </div>
      </header>

      {showHero(mode, page) && (
        <Hero rooms={rooms} height={world?.height ?? null} chain={CHAIN_ID} mode={mode === "ghost" ? "ghost" : "intro"}
          busy={busy} onClimb={climb} onLook={() => { setMode("ghost"); setLooked(true); }} onWatch={() => setWatching(true)} />
      )}

      <main class={"page" + (mode === "intro" && page === "" ? " intro-first" : "") + (page === "#numbers" ? " story" : "")}>
        <section class="sheet-wrap" aria-label="The survey" tabIndex={-1} ref={surveyRef}>
          {rooms && page !== "#dig" && (
            <div class="views" role="group" aria-label="How to show the Undercroft">
              <button type="button" class="btn quiet" aria-pressed={view === "plan" ? "true" : "false"} onClick={() => setView("plan")}>Plan</button>
              <button type="button" class="btn quiet" aria-pressed={view === "model" ? "true" : "false"} onClick={() => setView("model")}>Model</button>
            </div>
          )}
          {rooms && view === "model" && page !== "#dig" ? (
            model ? (
              <div class="sheet model-sheet">
                <model.Model rooms={rooms} details={details} visited={visited} here={mode === "play" ? player?.at ?? null : null} selected={selected}
                  others={others} dark={mode === "play"} me={mode === "play" ? player?.handle ?? null : null} onPick={pick} />
              </div>
            ) : <div class="sheet skeleton" aria-hidden="true" />
          ) : rooms ? (
            <Survey rooms={rooms} visited={visited} here={mode === "play" ? player?.at ?? null : null} selected={selected}
              route={routeRooms} fresh={fresh} onPick={pick} others={others}
              stats={world && { explorers: world.players, height: world.height }}
              plan={page === "#dig" && cell && !grid.has(key(cell.x, cell.y)) ? { ...cell, name: planName } : null}
              onPlan={page === "#dig" ? (x, y) => setCell({ x, y }) : undefined}
              dark={mode === "play" && page !== "#dig"} walking={phase === "wallet" ? going : null} me={player?.handle}>
            {legend}
            </Survey>
          ) : (
            <>
              <div class="sheet skeleton reading">
                {!mapTrouble && <p class="reading-note" role="status">Reading the survey from gno.land {CHAIN_ID}…</p>}
              </div>
              {legend}
            </>
          )}
          {mapTrouble && (
            <Problem title={mapTrouble.title} raw={mapTrouble.raw}>
              <p>{mapTrouble.body}</p>
              <button type="button" class="btn primary" onClick={() => { setMapTrouble(null); loadMap(); }}>Try again</button>
            </Problem>
          )}
        </section>

        <div class="book">
          {page === "#rules" ? (
            <Rules onClose={() => (location.hash = "")} />
          ) : page === "#numbers" ? (
            numbers ? <numbers.Numbers rooms={rooms} world={world} ledger={ledger} clock={clock} onRoom={show} />
              : <div class="skeleton builder-wait" aria-hidden="true" />
          ) : page === "#dig" ? (
            <Dig rooms={rooms ?? []} cell={cell} onCell={setCell} onName={setPlanName} addr={addr} busy={busy}
              onCarve={(x, y, name, text) => send("Carve", [String(x), String(y), name, text], { label: "Sign the chamber in Adena. It is carved with the next block." })}>
              {builder ? <builder.Builder rooms={rooms ?? []} world={world} addr={addr} handle={player?.handle ?? "a visitor"} busy={busy} cell={cell}
                onName={setPlanName} onDeploy={deployRoom} receiptView={(r) => <ReceiptView r={r} />}
                onVisit={(id) => { setSelected(id); location.hash = ""; }} /> : <div class="skeleton builder-wait" aria-hidden="true" />}
              <p class={"status" + (busy ? " busy" : "")} role="status" aria-live="polite">{status}</p>
            </Dig>
          ) : mode === "intro" ? (
            <Intro rooms={rooms?.length ?? 0}
              scene={busy ? <Descent rooms={rooms} others={others} going={busy} /> : undefined} />
          ) : null}

          {trouble && (
            <Problem title={trouble.title} raw={trouble.raw}>
              <p>{trouble.body}</p>
              {trouble.fix === "switch" && <button class="btn primary" onClick={switchNet}>Switch Adena to {CHAIN_ID}</button>}
              {trouble.fix === "install" && <a class="btn" href="https://www.adena.app/" target="_blank" rel="noopener">Get Adena</a>}
            </Problem>
          )}

          {mode === "play" && page !== "#rules" && (
            <section class="leaf" aria-labelledby="scene-title">
              <header>
                <h2 id="scene-title" tabIndex={-1} ref={sceneHeading}>{refused ? hereRoom?.name ?? "The Undercroft" : parts.title || hereRoom?.name || "The Trapdoor"}</h2>
              </header>
              {author}
              {hereRoom && (
                <div class={"arrival" + (roomArt(hereRoom.path) ? " painted" : "")} aria-hidden="true">
                  <RoomArt path={hereRoom.path} class="arrival-art" sizes={COLUMN_SIZES}
                    fallback={model && <model.Vignette r={hereRoom} d={here} rooms={rooms ?? []} people={others.get(hereRoom.id) ?? []} me={player?.handle ?? null} />} />
                </div>
              )}
              {draft.length > 0 && (
                <div class="route">
                  <p>Plotted <strong>{draft.length} {draft.length === 1 ? "step" : "steps"}</strong> to {routeRooms[routeRooms.length - 1]?.name}: <code>{compress(draft)}</code>. A door on the way may still refuse you.</p>
                  <button class="btn primary" disabled={busy} onClick={pace}>Pace {draft.length} {draft.length === 1 ? "step" : "steps"}</button>
                  <button class="btn quiet" disabled={busy} onClick={() => setDraft([])}>Clear</button>
                </div>
              )}

              {scene ? <Untrusted text={refused ? scene : parts.body} /> : <p class="empty">Your survey is blank. Step through the hatch.</p>}
              {parts.exits && <p class="exits">Ways on: {parts.exits}</p>}

              <div class="moves">
                <div class="compass" role="group" aria-label="Step one room">
                  {(["n", "w", "e", "s"] as Dir[]).map((d) => (
                    <button key={d} class={"btn " + d} disabled={busy} onClick={() => step(d)} aria-label={`Step ${dirName(d)} (${d.toUpperCase()})`}>{d.toUpperCase()}</button>
                  ))}
                  <button class="btn home" disabled={busy || player?.at === 0} onClick={() => send("Return", [], { label: "Sign in Adena to climb back to the Trapdoor." })} title="Back to the Trapdoor (runs no room code)" aria-label="Return to the Trapdoor">⌂</button>
                </div>
                <div>
                  {here && here.verbs.length > 0 && (
                    <div class="verbs" role="group" aria-label="Things to try here">
                      {here.verbs.map((v) => (
                        <button key={v} class="btn" disabled={busy} onClick={() => send("Do", [v, ""], { label: `Sign “${v}” in Adena.` })}>{v}</button>
                      ))}
                    </div>
                  )}
                  {here?.acts && <DoForm busy={busy} onDo={(v, a) => send("Do", [v, a], { label: `Sign “${v}” in Adena.` })} />}
                </div>
              </div>

              <p class={"status" + (busy ? " busy" : "")} role="status" aria-live="polite">{page === "#dig" ? "" : status}</p>
              {receipt && <ReceiptView r={receipt} />}
            </section>
          )}

          {mode === "ghost" && !preview && page === "" && (
            <section class="leaf">
              <h2>Looking around</h2>
              <p>Pick any room on the survey to read what a passer-by sees there, who wrote it, and its code. Nothing is signed while you look.</p>
              <p class={"status" + (busy ? " busy" : "")} role="status" aria-live="polite">{status}</p>
            </section>
          )}

          {preview && (mode === "ghost" || (mode === "play" && preview.id !== player?.at)) && page !== "#rules" && (
            <RoomLeaf p={preview} onClose={() => setSelected(null)} />
          )}

          {mode === "play" && player && page !== "#numbers" && (
            <>
              <Pack player={player} busy={busy} onUse={(id) => send("Use", [id], { label: "Sign in Adena to offer it to the room." })} />
              <Log player={player} addr={addr!} onRename={(h) => send("SetHandle", [h], { label: `Sign in Adena to be known as ${h}.` })} busy={busy} />
            </>
          )}

          {page === "" && (
            lifeTrouble && !recent ? (
              <Problem title="The diary could not be read."><p>The gno.land node did not answer. The survey above is still live; the diary tries again in 30 seconds.</p></Problem>
            ) : (
              <>
                <FieldLog events={recent} rooms={rooms ?? []} clock={clock} onRoom={show} />
                <Explorers ledger={ledger} me={addr} />
              </>
            )
          )}
          {(page === "" || (mode === "play" && page !== "#numbers" && page !== "#rules" && page !== "#dig")) && (
            <Cabinet items={found} quest={vaultQuest} mine={mine} onRoom={show} />
          )}
        </div>
      </main>
      {finds && finds.length > 0 && <Loot finds={finds} onClose={() => { setFinds(null); sceneHeading.current?.focus(); }} />}

      {showHero(mode, page) && <Closing busy={busy} onClimb={climb} />}

      <footer class="foot">
        <div class="foot-grid">
          <section aria-labelledby="f-about">
            <h2 id="f-about">Undercroft</h2>
            <p>A dungeon under the Gnome Tavern, made for the Gnome Tavern hackathon on gno.land. Every room is a small program its author published; the world only keeps the map and the rules.</p>
          </section>
          <nav aria-labelledby="f-site">
            <h2 id="f-site">On this site</h2>
            <ul>
              <li><a href="#">The survey</a></li>
              <li><a href="#numbers">What the numbers say</a></li>
              <li><a href="#rules">What rooms can do</a></li>
              <li><a href="#dig">Dig a room</a></li>
            </ul>
          </nav>
          <nav aria-labelledby="f-check">
            <h2 id="f-check">Check it yourself</h2>
            <ul>
              <li><a href={webURL(REALM)} target="_blank" rel="noopener">The world on gnoweb</a></li>
              <li><a href="https://github.com/duongnq2798/undercroft" target="_blank" rel="noopener">Source code</a></li>
              <li><a href="https://github.com/duongnq2798/undercroft/tree/main/docs/measurements" target="_blank" rel="noopener">Measurements, with receipts</a></li>
              <li><a href={DEMO.watch} target="_blank" rel="noopener" aria-haspopup="dialog" onClick={(e) => { if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); setWatching(true); }}>Demo video (3 min 14 s)</a></li>
              <li><a href={otherNetHref()}>{NET.key === "onyx" ? "The same world on gno.land mainnet" : "The free copy on the onyx-1 testnet"}</a></li>
            </ul>
          </nav>
          <section aria-labelledby="f-private">
            <h2 id="f-private">What this page keeps</h2>
            <p>No trackers, no cookies, no server of our own. One local flag remembers that you climbed down. The page reads gno.land directly and writes only through your Adena wallet. The demo video comes from YouTube, and only when you press Watch.</p>
          </section>
        </div>
        <p class="foot-line">
          Read live from {CHAIN_ID}{world ? <>, block {world.height.toLocaleString("en")}</> : null}.
          Fonts: Young Serif, Courier Prime, Atkinson Hyperlegible (<a href="licenses/young-serif.LICENSE.txt">OFL</a>).
        </p>
      </footer>
      <DemoDialog open={watching} onClose={() => setWatching(false)} />
    </>
  );
}

function DoForm({ busy, onDo }: { busy: boolean; onDo(verb: string, arg: string): void }) {
  const [verb, setVerb] = useState("");
  const [arg, setArg] = useState("");
  return (
    <form class="do" onSubmit={(e) => { e.preventDefault(); if (verb.trim()) onDo(verb.trim(), arg); }}>
      <label class="sr" for="verb">Verb</label>
      <input id="verb" value={verb} onInput={(e) => setVerb(e.currentTarget.value)} placeholder="a verb: shout, answer…" maxLength={24} autocomplete="off" />
      <label class="sr" for="arg">Words</label>
      <input id="arg" value={arg} onInput={(e) => setArg(e.currentTarget.value)} placeholder="words (optional)" maxLength={120} autocomplete="off" />
      <button class="btn" disabled={busy || !verb.trim()}>Do it</button>
    </form>
  );
}

function RoomLeaf({ p, onClose }: { p: { id: number; text: string; detail: RoomDetail }; onClose(): void }) {
  const d = p.detail;
  return (
    <section class="leaf" aria-labelledby="room-title">
      <h2 id="room-title">{d.name}</h2>
      <p class="byline">
        {d.kind === "house" ? "The Undercroft's own room" : <>{d.kind === "chamber" ? "Carved" : "Written"} by <strong>{d.ownerHandle}</strong></>}
        {" "}at ({d.x}, {d.y}) · {d.visitors} {d.visitors === 1 ? "explorer has" : "explorers have"} been here
      </p>
      {d.kind !== "sealed" && <RoomArt path={d.path} fallback={<RoomSketch name={d.name} x={d.x} y={d.y} />} />}
      {d.kind === "sealed" ? (
        <p class="empty">Sealed by the warden{d.sealReason ? `: ${d.sealReason}` : "."}</p>
      ) : (
        <Untrusted text={p.text} />
      )}
      {d.gated && <p class="exits">This room has a door that decides who may enter.</p>}
      {d.items.length > 0 && (
        <>
          <h3>Makes</h3>
          <ul class="pack">
            {d.items.map((it) => <li key={it.id}><span class="glyph" aria-hidden="true"><ItemMark id={it.id} glyph={it.glyph} /></span><span><strong>{it.name}</strong> — {it.about} ({it.minted ?? 0} made)</span></li>)}
          </ul>
        </>
      )}
      <p class="exits">
        {d.kind === "living" && <><a href={webURL(d.path, "$source")} target="_blank" rel="noopener">Read the room's code</a> · </>}
        <a href={webURL(REALM, ":room/" + d.id)} target="_blank" rel="noopener">Open on gnoweb</a> · owner <Id value={d.owner} />
      </p>
      <button class="btn quiet" onClick={onClose}>Close</button>
    </section>
  );
}
