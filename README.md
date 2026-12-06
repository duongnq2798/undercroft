# Undercroft

**A dungeon under the Gnome Tavern where every room is a smart contract someone deployed, and every step you take is a transaction.**

Live on gno.land testnet **onyx-1**.

| | |
|---|---|
| Play it | https://duongnq2798.github.io/undercroft/ |
| Demo video (2 min 42 s) | [`undercroft-demo.mp4`](https://github.com/duongnq2798/undercroft/releases/download/v1.0/undercroft-demo.mp4) ([release](https://github.com/duongnq2798/undercroft/releases/tag/v1.0)) |
| World realm on gnoweb | [gno.land/r/g1qxrget3ve4rcvg89m4cl39r5h6waxr5xy624ee/undercroft](https://onyx.testnets.gno.land/r/g1qxrget3ve4rcvg89m4cl39r5h6waxr5xy624ee/undercroft) |
| Built for | [Gnome Tavern on DoraHacks](https://dorahacks.io/hackathon/gnome-tavern) |

## In one minute

- **What it does.** You climb down from the tavern into a shared grid of rooms. Each room is a realm (a Gno smart contract) written and deployed by whoever dug it. A room can greet you, hand you an item it made, ask you a riddle, or refuse to let you in. Moving, acting and offering items are transactions on onyx-1.
- **Why you can trust a stranger's room.** Room code never gets your wallet. The world realm hands it a `Visit`, a capability that dies when the call returns, and checks every rule in [`visit.gno`](gno/r/undercroft/visit.gno): a room may only mint its own items, may only take what you offered it, and can never trap you (`Return` walks you home without running any room's code). The warden can seal a room that abuses visitors.
- **How to start.** Open the page, look around without a wallet, then press **Climb down with Adena**. A step costs a 0.03 testnet GNOT fee; testnet GNOT is free from the faucet.

## What is down there now

Eight rooms by two authors. Six seed rooms belong to the warden address; the Mushroom Grotto was dug from a second address to show that digging needs nobody's permission.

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

The Door reading the Foundry's key is the point of the design: rooms by different authors compose, because an item minted by one realm can be checked by another.

## Dig a room

New rooms must touch an existing one (an orthogonal neighbour). Two ways:

1. **Carve a chamber** from the web page: one transaction, a name and up to 700 characters of text. No code.
2. **Deploy a living room**: your own realm whose `init` digs itself in. The smallest one:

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

A room implements `Look`, and optionally `Act` (custom verbs), `Admit` (a door), and `Verbs` (hints for the UI). One address may dig 4 rooms, 30 blocks apart.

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
- **No chain SDK in the browser.** The page reads with plain JSON-RPC `abci_query` (`vm/qeval` of `MapJSON()`, `PlayerJSON(addr)` and friends) and writes only through Adena's injected API (`/vm.m_call`). 19.1 KB of JavaScript on the wire. No server, no trackers, no cookies.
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

Fees on onyx-1 are 1 ugnot per 1,000 gas wanted, so the client's 30M gas limit for a step costs 0.03 GNOT.

### The web client, measured

Median of 5 cold loads each (fresh profile, empty cache) in headless Edge, with `web/scripts/vitals.mjs`. "Phone" uses Lighthouse's mobile settings: CPU slowed 4×, 150 ms round trips, 1.6 Mbit/s. Raw runs: [`docs/measurements/web-vitals.json`](docs/measurements/web-vitals.json). This is our own probe over the DevTools protocol, not a Lighthouse score.

| Where | First paint | Largest paint | Layout shift | Blocking time |
|---|---|---|---|---|
| Live site, phone | 2.06 s | 2.24 s | 0 | 42 ms |
| Live site, desktop | 1.57 s | 1.57 s | 0 | 0 ms |
| Same build served locally, phone | 0.76 s | 0.90 s | 0 | 38 ms |
| Same build served locally, desktop | 0.28 s | 0.28 s | 0 | 0 ms |

The gap between the two is the network from our machine to GitHub Pages; the live runs varied from 1.7 s to 3.8 s. Two changes got here: the fallback fonts are matched to the real ones by measurement (`web/scripts/fallback-metrics.mjs`), which took layout shift on a phone from 0.14 to 0; and the intro is drawn from the HTML, a snapshot of the app's first render, which took the local phone LCP from 1.57 s to 0.90 s. The page loads 19.1 KB of JavaScript and 128 KB in all, fonts included. The browser's accessibility tree has no button, link or field without a name.

Tests: 30 Gno tests and filetests (`gno test ./...` in `gno/`), including dead-Visit panics, minting and taking rules, gates, walks stopping at a refusal, sealing and digging limits; 20 web tests (`npm test` in `web/`) for the value decoder, route plotting, the markdown reader and the freshness of the first-paint snapshot. `vault/filetests/z1_tour_filetest.gno` plays the whole tour in one filetest.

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

## Limits, honestly

- A room that panics aborts the transaction it runs in. Gno has no cross-realm recover in production, so the world cannot catch it; `Return` always works because it never calls room code.
- A room can spend a visitor's gas in a loop. Only that one transaction fails; the map and `Render` never call room code except on that room's own page.
- Package paths are immutable on gno.land, so the world realm cannot be upgraded in place. A new version needs a new path.
- Testnet only. There is no token or economy, by design.
- Sealing is centralised in one warden address for the hackathon.

## Licences

Code: MIT. Fonts in `web/src/fonts` and `video/public/fonts`: Young Serif, Courier Prime and Atkinson Hyperlegible, under the SIL Open Font License ([texts](web/public/licenses)).
