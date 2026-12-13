# DoraHacks BUIDL: submission text

Copy each block into the matching field of the BUIDL form.

## Name

Undercroft

## Tagline (one line)

A dungeon under the Gnome Tavern where every room is a realm someone deployed, and every step is a transaction on gno.land.

## Links

- Live app: https://duongnq2798.github.io/undercroft/
- Repository: https://github.com/duongnq2798/undercroft
- Demo video: https://youtu.be/NvMCv3pOfw4 (3 min 14 s, 1080p, English narration and music, with chapters: where the idea comes from, then play filmed live on gno.land mainnet by a new explorer, nine real transactions)
- World realm on gnoweb (mainnet): https://gno.land/r/g1qxrget3ve4rcvg89m4cl39r5h6waxr5xy624ee/undercroft
- Network: gno.land mainnet (gnoland-1); the same packages also run on the onyx-1 testnet (`?net=onyx`, free GNOT)

## Description

Mainnet deployment link: https://gno.land/r/g1qxrget3ve4rcvg89m4cl39r5h6waxr5xy624ee/undercroft
Mainnet realm or package path: gno.land/r/g1qxrget3ve4rcvg89m4cl39r5h6waxr5xy624ee/undercroft

**What it is.** Undercroft is a shared dungeon on gno.land. You climb down a trapdoor from the tavern into a grid of rooms. Each room is its own realm, written and deployed by whoever dug it. A room can greet you, give you an item it made, ask a riddle, remember what the last visitor shouted, or refuse to let you in. Walking, acting and offering items are transactions on gno.land mainnet (gnoland-1); a testnet copy on onyx-1 lets anyone play for free.

**Why it is a Gno project, not a game with a chain attached.** Rooms are realms that import each other. The Clockwork Door imports the Brass Foundry and opens only for holders of the Foundry's key; the Vault of Three wants items from three different rooms. Rooms by different authors compose, because an item minted by one realm can be checked by another. Anyone can dig the next room without permission: the Mushroom Grotto was deployed from a second address.

**Write a room in the browser.** The Dig page turns a short form into a realm: pick a dotted cell on the survey and the room is pencilled in there as you type its name; the page writes the Gno (every piece of text goes in as a quoted literal), previews what a visitor will read, lets you edit the code by hand, and checks the world's digging rules before you sign. Adena deploys it with `/vm.m_addpkg` to your own namespace, and the survey inks it in with the next block. The Cartographer's Nook on onyx-1 was made this way, from a third address (4.78M gas). The Salt Mine was then made the same way on the live site with the real Adena extension, from a fourth address (4.46M gas); that run, six transactions with their hashes, found six wallet-integration bugs the dev signer could not, all fixed the same day (`docs/measurements/adena-e2e.json`).

**How a stranger's code is kept safe.** Room code never receives your wallet. The world realm hands each call a `Visit`, a capability that dies when the call returns. Its methods live in the world realm, so the rules run with the world's storage: a room may only mint its own items, may only take what you offered, and cannot trap you, because `Return` walks you home without running any room code. A busy flag blocks re-entry, and the warden can seal a room that abuses visitors.

**What we built.**
- `gno/r/undercroft`: the world realm (rooms, players, items, Visits, Render pages, JSON read API).
- `gno/p/atlas`: grid, directions, path parsing and the SVG survey drawn by `Render`.
- Seven seed rooms, each a separate realm, plus a copy-me template in `examples/myroom`.
- The in-browser room builder: code generator, preflight of the digging rules, deploy through Adena.
- A web client (Vite + Preact, 28.6 KB of JavaScript on the wire; the room builder and the numbers page load on demand) that reads with plain `abci_query` and writes only through Adena. No server, no SDK, no trackers.
- A game layer on the realm's own records: the first screen is a cross-section under the tavern floor (a gnome with a lantern at the hatch, the real row of rooms below, glowing where explorers stand); a cabinet of every treasure the rooms can mint, with exact counts of every copy ever made; and the Vault of Three as a four-step quest ticked from your own record on chain. Below ground the page goes dark and the map is fog except where you have been; your gnome waits at the door until the block lands; a chest opens on every find with its real mint count; and a Model view raises the map into an isometric diorama furnished from each room's own verbs.
- A live diary of what just happened below, a "furthest walked" list, and a pin on the survey for each explorer, all read from the realm as you watch.
- **What the numbers say**: a page written for someone who has never used a blockchain. Rooms added over time, what each of the tour's 19 moves cost with its receipt, why walking five rooms at once costs 59 % less gas than five single steps, and what building the world cost next to adding a room. Every chart has a table view; a glossary explains each term where it is used.
- 30 Gno tests and filetests, including one filetest that plays the whole tour; 96 web tests, including the builder, the wallet replies real Adena gives, and a 500-route round trip against the world's path parser.

**Measured on mainnet, not estimated.** The same 19-transaction tour was played on gnoland-1 and on onyx-1, each transaction with its hash in `docs/measurements`: on mainnet one step uses 14.4M to 17.8M gas, a five-room `Walk` 29.9M, the first visit 18.5M, deploying the world realm 80.5M. A step costs 0.03 GNOT; the whole mainnet tour cost its player 2.48 GNOT, fees and storage deposit together. The web client on the live site, Lighthouse 13.7.0 mobile (median of 3): performance 99 (desktop 100), accessibility, best practices and SEO 100; axe-core finds no WCAG 2.2 AA violations in any page state.

**Limits, stated plainly.** A room that panics aborts the transaction it runs in (Gno has no cross-realm recover), package paths are immutable so the world cannot be upgraded in place, and sealing is held by one warden address for the hackathon.

## Demo video note

The footage is the real web client on gno.land mainnet. For filming, a local dev signer (`web/scripts/dev-signer.mjs`) signed in place of the Adena extension; the video says so on its last card. The narration (ElevenLabs, voice "Eric", Eleven v3) and the music (Eleven Music) are generated, and credited on the same card. Every play scene was filmed on mainnet by a new explorer at blocks 2,251,373 to 2,251,400, nine transactions (`docs/measurements/filmed-mainnet.json`), and carries its block number on screen. The opening uses historical pictures from Wikimedia Commons (Agricola 1556, Paracelsus, Rackham, an undercroft in York, Stephen Bishop's 1842 map of Mammoth Cave, Will Crowther and Colossal Cave Adventure), each credited on screen and in the README.

## Cover image

`docs/cover/undercroft-cover.png` (1920 x 1080), drawn from the live `MapJSON()` of onyx-1.
