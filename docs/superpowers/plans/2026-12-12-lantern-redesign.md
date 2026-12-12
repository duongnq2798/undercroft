# Lantern Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the Undercroft web client open on a lantern-lit painted world (hero, room paintings, section art, one brand) while the live survey, the chain-read numbers and the measured quality bar stay as they are.

**Architecture:** Painted images are generated on Higgsfield, encoded by an ffmpeg script into responsive AVIF/WebP under `web/public/art/` with a generated manifest; a small `art.ts` registry maps package paths and section slots to manifest entries; Preact components (`Hero`, `RoomArt`, `SectionArt`) render `<picture>` elements with explicit sizes. The whole page moves to the dark rock ground with parchment sheets.

**Tech Stack:** Vite 8 + Preact 11 + TypeScript 7 (existing), node:test, ffmpeg (libaom-av1 / libwebp, already installed), Higgsfield via Claude in Chrome.

**Spec:** `docs/superpowers/specs/2026-12-12-lantern-redesign-design.md` (image prompts: `docs/design/assets.md`)

## Global Constraints

- No new runtime or npm dependencies; image encoding uses ffmpeg from PATH.
- Lighthouse mobile at or above the current median 99 for performance, accessibility, best practices, SEO; CLS 0; axe clean in every state. Thresholds are never loosened.
- No text baked into images; every word stays HTML. Painted images are decorative (`alt=""`) unless they carry meaning not said beside them.
- Art never shows facts the realm does not hold; room art is keyed by package path, never by name or id.
- Motion: transform and opacity only; nothing moves under `prefers-reduced-motion: reduce`.
- Palette tokens unchanged: lantern #8a4f00, glow #e3a03a, rock #262b25, moss #4e6b4b, sheet #f3f5ef, ink #17211d, seal #a0281d, cheek #efcfae.
- Higgsfield: account newtonoctopus2282 only, Unlimited models, at most 2 generations at once and 20 per batch, owner reviews each batch before download, no ads, no CAPTCHA solving.
- README states the illustrations are AI-generated on Higgsfield and are not covered by the code's MIT licence.
- Mainnet work (realm live, tour, docs, BUIDL) comes before any redesign push.

## Review Focus

- A room dug by a stranger with a copied name ("Echo Cellar") must show the drawn placeholder, not the house painting. (Task 3 test)
- A slow or failed image must not move the layout (CLS 0) and must leave readable text over a solid rock colour. (Task 4 test + Task 9 Lighthouse)
- `prefers-reduced-motion: reduce` must freeze the lantern glow. (Task 7 test)
- Phones at 360 px wide get the 4:5 hero, not a squeezed 16:9. (Task 4 test on `sizes`/media)
- Salt Mine and Cartographer's Nook art exists only for their onyx-1 paths; mainnet without them shows no broken image. (Task 3 test)

---

### Task 1: Ship the mainnet-ready client fixes already on disk

**Files:**
- Modify (already edited, uncommitted): `web/src/chain/config.ts`, `web/src/chain/rpc.ts`, `web/src/app.tsx`, `web/src/ui/Builder.tsx`, `web/src/ui/Numbers.tsx`, `web/src/ui/leaves.tsx`, `web/src/styles.css`, `scripts/deploy.sh`, `scripts/tour.sh`
- Test: `web/test/net.test.ts`, `web/test/rpc.test.ts` (exist)
- Create: `docs/measurements/mainnet-deploy.tsv` (exists), `docs/measurements/mainnet-tour.tsv`

**Interfaces:**
- Produces: `NET: Net`, `pickNet(search, env)`, `otherNetHref()`, `TESTNET`, `QUERY_TIMEOUT_MS = 12_000`, `abciQuery(path, data, signal?, timeoutMs?)`.

- [ ] **Step 1:** When the realm is live on gnoland-1, run read checks: `MapJSON()` lists the Trapdoor plus 7 house rooms at the onyx coordinates; Grotto owner is `g14vqqfw7m9u2ajd9utec37hyx9gsj87cchxn6u2`.
- [ ] **Step 2:** Fund explorer `pip` (`g1qe3l2ut346t06vrnyzrmh2atc3h2lphrk394wr`) with 3 GNOT from warden; run `scripts/tour.sh pip` against `https://rpc.gno.land:443` / `gnoland-1` into `docs/measurements/mainnet-tour.tsv`. Expected: 19 rows, no `ERR`, Vault opens at the end as on onyx.
- [ ] **Step 3:** `npm run build`, `vite preview` on 4173, `node scripts/prerender.mjs`; `npm test` all pass (the first-paint test included).
- [ ] **Step 4:** Drive the built site on mainnet with the dev signer (`.env` with `VITE_DEV_SIGNER=1`, mainnet RPC): look around, climb down, one step, one Foundry pull; console has no errors. `?net=onyx` still reads onyx-1.
- [ ] **Step 5:** Update README (live on gnoland-1, gnoweb link `https://gno.land/r/g1qxrget3ve4rcvg89m4cl39r5h6waxr5xy624ee/undercroft`, testnet copy via `?net=onyx`, inert-approval note for Dig) and `docs/buidl.md` (two mainnet lines first).
- [ ] **Step 6:** Commit, push, check the Pages deploy serves mainnet data.
- [ ] **Step 7:** In Chrome (owner signed in): BUIDL → Edit → Details, prepend `Mainnet deployment link: https://gno.land/r/g1qxrget3ve4rcvg89m4cl39r5h6waxr5xy624ee/undercroft` and `Mainnet realm or package path: gno.land/r/g1qxrget3ve4rcvg89m4cl39r5h6waxr5xy624ee/undercroft`, sync the description with `docs/buidl.md`, Save, reload and read it back.

