# Undercroft — design spec

*A dungeon beneath the tavern. Every room is a realm someone else wrote.*

Date: 2026-12-06 · Target: Gnome Tavern Hackathon (Gno.land, DoraHacks) · Goal: 1st place
Deadline: 2026-12-18 01:00 UTC (08:00 UTC+7). Network: Onyx testnet `onyx-1`, gno `v1.8.1-rc.1`.

## 1. Why this idea (evidence, not vibes)

Read all 232 submissions on 2026-12-06. Distribution:

| Cluster | Approx. count | Implication |
|---|---|---|
| Escrow / quest / bounty boards | ~60 | saturated — avoid |
| AI-agent spend guardrails | ~15 | saturated |
| ROSCA / savings circles | ~12 | saturated |
| Prediction markets, streams, vesting | ~20 | saturated |
| Security analyzers / audit registries | ~12 | strong teams, tooling lane taken |
| Games | ~20 | Code Arena (bots-as-realms, 3D brawl) is the bar |
| Pixel walls, polls, guestbooks, streaks | ~20 | trivial, low technical ceiling |

Nobody built a **shared world composed of many authors' realms**. Code Arena calls user realms as
*opponents*; Journeyman calls them as *exam answers*. Undercroft calls them as *places* — the
realm is the content, not a contestant. It is the most literal demo of what makes Gno different:
code is public, importable, stateful and composable, and `Render()` turns it into a page.

## 2. Judging criteria → how we score

| Criterion (weight) | What judges (Gno core team) look for | Our answer |
|---|---|---|
| Technical quality (40%) | correct, clear code that works as deployed | object-capability `Visit` with expiry; interrealm borrow used deliberately; adjacency + impersonation + re-entrancy + sealing rules; unit tests + filetests for every rule; JSON read API; events; gas measured |
| User appeal (20%) | people want to use and share it | play in gnoweb with zero install; a survey-drawing web client; "come visit my room" links; one-tx chamber carving for non-coders |
| Creativity (20%) | original or fresh take on Gno | a MUD where rooms are contracts by strangers; rooms gate each other with items minted by other rooms |
| Docs & demo (20%) | clear README, demo that shows the product | 15-line "dig your room" quickstart; diagrams; 2–3 min video showing a room going from code to map |
| Disqualifiers | live testnet deploy, public repo, real Gno, no "Gno" prefix | all satisfied; name is "Undercroft" |

Builder Retention Prize ($8k potential for 1st) is built in: every room imports the world realm
(adoption), every step is a transaction (activity), each explorer is a unique address (users).

## 3. Concept

- The undercroft is a grid (x, y in −24..24). Cell (0,0) is **The Trapdoor**, under the tavern.
- Anyone can **dig** a room into an empty cell orthogonally adjacent to an existing room:
  - **Living room**: a realm they deploy. Its `init(cur realm)` calls `undercroft.Dig(cross(cur), …)`
    and hands the world an object implementing `Room`. The world calls it whenever someone looks,
    acts, or tries to enter.
  - **Chamber**: text only, carved with one transaction from the browser (no code).
- Players **enter**, **go/walk** between rooms, **do** verbs, **use** items, and keep a journal.
- Rooms can **mint items** (namespaced to the room) and **check items** minted by *other* rooms,
  so puzzles span authors: the Brass Foundry's key opens the Clockwork Door written by someone else.

## 4. On-chain architecture

```
p/<ns>/undercroft/grid      pure: Dir, Pos, adjacency, path parsing, SVG map, md escaping
r/<ns>/undercroft           world: rooms, players, items, visits, render, JSON API, events
r/<ns>/rooms/<name>         seed living rooms (each its own realm, several authors)
examples/myroom             copy-me template (15 lines)
```

### 4.1 Interfaces (declared in the world realm)

```go
type Room  interface { Look(v *Visit) string }                 // required
type Actor interface { Act(v *Visit, verb, arg string) string } // optional: custom verbs
type Gate  interface { Admit(v *Visit) (bool, string) }         // optional: who may enter
type Hints interface { Verbs() []string }                       // optional: verb chips for UIs
```

### 4.2 Visit — an expiring capability

The world creates a fresh `*Visit` for each call into room code and marks it dead when the call
returns. Every method panics on a dead visit, so a room that stashes a visit cannot use it later.

| Method | Rule |
|---|---|
| `Player() address`, `Handle() string`, `Room() int`, `Visits() int`, `First() bool`, `Height() int64`, `Seed() uint64` | read-only facts; `Seed` = hash(height, player, room, visit count) |
| `Has(id) bool`, `Count(id) int` | read any item |
| `Give(slug, n)` | mints only items defined by *this* room (`R<id>.<slug>`), inventory cap 99/item |
| `Take(id, n) bool` | only this room's items, or the item the player offered via `Use` |
| `Offered() string` | item id offered in the current `Use`, else "" |
| `Say(line)` | appends a line to the narrative and the player journal |

Borrow semantics (interrealm v2): room methods run with the room's storage (rooms keep their
own state); `Visit` methods are declared in the world realm so they run with world storage.

### 4.3 World API

Crossing (transactions):

