# Lantern redesign: Undercroft looks like the game it is

Date: 2026-12-12. Approved direction: A (keep the surveyor's-map identity, push it to game quality).

## Why

The Gnome Tavern judges (Gno.land core team) open each build for a few seconds before they decide whether to play. Undercroft has the deepest Gno use among the game entries, but its first screen reads as a pale technical drawing: dashed boxes on light paper, a small gnome card on the right. The strongest game entry we found (Skimlark) wins those five seconds with full-bleed illustrated art and one big Play button. We want to win them too, without losing what makes Undercroft different: every room is a realm someone deployed, and every number on the page is read from the chain.

## Goals

- First screen says "fantasy game" in under five seconds: a lantern-lit undercroft scene, the Undercroft wordmark, one line, one primary action (Climb down) and Look around first.
- One world, one look: painted illustrations (the territory) and the inked survey (the map) share palette, light and line, so nothing feels like loose AI images pasted in.
- Each seed room has its own picture, shown when a visitor picks or enters it.
- Every section the page already has (rules, treasures, Dig, numbers story, footer CTA) gets an illustration that tells its part of the story.
- Unified brand: wordmark lockup, favicon, social share image (OG), BUIDL cover.

## Non-goals

- No new game mechanics, no realm changes (the realm is immutable on both chains).
- No 3D engine, no video backgrounds.
- No change to what numbers mean or where they come from.

## Anti-goals (a failure even if it looks good)

- Invented facts: art must not show items, rooms or stats that the realm does not have. Room art illustrates the room's own text.
- Losing the measured quality bar: Lighthouse mobile must stay at or above the current median (99) for performance, accessibility, best practices and SEO, CLS 0, axe clean in every state. Thresholds are not loosened to pass.
- Images that hide or replace the survey: the survey stays the real, interactive map read live from the chain.
- Text baked into images (all words stay HTML, translatable and readable by screen readers).
- Any real brand, real person or copyrighted character in the art.

## Constraints

- Deadline 2026-12-18 01:00 UTC; mainnet move happening in parallel and comes first.
- Stack stays Vite + Preact, no new runtime dependencies.
- Images are generated on Higgsfield (account newtonoctopus2282, Unlimited models; credits allowed by the owner when needed, each spend announced), following `E:\1Hackathon2026\higgsfield-ai-hackathon\social-playbook\CLAUDE_IN_CHROME_IMAGE_GUIDE.md`.
- Delivered as responsive AVIF + WebP (with JPEG fallback only where needed), sized for their slot, lazy-loaded below the fold; the hero is preloaded with explicit width and height.
- README credits the illustrations as AI-generated, with prompts in `docs/design/assets.md`.

## Approaches considered

- **A. Keep the survey identity, make it a game (chosen).** Dark lantern-lit first screen built from the existing lantern mode, painted world art in the same palette, room art. Reuses everything filmed in the demo, low risk in five days.
- B. New visual identity (pixel art or 3D like Skimlark). Strong impact, but the demo video, README screenshots and cover would no longer match, and it is close to a rewrite in five days.
- C. Polish only (spacing, type, colours) with no illustration. Safe, but does not win the first five seconds against illustrated entries.

## The design

**Story of the two layers.** The painted pictures are what the explorer sees by lantern light; the inked survey is the map they carry. Pictures appear around the map, never on top of it.

**First screen (desktop and phone).** Full-bleed hero painting: the tavern floor above, an open trapdoor, a ladder down into a vaulted undercroft whose rooms are clearly built by different hands (a brass foundry's glow, a mushroom grotto's blue-green light, a heavy vault door), a gnome with a lantern on the ladder. Left third of the image kept calm for the wordmark, one line ("A dungeon dug by strangers. Every room is someone's code."), Climb down (primary) and Look around first. Live line under the buttons: rooms, authors, block, network, read from the chain. Phone gets its own 4:5 crop. The survey follows directly below, on a dark rock ground (the current lantern palette) with parchment sheets.

**Rooms.** Each seed room gets a 4:3 vignette, shown in the room panel when it is picked or entered, with the room's real name and text beside it in HTML. Rooms without art (anyone's new rooms) use a drawn placeholder built from the survey style, so a stranger's room never looks broken.