### Task 2: Generate the first batch of illustrations

**Files:**
- Modify: `docs/design/assets.md` (status, final prompt, model per shot)
- Create: `web/art-src/<file>.png` (originals, 2K; not shipped)

- [ ] **Step 1:** Chrome: new tab `https://higgsfield.ai/image`; hover avatar, name must be `newtonoctopus2282` (else stop).
- [ ] **Step 2:** Shot 03 (gnome reference) first; then 01, 02 with Seedream 5.0 Pro; rooms 05–14, 15, 16 with GPT Image 2.6 (gnome shots with shot 03 as reference); 17, 18 with Seedream 5.0 Pro. Each: 16:9 / 4:5 / 1:1 / 4:3 as listed, Medium, 2K, Unlimited confirmed by zooming the Generate button; prompt pasted from a scratch file via clipboard.
- [ ] **Step 3:** Inspect each result (hands, faces, stray letters, calm title area on 01/02/18); retry at most 3 times per shot.
- [ ] **Step 4:** Show the owner the batch; after their yes, download, move into `web/art-src/` with the shot's file name, record status in `docs/design/assets.md`.

### Task 3: Art registry keyed by package path

**Files:**
- Create: `web/src/art.ts`, `web/test/art.test.ts`

**Interfaces:**
- Consumes: `web/src/data/art.json` (Task 4 manifest: `{ [name: string]: { w: number; h: number; widths: number[] } }`)
- Produces: `type Art = { name: string; w: number; h: number; widths: number[] }`, `roomArt(path: string): Art | null`, `sectionArt(slot: "hero-desktop" | "hero-phone" | "dig" | "treasures" | "ledger" | "cta-trapdoor" | "parchment"): Art | null`, `artSrcset(a: Art, ext: "avif" | "webp"): string`.

- [ ] **Step 1: Write the failing tests** in `web/test/art.test.ts`:
  - `roomArt("gno.land/r/g1qxrget3ve4rcvg89m4cl39r5h6waxr5xy624ee/undercroft/rooms/foundry")?.name === "room-foundry"`
  - `roomArt("gno.land/r/g14vqqfw7m9u2ajd9utec37hyx9gsj87cchxn6u2/grotto")?.name === "room-grotto"`
  - `roomArt("gno.land/r/g1qxrget3ve4rcvg89m4cl39r5h6waxr5xy624ee/undercroft")?.name === "room-trapdoor"`
  - `roomArt("gno.land/r/g1someoneelse0000000000000000000000000/echo") === null` (copied name, other author)
  - Salt Mine / Nook: keyed by their onyx-1 paths read from `MapJSON()` on onyx-1; any other path → `null`
  - an entry missing from the manifest → `null` (no broken image)
  - `artSrcset({name:"x",w:1600,h:900,widths:[640,1600]},"avif") === "art/x-640.avif 640w, art/x-1600.avif 1600w"`