| Func | Caller | Effect |
|---|---|---|
| `Dig(cur, x, y, name, blurb, room) int` | a code realm (its `init`) | registers a living room; owner = origin caller; one room per realm path |
| `DefineItem(cur, slug, name, glyph, about)` | a registered room realm | defines a mintable item |
| `Carve(cur, x, y, name, text) int` | a user | text chamber; length + markup limits |
| `Enter(cur) string` | user | spawn at Trapdoor (idempotent) |
| `Go(cur, dir) string` | user | one step; dest `Admit` then `Look` |
| `Walk(cur, path) string` | user | up to 12 steps (`"nneew"`), stops at first refusal |
| `Do(cur, verb, arg) string` | user | `Act` in current room |
| `Use(cur, itemID) string` | user | offers an item: `Act(v, "use", itemID)` with `Offered()` set |
| `Return(cur) string` | user | back to Trapdoor; never calls room code (escape hatch) |
| `SetHandle(cur, name)` | user | display name |
| `Seal/Unseal(cur, id, reason)` | warden | moderation; sealed rooms cannot be entered or looked at |

Rules: user entry points require `cur.Previous().IsUser()`; `Dig`/`DefineItem` require a code
caller; a busy flag blocks re-entrancy while room code runs; per-owner dig cooldown (50 blocks);
max 4 rooms per owner during the hackathon; walking is capped at 12 steps.

Read API (non-crossing, free via `vm/qeval`): `WorldJSON()`, `MapJSON()`, `RoomJSON(id)`,
`PlayerJSON(addr)`, `RecentJSON()`.

Render paths: `""` (survey map + how to play), `room/<id>`, `player/<addr>`, `items`,
`ledger` (explorers/diggers), `dig` (builder guide with template).

State: `avl.Tree` keyed by zero-padded ids/coords; per-player journal ring (16 lines);
global recent-events ring (48). Events emitted with `chain.Emit` for indexers.

### 4.4 Failure modes

| Situation | Behaviour |
|---|---|
| Room panics in `Look`/`Act`/`Admit` | tx aborts, nothing recorded (no cross-realm recover in prod); `Return` always works |
| Room loops forever | only that tx runs out of gas; world map/Render never calls room code except on that room's page |
| Room stores a `Visit` | dead visit → panic on use |
| User calls `Dig` directly | refused: caller must be code |
| Abusive text | warden `Seal`; frontend + gnoweb escape markdown from chambers |

## 5. Web client ("the Survey")

Metaphor: **an architect's survey of the undercroft** — cream drafting paper, hairline ink,
cross-hatched poché for unexcavated rock, surveyor callouts naming each room's realm path and
author. The player is a warm lantern point; rooms you have visited are inked solid, unvisited
rooms are pencil outlines.

Signature interaction: **digging** — when a room appears on chain, its rock hatching erodes and
construction lines draw the chamber in, then the callout prints its realm path.

Views: Survey (map, full bleed) · Room sheet (narrative, verbs, inventory, "read the walls" =
the room's source via `vm/qfile`) · Dig studio (pick a cell → carve a chamber, or copy/deploy a
living-room template) · Ledger (explorers, diggers, recent events).

Stack: Vite + TypeScript + Preact; no chain SDK — RPC `abci_query` via fetch, transactions via
Adena's injected API; gnoweb TxLinks (`$help&func=Go&dir=n`) as the no-wallet fallback.
Budgets: JS ≤ 90 KB gz, LCP ≤ 2.0 s on fast 4G profile, CLS ≤ 0.05, all transitions
transform/opacity only, `prefers-reduced-motion` honoured, WCAG AA contrast, keyboard play
(arrow keys walk). Reviewed by screenshot at 390 / 768 / 1440 px.

## 6. Seed content (shows the API surface)

1. The Trapdoor (house) — gives a Lantern on first visit.
2. Echo Cellar — repeats the last thing the previous visitor shouted (`shout <msg>`).
3. Brass Foundry — `pull lever` three times on three different blocks → Brass Key.
4. Clockwork Door — `Gate`: admits only holders of the Brass Key (minted by another room).
5. Mushroom Grotto — mushrooms regrow with block height; `pick`.
6. Riddle Well — `answer <word>`; hash-checked; grants the Well Token.
7. Scribe's Alcove — visitors leave one line each; shows the last eight.
8. Vault of Three — `Gate`: needs Lantern + Brass Key + Well Token; inside, your name is carved forever.
At least one room is deployed from a second address to prove permissionless digging.

## 7. Testing

- `gno test` on `grid` (pure) and `undercroft` (unit + filetests): dig adjacency, duplicate cell,
  direct-call refusal, cooldown, item namespacing, Take restrictions, dead-visit panic, gates,
  walk stopping, sealing, Return escape, render golden outputs, JSON validity.
- Frontend: vitest for markdown sanitizer, BFS pathing, JSON decoding.
- Live: deploy to onyx-1, run a scripted tour with gnokey, record tx hashes in README.

## 8. Out of scope (YAGNI) / stretch

Out: multiple depth levels, combat, tokens/economy, NFTs.
Stretch (only after everything above is live): native session keys (`MsgCreateSession`, gno
v1.8) for popup-free walking; AI "Roomsmith" that drafts a living room from a sentence.
