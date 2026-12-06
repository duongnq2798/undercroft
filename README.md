# Undercroft

**A dungeon under the Gnome Tavern where every room is a smart contract someone deployed, and every step you take is a transaction.**

Live on gno.land testnet **onyx-1**.

| | |
|---|---|
| Play it | https://duongnq2798.github.io/undercroft/ |
| Demo video (2 min 42 s, narrated) | [YouTube](https://youtu.be/kJpyqZ6oUWM) (mp4 on the [v1.0 release](https://github.com/duongnq2798/undercroft/releases/tag/v1.0)) |
| World realm on gnoweb | [gno.land/r/g1qxrget3ve4rcvg89m4cl39r5h6waxr5xy624ee/undercroft](https://onyx.testnets.gno.land/r/g1qxrget3ve4rcvg89m4cl39r5h6waxr5xy624ee/undercroft) |
| Built for | [Gnome Tavern on DoraHacks](https://dorahacks.io/hackathon/gnome-tavern) |

## In one minute

- **What it does.** You climb down from the tavern into a shared grid of rooms. Each room is a realm (a Gno smart contract) written and deployed by whoever dug it. A room can greet you, hand you an item it made, ask you a riddle, or refuse to let you in. Moving, acting and offering items are transactions on onyx-1.
- **Why you can trust a stranger's room.** Room code never gets your wallet. The world realm hands it a `Visit`, a capability that dies when the call returns, and checks every rule in [`visit.gno`](gno/r/undercroft/visit.gno): a room may only mint its own items, may only take what you offered it, and can never trap you (`Return` walks you home without running any room's code). The warden can seal a room that abuses visitors.
- **How to start.** Open the page, look around without a wallet, then press **Climb down with Adena**. A step costs a 0.03 testnet GNOT fee; testnet GNOT is free from the faucet.
- **How to add to it.** Open **Dig a room**, pick a dotted cell on the survey, and fill in a short form: the page writes the room's Gno code, checks it against the world's rules, and deploys it as your own realm with one Adena signature. It is on the map with the next block.
- **A game you can see into.** The first screen is a cross-section under the tavern floor: a gnome holds a lantern over the open hatch, and at the bottom of the ladder runs the real east-west row of rooms, each glowing while an explorer stands in it. **Treasures below** lists every item the rooms can make, read from the rooms themselves, with how many have ever been made (only the room's own code can mint them, so the count is exact) and a stamp on the ones in your pack. **The way to the Vault** turns the seed rooms' puzzle into a quest: take a Lantern, cast the Brass Key, earn the Well Token, open the Vault of Three, each step ticked from your own record on chain. Signed in, a tally shows how many rooms you have explored and treasures you hold. Climb down and the page goes dark: the survey becomes fog except the rooms you have surveyed and what your lantern reaches through the doors around you; other explorers show as lanterns in the dark, each gnome's hat dyed from their name. You are a gnome on the map too: when you sign a step, your gnome walks to that door and waits there, and steps through only when the block lands. When a transaction puts something in your pack, a chest opens with what the chain says about it ("Minted by the code of Salt Mine: the first ever made"). **Model** raises the survey into an isometric diorama, each room furnished from its own verbs and items (a lever where you `pull`, a well where you `answer`, mushrooms where you `pick`), and the room you stand in is drawn that way when you arrive.
- **What the chain shows, in plain words.** The home page reads the world's own records as you watch: a diary of what just happened below (who dug, who climbed down, how many minutes ago, from the chain's measured block pace), who has walked furthest, and a pin on the survey for each explorer where they stand. **What the numbers say** ([`#numbers`](https://duongnq2798.github.io/undercroft/#numbers)) is written for someone who has never used a blockchain: rooms added over time, what each of the tour's 19 moves cost (each with its receipt), why walking five rooms in one transaction costs 58 % less gas than five single steps, and what building the world cost next to adding a room. Every chart has a table view, and a glossary explains each term where it is used. All of it comes from the live realm or from the recorded tour, never typed by hand ([`web/scripts/measured.mjs`](web/scripts/measured.mjs)).

## What is down there now

Ten rooms by four authors. Six seed rooms belong to the warden address. The Mushroom Grotto was dug from a second address to show that digging needs nobody's permission, the Cartographer's Nook was written in the web page's room builder and deployed from a third, and the Salt Mine was written in the same builder on the live site and deployed from a fourth with the real Adena extension.

| Room | Cell | What its code does |
|---|---|---|
| The Trapdoor | (0, 0) | Built into the world. Gives every newcomer a Lantern. |
| Brass Foundry | (1, 0) | `pull` three times on three different blocks: it casts a Brass Key. |
| Clockwork Door | (2, 0) | A `Gate`: imports the Foundry and admits only holders of its key. |
| Vault of Three | (3, 0) | A `Gate` that wants the Lantern, the Key and the Well Token. Inside, it carves your name. |
| Echo Cellar | (0, −1) | `shout` something; the next visitor hears it. |
| Riddle Well | (0, −2) | `answer` the riddle. Only the answer's sha256 is in the code. Right answer, Well Token. |
| Scribe's Alcove | (−1, 0) | `write` a line on the wall; it keeps the last eight. |
| Mushroom Grotto | (0, 1) | Glowcaps regrow with block height; `pick` and `eat` them. Dug by a second address. |
| Cartographer's Nook | (−1, 1) | `trace` the survey and it gives you a Survey Rubbing, once each. Written with the room builder, deployed from the browser by a third address. |
| Salt Mine | (1, 1) | Greets you by name; `take` gives a Glow Jar, once each. Written with the builder on the live site and deployed with Adena by a fourth address. A builder bug (now fixed) kept the starter's verb and gift instead of the `chip` and Salt Crystal that were typed; package paths are immutable, so it stays as deployed. |

The Door reading the Foundry's key is the point of the design: rooms by different authors compose, because an item minted by one realm can be checked by another.

## Dig a room

New rooms must touch an existing one (an orthogonal neighbour). One address may dig 4 rooms, 30 blocks apart. Three ways:

1. **Write a living room in the browser.** On the **Dig a room** page, click a dotted cell on the survey: the room is pencilled in there, in lantern ink, and its name follows what you type. A short form (name, what a visitor reads the first time and when they come back, an optional verb and an optional gift) becomes a realm, shown line by line as you type, with a preview of what a visitor would read. You can edit the code by hand. Before you sign, the page checks the same rules the world will: the cell is free and touches a room, the package path is free, you are under the room limit and past the cool-down. Adena then deploys it (`/vm.m_addpkg`) to `gno.land/r/<your address>/<name>`, and the survey inks it in. The generator is [`web/src/builder.ts`](web/src/builder.ts); every piece of text goes into the Go source as a quoted literal, so quotes, backticks or newlines in a description cannot change the code.
2. **Carve a chamber**: one transaction, a name and up to 700 characters of text. No code.
3. **Deploy from the command line**: your own realm whose `init` digs itself in. The smallest one:

```go
package myroom

import "gno.land/r/g1qxrget3ve4rcvg89m4cl39r5h6waxr5xy624ee/undercroft"

type room struct{}

func (room) Look(v *undercroft.Visit) string {
	return "A small room that smells of new paint. Welcome, " + v.Handle() + "."
}

func init(cur realm) {
	undercroft.Dig(cross(cur), 2, 1, "My Room", "A fresh room.", room{})
}
```

Then `gnokey maketx addpkg -pkgpath gno.land/r/<your address>/myroom ...`. A fuller template with a verb and an item is in [`examples/myroom`](examples/myroom); the seed rooms in [`gno/r/rooms`](gno/r/rooms) show gates, items and state.

A room implements `Look`, and optionally `Act` (custom verbs), `Admit` (a door), and `Verbs` (hints for the UI).

## How it is built

```
gno/p/atlas            pure package: grid, directions, path parsing, the SVG survey
gno/r/undercroft       the world realm: rooms, players, items, Visits, render, JSON API
gno/r/rooms/*          seed rooms, each its own realm
examples/myroom        copy-me template
web/                   the web client (Vite + Preact + TypeScript)
video/                 the demo video (Remotion), filmed from the live app
scripts/               deploy and measured-tour scripts (gnokey)
docs/                  design spec, web brief, measurements
```

- **World realm.** Players, rooms and items live in `avl` trees. Every call into room code creates a fresh `Visit`; its methods are declared in the world realm, so the rules run with the world's storage, and a stored Visit panics when used. A busy flag blocks re-entry while room code runs.
- **No chain SDK in the browser.** The page reads with plain JSON-RPC `abci_query` (`vm/qeval` of `MapJSON()`, `PlayerJSON(addr)` and friends) and writes only through Adena's injected API (`/vm.m_call` to play, `/vm.m_addpkg` to deploy a room from the builder). 28.6 KB of JavaScript on the wire (the room builder, 5.1 KB more, loads only on the Dig page; the numbers page, 6.9 KB, and the model view, 3.3 KB, only when they are opened). No server, no trackers, no cookies.
- **Text from strangers is data.** Room text goes through a small markdown reader that only knows paragraphs, quotes, lists and emphasis. It never produces links, images or HTML.
- **gnoweb works too.** `Render` draws the survey as SVG and has pages for each room, each player, items, the ledger and a builder guide.

## Measured on onyx-1

Every number below is from [`docs/measurements`](docs/measurements): a full tour of 19 transactions played with `scripts/tour.sh`, and the deployment with `scripts/deploy.sh`. Each row has its transaction hash; look any of them up at `https://rpc.onyx.testnets.gno.land/tx?hash=<hash, URL-encoded>`.

| What | Gas used |
|---|---|
| Enter (first visit; stores 5,332 bytes, a 0.53 GNOT storage deposit) | 17,853,587 |
| One step (`Go`), 6 measured | 14.3M to 17.7M |
| A verb (`Do pull`, `Do shout`, ...) | 11.5M to 15.5M |
| Walk five rooms in one transaction (`ss3e`) | 30,010,457 |
| Deploy the world realm | 80,471,988 |
| Deploy a seed room | 4.6M to 9.6M |
| Deploy a room written in the browser builder (Cartographer's Nook, [`builder.json`](docs/measurements/builder.json)) | 4,783,141 |

Fees on onyx-1 are 1 ugnot per 1,000 gas wanted, so the client's 30M gas limit for a step costs 0.03 GNOT.

### The web client, measured

**Lighthouse 13.7.0**, 3 runs per row, median by performance score, in headless Edge (`tools/audit/lighthouse.mjs`; every run in [`docs/measurements/lighthouse.json`](docs/measurements/lighthouse.json), the median reports in [`docs/measurements/lighthouse/`](docs/measurements/lighthouse)):

| Where | Performance | Accessibility | Best practices | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| Live site, mobile | 99 (runs: 99, 100, 99) | 100 | 100 | 100 | 1.72 s | 0 | 4 ms |
| Live site, desktop | 100 (runs: 100, 100, 100) | 100 | 100 | 100 | 0.43 s | 0 | 0 ms |
| Same build served locally, mobile | 100 (runs: 100, 100, 100) | 100 | 100 | 100 | 1.16 s | 0 | 74 ms |
| Same build served locally, desktop | 100 | 100 | 100 | 100 | 0.31 s | 0 | 0 ms |

Measured after lantern mode, the gnomes, the find card and the model view shipped (the model view, the numbers page and the room builder load only when opened). Getting layout shift back to 0 took two fixes found by Lighthouse's own shift audit: the intro's room count now holds two figures' width while it loads, and the survey's legend sits above the list of numbered rooms that arrives after it. Lighthouse 13.7 also scores "agentic browsing": 100 in all 12 runs.

**axe-core 4.14.1**, WCAG 2.0, 2.1 and 2.2 A and AA plus axe's best practices, over every state a visitor can reach (intro, looking around, a room picked on the survey, the rules page, the numbers page with every table open, the diary with explorers and treasures drawn, the model view, the dig page, the room builder with a cell picked and with its code being edited, and signed in and playing), at 390 px and 1440 px (`tools/audit/axe.mjs`): **no violations** on the live site ([`axe.json`](docs/measurements/axe.json), 20 states; signing in needs a wallet) and on the dev build with the dev signer ([`axe-dev-signed-in.json`](docs/measurements/axe-dev-signed-in.json), 16 states). axe leaves text over the survey's drawn cells for a human to check: room names are ink on the sheet (15:1), or pencil for rooms you have not visited (5.8:1); the lantern glow (at most 42 % amber) only lights the room you stand in, which is always visited, and keeps ink at 11:1 or more.

Our own cold-load probe (`web/scripts/vitals.mjs`, 5 runs per row, fresh profile and empty cache, Lighthouse's mobile throttling for "phone"; [`web-vitals.json`](docs/measurements/web-vitals.json)):

| Where | First paint | Largest paint | Layout shift | Blocking time |
|---|---|---|---|---|
| Live site, phone | 1.42 s | 1.70 s (runs 1.13 to 1.84 s) | 0 | 221 ms (runs 128 to 414) |
| Live site, desktop | 0.61 s | 0.61 s (runs 0.52 to 0.81 s) | 0 | 0 ms |
| Same build served locally, phone | 1.21 s | 1.34 s (runs 1.26 to 1.38 s) | 0 | 178 ms (runs 173 to 244) |
| Same build served locally, desktop | 0.44 s | 0.44 s | 0 | 0 ms |

Blocking time on a slowed phone went up from 42 ms when the page started reading the diary, the explorers and where each one stands: this probe counts long tasks for 5 seconds after load, longer than Lighthouse does, and the spread between runs is wide. It is the number to bring down next.

What got it here, each change measured before and after: the fallback fonts are matched to the real ones by measurement (`web/scripts/fallback-metrics.mjs`), which took layout shift on a phone from 0.14 to 0; the intro is drawn from the HTML, a snapshot of the app's first render, which took the local phone LCP from 1.57 s to about 1 s; axe found four kinds of accessibility problem that the Lighthouse score did not (it only checks the first screen), all fixed. When measured, the page loaded 20.7 KB of JavaScript (21.0 KB after the Adena fixes below) and 130 KB in all, fonts included; the room builder (5.1 KB) loads only when the Dig page opens.

Tests: 30 Gno tests and filetests (`gno test ./...` in `gno/`), including dead-Visit panics, minting and taking rules, gates, walks stopping at a refusal, sealing and digging limits; 54 web tests (`npm test` in `web/`) for the value decoder, route plotting, the markdown reader, the diary's reading of world events and its "minutes ago" from block pace, the plain-words labels of the numbers page, the treasure cabinet and the Vault quest checked against real RoomJSON items, furniture from the rooms' real verbs, hat dyes that keep a white initial at 4.5:1, the isometric projection and what a pack gained, the room builder (package names, text that tries to break out of its string, every digging rule in the preflight), the wallet replies Adena really gives (taken from the run above) and the freshness of the first-paint snapshot. One of them reads 500 random routes back the way the world's `ParsePath` does; it caught a real bug, now fixed: a counted step followed by another direction (`3wsw`) was read by the world as the whole run repeated. The builder's output was also deployed to a local gnodev in four variants, hostile text included, and played ([`builder.json`](docs/measurements/builder.json)). `vault/filetests/z1_tour_filetest.gno` plays the whole tour in one filetest.

## Run it locally

You need Go and the gno toolchain (`gno`, `gnokey`, `gnodev`) at v1.8.1-rc.1, and Node 22+.

```sh
# chain with every package loaded
gnodev local -paths gno.land/r/g1qxrget3ve4rcvg89m4cl39r5h6waxr5xy624ee/undercroft/rooms/vault,...

# web client against it (web/.env.development points at 127.0.0.1)
cd web && npm install && npm run dev

# tests
cd gno && gno test ./...
cd web && npm test
```

`web/scripts/dev-signer.mjs` stands in for the Adena extension during development: it signs with a key from a local keybase by running `gnokey`, listens on 127.0.0.1 only, and is never part of a production build. The demo video was filmed this way against onyx-1 (`npm run dev -- --mode onyx`), with `video/scripts/capture.mjs` driving the real web client.

### Tested with the real Adena extension

The live site was also played with Adena v1.23 in Chrome, from a fresh faucet-funded account, with a person signing each transaction: climb down, a step, a Foundry `pull`, deploying the Salt Mine from the room builder, walking into it and using its verb. Six transactions, all on onyx-1 with their hashes in [`adena-e2e.json`](docs/measurements/adena-e2e.json); the deploy used 4,461,322 gas. The run found six bugs that the dev signer could not show, each fixed, tested and redeployed the same day:

- Adena answers "already on that network" (`REDUNDANT_CHANGE_REQUEST`) as a failure; the page now treats it as success.
- Adena returns only a hex hash for a signed call, with no block, gas or result. The page now reads the transaction from the node by its base64 hash once it is in a block, which also catches a call that fails inside the block.
- The chain refuses a package whose files are not sorted by name; gnokey sorts them, Adena does not. The builder sorts them now, and the dev signer refuses unsorted files the way the chain does.
- A click right after load could run before Adena injected itself; the page waits for it.
- Map reads after a deploy could trail the block for more than the 6 s the page waited; it now looks for about 18 s.
- Builder fields edited in quick succession could undo each other (this is why the Salt Mine kept the starter's verb and gift); edits now merge into the latest draft.

## Limits, honestly

- A room that panics aborts the transaction it runs in. Gno has no cross-realm recover in production, so the world cannot catch it; `Return` always works because it never calls room code.
- A room can spend a visitor's gas in a loop. Only that one transaction fails; the map and `Render` never call room code except on that room's own page.
- Package paths are immutable on gno.land, so the world realm cannot be upgraded in place. A new version needs a new path.
- Testnet only. There is no token or economy, by design.
- Sealing is centralised in one warden address for the hackathon.

## Licences

Code: MIT. Fonts in `web/src/fonts` and `video/public/fonts`: Young Serif, Courier Prime and Atkinson Hyperlegible, under the SIL Open Font License ([texts](web/public/licenses)).

Demo video sound: narration generated with ElevenLabs (premade voice "Eric", model Eleven v3) and music generated with Eleven Music (instrumental), both on a paid ElevenLabs plan; `video/scripts/voice.mjs` holds the script, the prompts and the levelling.