- [ ] **Step 2:** `node --test test/art.test.ts` → FAIL (module missing).
- [ ] **Step 3:** Implement `web/src/art.ts` (path table + manifest lookup; URLs relative so Pages' `/undercroft/` base works).
- [ ] **Step 4:** `node --test test/art.test.ts` → PASS.
- [ ] **Step 5:** Commit.

### Task 4: Encoding pipeline and manifest

**Files:**
- Create: `web/scripts/art.mjs`, `web/src/data/art.json` (generated, committed), `web/public/art/*.avif|webp` (generated, committed), `web/test/art-files.test.ts`

**Interfaces:**
- Produces: `node scripts/art.mjs` reads `web/art-src/*.png`, writes for each image the widths `[480, 960, 1600, 2400]` capped at the source width (rooms `[400, 800, 1200]`), AVIF (libaom-av1, `-still-picture 1 -crf 32`) and WebP (`-quality 72`), and `art.json` with intrinsic `w`/`h` from ffprobe.

- [ ] **Step 1: Write the failing test** `web/test/art-files.test.ts`: every manifest entry has every listed width in both formats on disk; every file under 260 KB for heroes and 120 KB for others; `hero-phone` aspect is 4:5 within 1 %.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement `scripts/art.mjs` (spawn ffmpeg/ffprobe, `-vf scale=W:-2`).
- [ ] **Step 4:** Run the script, then the test → PASS.
- [ ] **Step 5:** Commit.

### Task 5: Dark rock everywhere

**Files:**
- Modify: `web/src/styles.css`, `web/src/app.tsx` (line 142: `below` class)

- [ ] **Step 1:** Make the rock ground and parchment-sheet treatment the default for every mode and page (the `below` class keeps only play-only differences).
- [ ] **Step 2:** Run axe (pinned `tools/audit`, all 20 states) → 0 violations; fix any contrast failure by colour, never by removing content.
- [ ] **Step 3:** Screenshot at 360, 768, 1440 px; commit.

### Task 6: Hero band

**Files:**
- Create: `web/src/ui/Hero.tsx`, `web/test/hero.test.ts`
- Modify: `web/src/app.tsx`, `web/index.html` (preload), `web/src/styles.css`

**Interfaces:**
- Consumes: `sectionArt`, `artSrcset` (Task 3)
- Produces: `showHero(mode: "intro" | "ghost" | "play", page: string): boolean`, `<Hero rooms authors height chain onClimb onLook />`

- [ ] **Step 1: Failing tests:** `showHero("intro","") === true`, `showHero("ghost","") === true`, `showHero("play","") === false`, `showHero("intro","#numbers") === false`, `#rules`, `#dig` false; rendered markup has a `<picture>` whose phone `<source>` uses `media="(max-width: 640px)"` with the `hero-phone` srcset, and an `<img>` with `width`/`height`, `fetchpriority="high"`, `alt=""`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement; copy: wordmark "Undercroft", line "A dungeon dug by strangers. Every room is someone's code.", buttons "Climb down" (primary, existing climb handler) and "Look around first"; live line from chain data (rooms, authors, block, network). Solid `--rock` behind the image so text stays readable before it loads.
- [ ] **Step 4:** Tests PASS; rebuild + prerender; first-paint test passes.
- [ ] **Step 5:** Commit.

### Task 7: Room paintings and the lantern glow

**Files:**
- Create: `web/src/ui/RoomArt.tsx`, `web/src/ui/glow.ts`, `web/test/glow.test.ts`
- Modify: `web/src/app.tsx` (room panel and arrival block, line ~519), `web/src/styles.css`

**Interfaces:**
- Consumes: `roomArt`, `artSrcset`
- Produces: `<RoomArt path fallback />` (painting when `roomArt(path)` is non-null, else `fallback`), `attachGlow(el: HTMLElement, mq?: MediaQueryList): () => void`

- [ ] **Step 1: Failing tests:** `attachGlow` with a reduced-motion `MediaQueryList` stub (`matches: true`) adds no listeners and sets no transform; with `matches: false` a pointermove sets `--glow-x`/`--glow-y` on the element.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement; RoomArt is lazy (`loading="lazy"`, `decoding="async"`), 4:3 box reserved by `aspect-ratio`. Glow is a radial-gradient layer moved by CSS variables (transform/opacity only).
- [ ] **Step 4:** Tests PASS; commit.

### Task 8: Section art and brand

**Files:**
- Create: `web/src/ui/SectionArt.tsx`, `web/public/favicon.svg`, `web/public/og.jpg` (from `scripts/art.mjs --og`)
- Modify: `web/src/app.tsx` (Dig, Treasures, numbers opener, footer CTA), `web/src/ui/Numbers.tsx`, `web/index.html` (favicon, `og:image`, `twitter:card`), `docs/cover/undercroft-cover.png`, `README.md` (illustration credit + licence note)

- [ ] **Step 1:** SectionArt renders `sectionArt(slot)` lazily below the fold, `alt=""`, reserved aspect ratio.
- [ ] **Step 2:** Mark: trapdoor-and-lantern SVG beside the Young Serif wordmark; favicon from the same SVG.
- [ ] **Step 3:** OG 1200×630 composed by the script from `hero-desktop` plus the wordmark rendered from the site's font; cover 1920×1080 the same way.
- [ ] **Step 4:** Commit.

### Task 9: Measure, review, ship

- [ ] **Step 1:** `npm test`, `npm run build`, prerender; all tests pass.
- [ ] **Step 2:** Lighthouse mobile (pinned 13.7.0) 5 runs on the preview and live; median ≥ 99 in all four categories, CLS 0; record in `docs/measurements/lighthouse.json`.
- [ ] **Step 3:** axe 0 violations in all states; record in `docs/measurements/axe.json`.
- [ ] **Step 4:** Screenshots at 360 / 768 / 1440 px of hero, survey, room panel, Dig, numbers, footer; premium-product-ui three-lens review and impeccable finish review; fix what they find.
- [ ] **Step 5:** Update README screenshots and BUIDL cover; commit, push, check the live site, sync the BUIDL description.
