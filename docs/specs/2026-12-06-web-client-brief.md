# Undercroft web client — brief

Status: ruling document for the web client. Implements spec §5 of
`2026-12-06-undercroft-design.md`. Skills applied: premium-product-ui (system and review),
frontend-design (plan → critique → build), design-motion-principles (create mode,
weighting Jakub primary · Jhey secondary · Emil for anything repeated or keyboard-driven).

## 1. Readers

- **Primary:** a hackathon judge or Gno developer on a laptop, five minutes, maybe no wallet.
- **Second reader:** the *room author* — someone whose code strangers walk through. They did
  not choose who visits; the screen that shows their room (its text, visitors, items, source)
  must be the most carefully made one, and must make their authorship visible.
- **Third:** a player on a phone, coming back to finish the vault.

## 2. The 60-second test

1. *What is it?* — A dungeon under the tavern where every room is a smart contract a different
   person deployed. You walk it one transaction at a time.
2. *Why trust it?* — Every room and step lives on gno.land (onyx-1). Room code only ever gets a
   `Visit` that expires when its call returns; the source of each room is one click away.
3. *How do I start?* — "Climb down" with Adena, or read the map as a ghost without a wallet.

## 3. Category floor and where we go past it

Floor (browser dungeon / on-chain game sites): a map grid, a text log, a wallet button, a
"connect" modal. We go past it by making the map a *survey that you ink as you explore*, by
making each room visibly authored by someone, and by letting anyone dig a room from the page.

## 4. Metaphor — the surveyor's field sheet

One noun: **the survey**. The map is a drafting sheet; your exploration inks it.

| Data state | Drawing state |
|---|---|
| undug rock | diagonal hatch |
| frontier cell (diggable) | dotted outline, "proposed" |
| room you have not visited | faint pencil outline, name in pencil |
| room you have visited | inked double wall, name in ink |
| text chamber (no code) | single inked wall |
| sealed by the warden | red cross with a seal mark, label "sealed" |
| you | lantern ring at your room |
| plotted route | dashed pencil line along passages, step count at the end |

Score: states mapped ✓ · generated from `MapJSON`/`PlayerJSON` ✓ · appears in hero, state
display, main action and done state ✓ · kills features (no avatars, no minimap widget, no
inventory grid art) ✓ — 4/4.

## 5. Signature interaction — plot and pace

The core action is moving, and `Walk(route)` moves up to 12 steps in one transaction.
- Click/tap a room on the sheet → the route is plotted (shortest path through dug, unsealed
  rooms) as a dashed pencil line; the field book offers **Pace N steps**.
- Keyboard: arrow keys / WASD extend the plotted route one step; Backspace removes one; Enter
  paces; Esc clears. Keyboard plotting never animates.
- The compass buttons take a single step at once (one `Go`), for people who do not plot.
- Phases follow the chain: `plotted` → `sign` ("Sign the route in Adena") → `pacing`
  ("Waiting for the block") → `arrived` (scene + receipt). Rooms are inked only after the
  receipt; a refusal shows where you stopped and who refused.
- The one orchestrated motion: on arrival, newly surveyed rooms are inked by a paper-coloured
  cover that slides off in the direction of travel (transform only, 420 ms, out-expo). Reduced
  motion: 120 ms crossfade.

## 6. Voices

| Voice | Speaker | Face |
|---|---|---|
| Proclaim | the Undercroft | Young Serif (one weight) |
| Field notes | room authors, other players — everything from outside | Courier Prime, through one `Untrusted` component (tiny markdown subset: paragraphs, bold, italic, quotes, lists; no links, images or HTML) |
| UI | the interface | Atkinson Hyperlegible |

Addresses, tx hashes and coordinates use the field-notes face, in full, grouped by four.

## 7. Material and colour (tracing linen, not cream)

| Token | Hex | Use |
|---|---|---|
| linen | `#E4E8DF` | page |
| sheet | `#F3F5EF` | the survey and field book |
| ink | `#17211D` | text, inked walls |
| pencil | `#56625B` | muted text, unvisited rooms |
| lantern | `#8A4F00` | accent, your position, primary action |
| seal | `#A0281D` | sealed rooms, errors |
| line | `#C9D0C4` | decorative rules (low contrast on purpose) |
| line-strong | `#7B8780` | control borders, focus (≥3:1) |

Rejected: blueprint white-on-blue (the obvious drafting cliché); dark dungeon theme (hides the
paper metaphor and reads as every game site).

## 8. Layout

- **1440:** survey sheet left (sticky, square), field book right (28rem). The right column is a
  live consequence of the left.
- **768:** sheet on top (full width, max 40rem), field book below.
- **390:** proof line, header, sheet (square), compass and current scene inside the first
  viewport; field book continues below.
- First screen without a wallet: question headline "What's under the tavern?", three-sentence
  lead, **Climb down** (Adena) and **Look around first** (ghost mode), measured cost line, the
  live sheet as the interactive proof (tap a room → its real text via `Preview`).

## 9. States

Loading (sheet skeleton hatch, no shimmer) · empty (no rooms visited: "Your survey is blank.
Step through the hatch.") · wallet missing ("Adena isn't installed — you can still read every
room as a ghost") · wrong network (one button: "Switch Adena to onyx-1") · error (what happened,
what to do, code, raw chain message in field-notes face) · refused (the room's own words,
attributed) · receipt (scene, tx hash in full, block height, gas used, link to the tx on the RPC).

## 10. Budgets (gates)

JS ≤ 90 kB gzip total · LCP ≤ 2.0 s · CLS ≤ 0.05 (target 0) · no trackers, no third-party
fonts or scripts · axe clean · keyboard-only path · reduced-motion path. Measured on a production
build; numbers recorded in `docs/measurements/`.

## 11. Cut order (last cut first)

1. In-browser room deploy (`/vm.m_addpkg` from a textarea)
2. Recent-events ticker
3. Ledger view
Never cut: the survey, plot-and-pace, ghost mode, receipts, room author attribution.

## 12. Rulings

- Ruling: no framework preset, Preact + Vite only — why: smallest dependency surface, user
  asked not to add unfamiliar packages — cost if wrong: a little JSX config by hand.
- Ruling: one light theme — why: the metaphor is paper; one theme fully reviewed beats two half
  reviewed — cost if wrong: night players get a bright page.
- Ruling: numbers on the page (gas, storage) come from `docs/measurements/*.tsv` via a script —
  why: never type a number by hand — cost if wrong: a build step to maintain.