**Sections.** One illustration each: Dig a room (gnome masons cutting a new chamber from a glowing plan), Treasures (the items the rooms really mint, on a cabinet shelf), What rooms can do (the Clockwork Door accepting the Foundry's brass key), the numbers story (a ledger and quill under lamplight), footer CTA (the trapdoor glowing from below with room for the button).

**Signature interaction.** The lantern glow follows the pointer (or the gnome while playing) over the dark survey and the hero; transform and opacity only, off under prefers-reduced-motion.

**Brand.** Wordmark in Young Serif with a small trapdoor-and-lantern mark; favicon from the mark; OG image composed in code from the hero plus HTML-rendered text; BUIDL cover regenerated to match.

**Palette (existing tokens, unchanged).** Lantern #8a4f00 / glow #e3a03a, rock #262b25, moss #4e6b4b, sheet #f3f5ef, ink #17211d, seal #a0281d, cheek #efcfae.

## Image list (first batch, 18 images)

Full prompts, model and final status per image live in `docs/design/assets.md`.

| # | Slot | Ratio | Model |
|---|---|---|---|
| 01 | Hero, desktop | 16:9 | Seedream 5.0 Pro |
| 02 | Hero, phone crop | 4:5 | Seedream 5.0 Pro |
| 03 | Gnome explorer reference sheet (for consistency only, not shipped) | 1:1 | GPT Image 2.6 |
| 04 | Parchment under lamplight (survey ground) | 1:1 | GPT Image 2.6 |
| 05 to 14 | Room vignettes: Trapdoor, Brass Foundry, Clockwork Door, Echo Cellar, Riddle Well, Scribe's Alcove, Vault of Three, Mushroom Grotto, Salt Mine, Cartographer's Nook | 4:3 | GPT Image 2.6 (+ reference for the gnome where he appears) |
| 15 | Dig a room | 16:9 | GPT Image 2.6 |
| 16 | Treasures cabinet | 4:3 | GPT Image 2.6 |
| 17 | Numbers story ledger | 16:9 | Seedream 5.0 Pro |
| 18 | Footer CTA trapdoor | 16:9 | Seedream 5.0 Pro |

Salt Mine and Cartographer's Nook exist on onyx-1 (dug by players); their art shows only where the room exists.

## Decisions settled after the builder check (designer's calls, open to the owner's correction)

- **Dark everywhere.** The whole page sits on the dark rock ground (today only play mode is dark); long-form content (numbers story, rules, Dig form, footer) stays on parchment sheets laid on the rock, as lantern mode already does. No dark-to-light seam. Every text colour gets a contrast pass and the first-paint snapshot is retaken.
- **Where the hero lives.** The hero is a new full-bleed band above the survey, shown on the home view to visitors who have not climbed down (intro and look-around). It replaces the intro leaf's cross-section only in that band; the animated `Descent` stays as the climbing animation while a transaction is pending and in play mode. Players in play mode, and the #numbers, #rules and #dig pages, start straight at their content without the hero.
- **Matching art to rooms.** By package path, never by name or id: names can be copied by anyone and ids differ between chains. A table maps the house's own paths (`gno.land/r/g1qxrget…/undercroft/rooms/<room>`, `gno.land/r/g14vqq…/grotto`, the realm itself for the Trapdoor) and the two player rooms on onyx-1 to their pictures. Any other path gets the drawn placeholder.
- **Room panel.** For a room with art, the painting replaces the SVG `Vignette` in the room panel and the arrival block, loaded lazily when the room is picked or entered; rooms without art keep the SVG vignette.
- **Encoding.** ffmpeg (already on this machine: libaom-av1, libsvtav1, libwebp) encodes AVIF and WebP in a small script under `web/scripts/`; no new npm dependency. The OG image is composed by that script from the hero plus text rendered with the site's own fonts.
- **Gate and fallback.** The owner reviews each batch (at most 20 images) before anything is downloaded or shipped. A shot is retried at most three times; if it still misses (gnome inconsistent, hero without a calm third), its slot keeps today's SVG art.

## Left to the builder

Exact crops and focal points, compression settings per image, the drawn placeholder for rooms without art, motion timings within the motion skill's rules, and the order of section work after the hero.
