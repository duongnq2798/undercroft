<p align="center"><img src="docs/screenshots/banner.jpg" alt="Undercroft in lantern mode on gno.land mainnet: the parchment survey dark except around the rooms the explorer has surveyed, a gnome standing in Scribe's Alcove, and a card saying “You found Glowcap, minted by the code of Mushroom Grotto: the first ever made”." width="100%"></p>

# Undercroft

**A dungeon under the Gnome Tavern where every room is a smart contract a player deployed, and every step you take is a transaction.**

Built on gno.land for the [Gnome Tavern hackathon](https://dorahacks.io/hackathon/gnome-tavern). **Live on gno.land mainnet (gnoland-1)**; the same packages also run on the onyx-1 testnet, where GNOT is free (add `?net=onyx` to the address).

| | |
|---|---|
| **Play it** | https://duongnq2798.github.io/undercroft/ (works without a wallet for looking around) |
| **Demo video** | [Watch on YouTube](https://youtu.be/NvMCv3pOfw4) (3 min 14 s, 1080p, narrated, with chapters), filmed on gno.land mainnet on 13 December 2026: every play scene is a real transaction ([`filmed-mainnet.json`](docs/measurements/filmed-mainnet.json)). The earlier onyx-1 cut is the [mp4 on the v2.0 release](https://github.com/duongnq2798/undercroft/releases/download/v2.0/undercroft-demo.mp4). |
| **The world realm on gnoweb** | [gno.land/r/g1qxrget3ve4rcvg89m4cl39r5h6waxr5xy624ee/undercroft](https://gno.land/r/g1qxrget3ve4rcvg89m4cl39r5h6waxr5xy624ee/undercroft) (mainnet) · [testnet copy on onyx-1](https://onyx.testnets.gno.land/r/g1qxrget3ve4rcvg89m4cl39r5h6waxr5xy624ee/undercroft) |
| **Every number, with its transaction** | [`docs/measurements`](docs/measurements) |

<a href="https://youtu.be/NvMCv3pOfw4"><img src="docs/screenshots/video-strip.png" alt="Four frames from the demo video: Agricola's 1556 woodcut of mine shafts; a new explorer's gnome at the Trapdoor in lantern mode, about to step south on mainnet; the card for a Glowcap minted by the Mushroom Grotto's code, the second ever made; the room builder's rule checks beside a note that a new room on mainnet waits for gno.land's approval." width="100%"></a>

<sub>Frames from the demo: where the idea comes from, a step filmed live on gno.land mainnet, a find, and the room builder. Click to play.</sub>

## Contents

1. [In one minute](#in-one-minute)
2. [What it looks like](#what-it-looks-like)
3. [How to play, step by step](#how-to-play-step-by-step)
4. [What is down there now](#what-is-down-there-now)
5. [Dig a room](#dig-a-room)
6. [How it works](#how-it-works)
7. [Where the idea comes from](#where-the-idea-comes-from)
8. [Measured on mainnet and onyx-1](#measured-on-mainnet-and-onyx-1)
9. [Tests](#tests)
10. [Run it locally](#run-it-locally)
11. [Limits, honestly](#limits-honestly)
12. [Credits and licences](#credits-and-licences)

## In one minute

- **What it is.** A shared grid of rooms under the tavern floor. Each room is a realm (a Gno smart contract) written and deployed by whoever dug it. A room can greet you by name, hand you an item only it can make, ask you a riddle, or refuse to let you in. Moving, acting and offering items are transactions on gno.land mainnet (gnoland-1); a testnet copy on onyx-1 lets anyone play for free.
- **Why it needs gno.land.** Rooms by different authors compose without anyone's permission: the Clockwork Door imports the Brass Foundry's realm and opens only for holders of the Foundry's key. Gno's realms, imports and `cross` calls make that a few lines of code, and the chain keeps everyone honest.
- **Why a stranger's room is safe to walk into.** Room code never gets your wallet. The world realm hands it a `Visit`, a pass that dies when the call returns, and checks every rule in [`visit.gno`](gno/r/undercroft/visit.gno): a room may only mint its own items, only take what you offered it, and can never trap you (`Return` walks you home without running any room's code).
- **Why it is fun to look at.** Climb down and the page goes dark: the map becomes fog except where your lantern has been. You are a gnome on the map, waiting at the door until your block lands. Finds open a chest with what the chain says about them. A model view raises the map into a little isometric diorama, furnished from each room's own verbs. Every picture is drawn from chain data, never from a mock-up.
- **How to add to it.** The **Dig a room** page writes the Gno for a new room from a short form, checks it against the world's rules, and deploys it as your own realm with one Adena signature.

## What it looks like

Every screenshot below is the live app reading gno.land mainnet (gnoland-1) on 13 December 2026, around block 2,247,800. The signed-in ones show the real record of the explorer who played the 19-transaction mainnet tour (*Mason of the Grotto*, [`mainnet-tour.tsv`](docs/measurements/mainnet-tour.tsv)), opened read-only with the development build's `?as=` view, so nothing was signed to take them. `DOCS_ONLY=1 node video/scripts/game.mjs gallery` and `… as` retake them.

| | |
|---|---|
| ![The first screen: a painted cross-section of the cellar under the tavern floor, a gnome on the ladder with a lantern, the question “What's under the tavern?”, the two buttons and the live count of rooms, authors and block](docs/screenshots/home.jpg) **The first screen.** A painting of the way down, one question, and a line read from the chain: 8 rooms by 2 authors at the current block. | ![Lantern mode: the parchment survey dark except around the rooms this explorer has surveyed, the gnome standing in Scribe's Alcove, and the room's painting and text beside it](docs/screenshots/play-lantern.jpg) **Lantern mode.** Signed in, the survey is dark except what you have surveyed and what your lantern reaches through the doors. |
| ![A find card: a chest opens under the Glowcap's mark, “You found Glowcap. Minted by the code of Mushroom Grotto: the first ever made”](docs/screenshots/find.jpg) **A find.** When a transaction puts something in your pack, a chest opens with the room that minted it and how many have ever been made. | ![The model view: rooms as isometric blocks with furniture, a lever in the Foundry, a well, mushrooms, a gear on the Clockwork Door, a gnome at a desk](docs/screenshots/model.jpg) **Model view.** The same rooms raised in 2.5D. A lever where you `pull`, a well where you `answer`, mushrooms where you `pick`. |
| ![The treasure cabinet: a painting of the treasures on a shelf, four items the rooms can make, each stamped “In your pack”, a tally of 8 of 8 rooms explored and 4 of 4 treasures held, and the way to the Vault](docs/screenshots/play-cabinet.jpg) **Treasures below.** Every item the rooms can mint, read from the rooms themselves, with your finds stamped and the Vault quest ticked from your own record. | ![The room builder: a pencilled cell at (1, -1) on the survey named Lamplighter's Stair, and the form that becomes its code](docs/screenshots/dig.jpg) **Dig a room.** Pick a free cell, describe the room, and the page writes the realm you deploy. |

<p align="center"><img src="docs/screenshots/phone-home.jpg" alt="Undercroft on a phone: the question over the painting of the gnome on the ladder, the two buttons, and how a visit works" width="300">&nbsp;&nbsp;<img src="docs/screenshots/phone-survey.jpg" alt="The parchment survey on a phone, with its key, the numbered rooms and the diary below" width="300"></p>
<p align="center"><em>On a phone (390 px wide). Every page works by touch and by keyboard.</em></p>

## How to play, step by step

### 1. Look around first (no wallet needed)

Open https://duongnq2798.github.io/undercroft/ and press **Look around first**. Pick any room on the survey to read what a passer-by sees there, who wrote it, what it can make, and a link to its code on gnoweb. Nothing is signed while you look.

![Looking around: the Mushroom Grotto picked on the survey, its painting, its text, who wrote it, and the Glowcap it makes](docs/screenshots/room.jpg)

### 2. Get a wallet and some GNOT

1. Install the [Adena](https://www.adena.app/) browser extension and create an account. Keep its recovery phrase to yourself; the page never asks for it.
2. On **mainnet** (the default) you need a little GNOT of your own; a long visit fits in 1 GNOT. To play for free, open the page with `?net=onyx` and take testnet GNOT for **onyx-1** from the [gno.land faucet hub](https://faucet.gno.land/).
3. When you climb down, the page asks Adena to switch to the page's network (gnoland-1, or onyx-1 with `?net=onyx`) if it is on another one.

What it costs: each step or action is one transaction with a fixed **0.03 GNOT** fee (gas measured on mainnet at 11.5M to 17.8M per action, limit 30M). Your first visit also leaves a storage deposit of about **0.53 GNOT** for your pack and log.

### 3. Climb down

Press **Climb down with Adena** and approve the transaction. You land in **The Trapdoor**, whose code hands every newcomer a **Lantern**. The page goes dark: you are in lantern mode.

![Signed in: the compass, the room's own verb, the free-form verb box, and the pack with the Lantern, Brass Key, Well Token and Glowcap, each with its mark](docs/screenshots/play-scene.jpg)

### 4. Walk

- **One room at a time:** press **N**, **E**, **S** or **W** (buttons or keys). Each step is one transaction. Your gnome walks to that door and waits there, with a “…”, until the block lands; then the room you walked into is inked on the survey and drawn in the scene card.
- **Many rooms at once:** click a room on the survey. The page plots a route through open doors and shows it; **Pace** walks all of it in one transaction (on mainnet five rooms cost 59 % less gas than five single steps). Every door on the way still runs its own check, so a room can stop you part way.
- **Home:** the **⌂** button climbs back to the Trapdoor from anywhere. It runs no room code, so no room can stop it.

![A route plotted from Scribe's Alcove to the Vault of Three: a dotted line through four rooms and the Pace 4 steps button](docs/screenshots/play-route.jpg)

### 5. Do things

Rooms with verbs show them as buttons; the free form takes any verb plus words, for rooms that understand more. Every reply is written by the room's own code.

| Room | Try | What its code does |
|---|---|---|
| Brass Foundry | `pull` | Three pulls on three different blocks cast a **Brass Key**. |
| Riddle Well | `answer` + your guess | The riddle is in the room. Only the answer's sha256 is in the code. Right answer: a **Well Token**. |
| Echo Cellar | `shout` + words | The next visitor hears what you shouted. |
| Scribe's Alcove | `write` + words | Keeps the last eight lines on the wall. |
| Mushroom Grotto | `pick`, `eat` | **Glowcaps** regrow with block height. |
| Cartographer's Nook | `trace` | A **Survey Rubbing**, once each. |
| Salt Mine | `take` | A **Glow Jar**, once each. |

Items in your pack can be offered to the room you are in with **Use here**; a room can only take what you offer.

### 6. The way to the Vault

The oldest puzzle down here is built from three rooms by the same hand, and the **Treasures below** card ticks it off from your own record on chain:

1. Take a **Lantern** (the Trapdoor gives you one).
2. Cast the **Brass Key** in the Foundry (three pulls, three blocks).
3. Earn the **Well Token** at the Riddle Well.
4. Walk east through the **Clockwork Door** (it reads the Foundry's key) into the **Vault of Three**, which checks all three and carves your name on its wall.

![The model view in lantern mode: every room this explorer has surveyed is lit (unseen ones stay dark); Scribe's Alcove, where the gnome stands, and the Vault of Three, picked, are labelled on their blocks](docs/screenshots/play-model.jpg)

### 7. Look at it another way

- **Model** (top of the survey) raises the map into an isometric diorama. Hover or tab to a room for its name; the room you stand in is also drawn that way when you arrive.
- **What the numbers say** ([`#numbers`](https://duongnq2798.github.io/undercroft/#numbers)) explains, for someone who has never used a blockchain, how the world grew, what each move costs, and why a walk is cheaper. Every chart has a table view and a glossary.

![What the numbers say: the gas of each of the tour's 19 moves, and the walk-versus-steps comparison](docs/screenshots/numbers-charts.jpg)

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

### In the browser: write a living room

1. Climb down with Adena, then open **Dig a room** (footer or top bar).
2. Click a dotted cell on the survey. The room is pencilled in there, in lantern ink, and its name follows what you type.
3. Fill in the form: a name, one line for the survey, what a visitor reads the first time and when they come back (`{you}` becomes their name), and optionally a verb, its reply, and a gift the verb hands out once.
4. Read the realm it becomes, line by line, beside the form. You can edit the code by hand.
5. Check the list under the code. Before you sign, the page checks the same rules the world will: the cell is free and touches a room, the package path is free, you are under the room limit and past the cool-down.
6. Press **Deploy**. Adena shows the fee and storage deposit, deploys the package (`/vm.m_addpkg`) to `gno.land/r/<your address>/<name>`, and the survey inks the room in with the next block.

![The realm the builder writes for Lamplighter's Stair, with every digging rule checked](docs/screenshots/dig-code.jpg)

The generator is [`web/src/builder.ts`](web/src/builder.ts). Every piece of text goes into the Go source as a quoted literal, so quotes, backticks or newlines in a description cannot change the code (tested with hostile text, and deployed that way to a local gnodev: [`builder.json`](docs/measurements/builder.json)).

### In the browser: carve a chamber

One transaction, a name and up to 700 characters of text. No code.

### From the command line: your own realm

Your realm's `init` digs itself in. The smallest one:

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

Then `gnokey maketx addpkg -pkgpath gno.land/r/<your address>/myroom ...`. A fuller template with a verb and an item is in [`examples/myroom`](examples/myroom); the seed rooms in [`gno/r/rooms`](gno/r/rooms) show gates, items and state. A room implements `Look`, and optionally `Act` (custom verbs), `Admit` (a door) and `Verbs` (hints for the UI).

## How it works

```mermaid
sequenceDiagram
    actor You
    participant Page as Web page (static, no server)
    participant Adena
    participant World as World realm (undercroft)
    participant Room as A room's realm (someone else's code)
    You->>Page: press E
    Page->>Adena: /vm.m_call Go("e")
    Adena->>World: signed transaction
    World->>Room: Admit(visit)? then Look(visit)
    Room-->>World: its text, and items through visit.Give
    Note over World,Room: the Visit dies when the call returns
    World-->>Page: next block: PlayerJSON, RoomJSON (abci_query)
    Page-->>You: the gnome steps through, the room is inked
```

```
gno/p/atlas            pure package: grid, directions, path parsing, the SVG survey
gno/r/undercroft       the world realm: rooms, players, items, Visits, render, JSON API
gno/r/rooms/*          seed rooms, each its own realm
examples/myroom        copy-me template
web/                   the web client (Vite + Preact + TypeScript)
video/                 the demo video (Remotion), filmed from the live app
scripts/               deploy and measured-tour scripts (gnokey)
docs/                  design spec, measurements, screenshots
```

- **World realm.** Players, rooms and items live in `avl` trees. Every call into room code creates a fresh `Visit`; its methods are declared in the world realm, so the rules run with the world's storage, and a stored Visit panics when used. A busy flag blocks re-entry while room code runs.
- **No chain SDK in the browser.** The page reads with plain JSON-RPC `abci_query` (`vm/qeval` of `MapJSON()`, `PlayerJSON(addr)` and friends) and writes only through Adena's injected API (`/vm.m_call` to play, `/vm.m_addpkg` to deploy a room). 28.6 KB of JavaScript on the wire; the room builder (5.1 KB), the numbers page (6.9 KB) and the model view (3.3 KB) load only when opened. No server, no trackers, no cookies.
- **Pictures from data.** A gnome's hat colour comes from a hash of the explorer's address; a room's furniture from its own verbs (`pull` → lever, `answer` → well, `pick` → mushrooms); the fog from the rooms you have surveyed; a find card's count from the room's `minted` counter, which only that room's code can raise. All of it is in [`web/src/look.ts`](web/src/look.ts) and [`web/src/treasure.ts`](web/src/treasure.ts), with tests.
- **Text from strangers is data.** Room text goes through a small markdown reader that only knows paragraphs, quotes, lists and emphasis. It never produces links, images or HTML.
- **gnoweb works too.** `Render` draws the survey as SVG and has pages for each room, each player, items, the ledger and a builder guide.

## Where the idea comes from

Undercroft borrows from five centuries of people drawing what lies under the ground. The demo video opens with these pictures; all are public domain or openly licensed (credits below).

| | |
|---|---|
| <img src="video/public/research/agricola-1556.jpg" alt="A woodcut cross-section of mine shafts and a tunnel, with windlasses on the surface" width="260"> | **Cross-sections.** Georgius Agricola's *De re metallica* (1556) drew mines as cuts through the hill: shafts, ladders and tunnels under the houses. The Undercroft's first screen is the same cut, under a tavern floor. |
| <img src="video/public/research/paracelsus.jpg" alt="An engraved portrait of Paracelsus" width="260"> | **Gnomes.** Paracelsus is credited with the word *gnomus*: an earth spirit that moves through rock the way a fish moves through water. Our explorers are gnomes for that reason: they live in the rock. |
| <img src="video/public/research/undercroft-york.jpg" alt="A vaulted stone undercroft with columns and a small barred window" width="260"> | **An undercroft** is the vaulted room under a building, like this one beneath St Leonard's Hospital in York. Rooms in the game have floors, back walls and doors drawn the same way. |
| <img src="video/public/research/bishop-map-1842.jpg" alt="Stephen Bishop's hand-drawn 1842 map of Mammoth Cave" width="260"> | **Surveys.** Stephen Bishop, an enslaved guide at Mammoth Cave, Kentucky, explored and mapped miles of it; his map of the explored parts was drawn in 1842 and published in 1845. The game's map is a survey in his spirit: you only see what has been walked. |
| <img src="video/public/research/colossal-cave.jpg" alt="Printouts of the original Colossal Cave Adventure source code at the Digital Game Museum" width="260"> | **Text adventures.** Will Crowther, a programmer who surveyed part of the Mammoth Cave system with the Cave Research Foundation, turned that survey into *Colossal Cave Adventure* (1975–76), written in Fortran; Don Woods expanded it. A room that answers `shout` or `answer` is a descendant of that game. The difference here: every room has a different author, and the chain enforces the rules between them. |

## Measured on mainnet and onyx-1

Every number below is from [`docs/measurements`](docs/measurements): the same 19-transaction tour played with `scripts/tour.sh` on both chains, and the deployment with `scripts/deploy.sh`. Each row has its transaction hash; look any of them up at `https://rpc.gno.land/tx?hash=<hash, URL-encoded>` (mainnet) or `https://rpc.onyx.testnets.gno.land/tx?hash=...` (onyx-1).

| What | Gas used on gnoland-1 ([tour](docs/measurements/mainnet-tour.tsv), [deploy](docs/measurements/mainnet-deploy.tsv)) | Gas used on onyx-1 ([tour](docs/measurements/onyx-tour.tsv), [deploy](docs/measurements/onyx-deploy.tsv)) |
|---|---|---|
| Enter (first visit; stores about 5,330 bytes, a 0.53 GNOT storage deposit) | 18,470,353 | 17,853,587 |
| One step (`Go`), 6 measured | 14.4M to 17.8M | 14.3M to 17.7M |
| A verb (`Do pull`, `Do shout`, ...) | 11.5M to 15.5M | 11.5M to 15.5M |
| Walk five rooms in one transaction (`ss3e`) | 29,855,726 | 30,010,457 |
| Deploy the world realm | 80,472,081 | 80,471,988 |
| Deploy a seed room | 4.6M to 9.6M | 4.6M to 9.6M |
| Deploy a room written in the browser builder (Cartographer's Nook, [`builder.json`](docs/measurements/builder.json)) | | 4,783,141 |

Fees on both chains are 1 ugnot per 1,000 gas wanted, so the client's 30M gas limit for a step costs 0.03 GNOT. The mainnet tour (60M gas wanted per transaction) cost its player 2.483 GNOT in all: 1.14 GNOT in fees and 1.343 GNOT of storage deposit for the 13,430 bytes it left behind (a pack, a log, a key, a glowcap, a line on the wall). On mainnet a deploy's gas does not include the package's `init`, which runs later when the package approver enables it; enabling the Grotto took a 1.79 GNOT storage deposit from its author. The demo video's session, filmed on mainnet on 13 December by a new explorer, agrees with the tour: a step used 14.9M to 17.8M gas, the Glowcap and the Brass Key 12.6M and 15.4M, and its nine transactions cost 1.38 GNOT in all ([`filmed-mainnet.json`](docs/measurements/filmed-mainnet.json)).

### The web client, measured

**Lighthouse 13.7.0**, 3 runs per row, median by performance score, in headless Edge (`tools/audit/lighthouse.mjs`; every run in [`lighthouse.json`](docs/measurements/lighthouse.json), the median reports in [`docs/measurements/lighthouse/`](docs/measurements/lighthouse)):

| Where | Performance | Accessibility | Best practices | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| Live site, mobile | 99 (runs: 99, 100, 99) | 100 | 100 | 100 | 1.72 s | 0 | 4 ms |
| Live site, desktop | 100 (runs: 100, 100, 100) | 100 | 100 | 100 | 0.43 s | 0 | 0 ms |
| Same build served locally, mobile | 100 (runs: 100, 100, 100) | 100 | 100 | 100 | 1.16 s | 0 | 74 ms |
| Same build served locally, desktop | 100 | 100 | 100 | 100 | 0.31 s | 0 | 0 ms |

Measured after lantern mode, the gnomes, the find card and the model view shipped. Getting layout shift back to 0 took two fixes found by Lighthouse's own shift audit: the intro's room count now holds two figures' width while it loads, and the survey's legend sits above the list of numbered rooms that arrives after it. Lighthouse 13.7 also scores "agentic browsing": 100 in all 12 runs.

**axe-core 4.14.1**, WCAG 2.0, 2.1 and 2.2 A and AA plus axe's best practices, over every state a visitor can reach, at 390 px and 1440 px (`tools/audit/axe.mjs`): **no violations** on the live site ([`axe.json`](docs/measurements/axe.json), 20 states; signing in needs a wallet) and on the dev build with the dev signer ([`axe-dev-signed-in.json`](docs/measurements/axe-dev-signed-in.json), 16 states). axe leaves text over the survey's drawn cells for a human to check: room names are ink on the sheet (15:1), or pencil for rooms you have not visited (5.8:1); the lantern glow (at most 42 % amber) only lights the room you stand in, which is always visited, and keeps ink at 11:1 or more.

Our own cold-load probe (`web/scripts/vitals.mjs`, 5 runs per row, fresh profile and empty cache, Lighthouse's mobile throttling for "phone"; [`web-vitals.json`](docs/measurements/web-vitals.json)):

| Where | First paint | Largest paint | Layout shift | Blocking time |
|---|---|---|---|---|
| Live site, phone | 1.42 s | 1.70 s (runs 1.13 to 1.84 s) | 0 | 221 ms (runs 128 to 414) |
| Live site, desktop | 0.61 s | 0.61 s (runs 0.52 to 0.81 s) | 0 | 0 ms |
| Same build served locally, phone | 1.21 s | 1.34 s (runs 1.26 to 1.38 s) | 0 | 178 ms (runs 173 to 244) |
| Same build served locally, desktop | 0.44 s | 0.44 s | 0 | 0 ms |

Blocking time on a slowed phone went up from 42 ms when the page started reading the diary, the explorers and where each one stands: this probe counts long tasks for 5 seconds after load, longer than Lighthouse does, and the spread between runs is wide. It is the number to bring down next.

What got it here, each change measured before and after: the fallback fonts are matched to the real ones by measurement (`web/scripts/fallback-metrics.mjs`), which took layout shift on a phone from 0.14 to 0; the intro is drawn from the HTML, a snapshot of the app's first render, which took the local phone LCP from 1.57 s to about 1 s; axe found four kinds of accessibility problem that the Lighthouse score did not (it only checks the first screen), all fixed.

### Tested with the real Adena extension

The live site was also played with Adena v1.23 in Chrome, from a fresh faucet-funded account, with a person signing each transaction: climb down, a step, a Foundry `pull`, deploying the Salt Mine from the room builder, walking into it and using its verb. Six transactions, all on onyx-1 with their hashes in [`adena-e2e.json`](docs/measurements/adena-e2e.json); the deploy used 4,461,322 gas. The run found six bugs that the dev signer could not show, each fixed, tested and redeployed the same day:

- Adena answers "already on that network" (`REDUNDANT_CHANGE_REQUEST`) as a failure; the page now treats it as success.
- Adena returns only a hex hash for a signed call, with no block, gas or result. The page now reads the transaction from the node by its base64 hash once it is in a block, which also catches a call that fails inside the block.
- The chain refuses a package whose files are not sorted by name; gnokey sorts them, Adena does not. The builder sorts them now, and the dev signer refuses unsorted files the way the chain does.
- A click right after load could run before Adena injected itself; the page waits for it.
- Map reads after a deploy could trail the block for more than the 6 s the page waited; it now looks for about 18 s.
- Builder fields edited in quick succession could undo each other (this is why the Salt Mine kept the starter's verb and gift); edits now merge into the latest draft.

## Tests

- **30 Gno tests and filetests** (`gno test ./...` in `gno/`): dead-Visit panics, minting and taking rules, gates, walks stopping at a refusal, sealing and digging limits. `vault/filetests/z1_tour_filetest.gno` plays the whole tour in one filetest.
- **96 web tests** (`npm test` in `web/`): the value decoder, route plotting, the markdown reader, the diary's reading of world events and its "minutes ago" from block pace, the plain-words labels of the numbers page, the treasure cabinet and the Vault quest checked against real RoomJSON items, furniture from the rooms' real verbs, hat dyes that keep a white initial at 4.5:1, the isometric projection and what a pack gained, the room builder (package names, text that tries to break out of its string, every digging rule in the preflight), the wallet replies Adena really gives, mainnet as the default network with `?net=onyx` for the testnet copy, receipts that open on the chain they were recorded on, chain calls retried only when the failure is the network's and never when a room refused, paintings that only the house's own rooms get (a stranger copying a name gets none) and their image files kept within size budgets, the demo player (YouTube's privacy-enhanced domain, created only when Watch is pressed), and the freshness of the first-paint snapshot.
- One test reads 500 random routes back the way the world's `ParsePath` does. It caught a real bug, now fixed: a counted step followed by another direction (`3wsw`) was read by the world as the whole run repeated.

## Run it locally

You need Go and the gno toolchain (`gno`, `gnokey`, `gnodev`) at v1.8.1-rc.1, and Node 22+.

```sh
# a local chain with every package loaded
gnodev local -paths gno.land/r/g1qxrget3ve4rcvg89m4cl39r5h6waxr5xy624ee/undercroft/rooms/vault,...

# the web client against it (web/.env.development points at 127.0.0.1)
cd web && npm install && npm run dev

# tests
cd gno && gno test ./...
cd web && npm test
```

`web/scripts/dev-signer.mjs` stands in for the Adena extension during development: it signs with a key from a local keybase by running `gnokey`, listens on 127.0.0.1 only, and is never part of a production build. The screenshots and the demo video were filmed this way against onyx-1 (`npm run dev -- --mode onyx`), with [`video/scripts/game.mjs`](video/scripts/game.mjs) and [`video/scripts/capture.mjs`](video/scripts/capture.mjs) driving the real web client in headless Edge.

## Limits, honestly

- A room that panics aborts the transaction it runs in. Gno has no cross-realm recover in production, so the world cannot catch it; `Return` always works because it never calls room code.
- A room can spend a visitor's gas in a loop. Only that one transaction fails; the map and `Render` never call room code except on that room's own page.
- Package paths are immutable on gno.land, so the world realm cannot be upgraded in place. A new version needs a new path.
- There is no token or economy, by design; GNOT only pays gas and storage.
- On mainnet a new package is parked until gno.land's package approver enables it (the inert code submission policy, about an hour after review), so a room dug from the browser appears on the survey after approval, not with the next block. The Dig page says so; on onyx-1 rooms appear at once.
- On mainnet the Mushroom Grotto lives at `gno.land/r/g14vqqfw7m9u2ajd9utec37hyx9gsj87cchxn6u2/grotto2`. The first submission, at `.../grotto`, was not enabled after eight hours; its deployer held only 0.92 GNOT for the storage deposit charged when a package is enabled. The same source was submitted again under a new path (Gno wants the package name to match, so it is `package grotto2`), after a 5 GNOT top-up. Both transactions are in [`mainnet-deploy.tsv`](docs/measurements/mainnet-deploy.tsv).
- Sealing is centralised in one warden address for the hackathon.

## Credits and licences

- **Code:** MIT.
- **Illustrations** in `web/public/art` (the hero, the room paintings and the section pictures): AI-generated on Higgsfield (GPT Image 2.6 and Seedream 5.0), from the prompts and shot list in [`docs/design/assets.md`](docs/design/assets.md). The cover and the BUIDL logo in `docs/cover` are cut from the same paintings. They are not covered by the MIT licence of the code.
- **Fonts** in `web/src/fonts` and `video/public/fonts`: Young Serif, Courier Prime and Atkinson Hyperlegible, under the SIL Open Font License ([texts](web/public/licenses)).
- **Demo video sound:** narration generated with ElevenLabs (premade voice "Eric", model Eleven v3) and music generated with Eleven Music (instrumental), on a paid ElevenLabs plan; [`video/scripts/voice.mjs`](video/scripts/voice.mjs) holds the script, the prompts and the levelling.
- **Historical images** (in `video/public/research`, from Wikimedia Commons; full list in [`research.json`](video/src/data/research.json)):

| Image | By | Licence |
|---|---|---|
| [Shafts and a tunnel, *De re metallica*](https://commons.wikimedia.org/wiki/File:De_re_metallica_-_mining_equipment_(125711378).jpg) | Georgius Agricola, 1556 | Public domain |
| [Paracelsus](https://commons.wikimedia.org/wiki/File:Paracelsus-03.jpg) | Augustin Hirschvogel | Public domain |
| [He played until the room was entirely filled with gnomes](https://commons.wikimedia.org/wiki/File:He_played_until_the_room_was_entirely_filled_with_gnomes.jpg) | Arthur Rackham | Public domain |
| [Undercroft of St Leonard's Hospital, York](https://commons.wikimedia.org/wiki/File:St._Leonard_Hospital_Undercroft_York.jpg) | Kaly99 | [CC BY 2.5](https://creativecommons.org/licenses/by/2.5/) |
| [Map of the explored parts of the Mammoth Cave](https://commons.wikimedia.org/wiki/File:Stephen_Bishop_1842_Map_of_Mammoth_Cave,_Kentucky_-_Hi-Res.jpg) | Stephen Bishop, 1842 | Public domain |
| [Mammoth Cave, the Historic Entrance](https://commons.wikimedia.org/wiki/File:Mammoth_Cave_National_Park_HISTORIC.jpg) | National Park Service | Public domain |
| [Will Crowther, 2012](https://commons.wikimedia.org/wiki/File:Will_Crowther_Fall_2012.jpg) | Nancy Crowther | CC0 |
| [Colossal Cave Adventure (1975-76)](https://commons.wikimedia.org/wiki/File:Colossal_Cave_Adventure_(1975-76)_(6120454165).jpg) | Digital Game Museum | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |

Three images were resized to 1440 px wide; none were otherwise changed.
