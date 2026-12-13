import { test } from "node:test";
import assert from "node:assert/strict";
import { showHero, liveLine, heroPicture } from "../src/hero.ts";

test("the hero greets visitors on the home view, never players or the other pages", () => {
  assert.equal(showHero("intro", ""), true);
  assert.equal(showHero("ghost", ""), true);
  assert.equal(showHero("play", ""), false);
  for (const page of ["#numbers", "#rules", "#dig"]) assert.equal(showHero("intro", page), false, page);
});

test("the live line counts rooms and their distinct authors from the chain", () => {
  const rooms = [{ owner: "g1a" }, { owner: "g1a" }, { owner: "g1b" }, { owner: "g1c" }];
  assert.equal(liveLine(rooms, 1819212, "onyx-1"), "4 rooms by 3 authors · block 1,819,212 · gno.land onyx-1");
  assert.equal(liveLine([{ owner: "g1a" }], null, "gnoland-1"), "1 room by 1 author · gno.land gnoland-1");
  assert.equal(liveLine(null, null, "gnoland-1"), "Reading the survey from gno.land gnoland-1…");
});

const desktop = { name: "hero-desktop", w: 2752, h: 1536, widths: [480, 960, 1600, 2400] };
const phone = { name: "hero-phone", w: 1600, h: 2000, widths: [480, 960, 1600] };

test("phones get their own 4:5 painting, listed before the wide one", () => {
  const p = heroPicture(desktop, phone)!;
  assert.deepEqual(p.sources.map((s) => [s.media, s.type]), [
    ["(max-width: 640px)", "image/avif"], ["(max-width: 640px)", "image/webp"],
    [undefined, "image/avif"], [undefined, "image/webp"],
  ]);
  assert.match(p.sources[0].srcset, /^art\/hero-phone-480\.avif 480w/);
  // the hero is the first thing anyone sees: fetched first, read as decoration (the heading says it all)
  assert.deepEqual(p.img, { src: "art/hero-desktop-1600.webp", width: 2752, height: 1536, alt: "", fetchpriority: "high", decoding: "async" });
});

test("each hero source asks for the width it is drawn at: the full phone screen, 84% of a wide one", () => {
  const p = heroPicture(desktop, phone)!;
  assert.deepEqual(p.sources.map((s) => s.sizes), ["100vw", "100vw", "(min-width: 1024px) 84vw, 100vw", "(min-width: 1024px) 84vw, 100vw"]);
});

test("without paintings there is no picture (the band stays solid rock)", () => {
  assert.equal(heroPicture(null, null), null);
  assert.equal(heroPicture(null, phone), null);
  assert.equal(heroPicture(desktop, null)!.sources.length, 2);
});

// The inline head script decides, before anything paints, whether the hero will show:
// not on #numbers / #rules / #dig, and not for a returning explorer (the app puts them back
// below ground). Only when it will show does it ask for the hero painting, at high priority.
async function firstPaint(hash: string, climbed: string | null) {
  const { readFileSync } = await import("node:fs");
  const vm = await import("node:vm");
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const code = /<script>([\s\S]*?)<\/script>/.exec(html)?.[1];
  assert.ok(code, "index.html has an inline head script");
  const classes = new Set<string>();
  const links: Record<string, string>[] = [];
  const document = {
    documentElement: { classList: { add: (c: string) => classes.add(c) } },
    head: { appendChild: (l: { attrs: Record<string, string> }) => links.push(l.attrs) },
    createElement: () => { const attrs: Record<string, string> = {}; return { attrs, setAttribute: (k: string, v: string) => { attrs[k] = v; } }; },
  };
  vm.runInNewContext(code!, { document, location: { hash }, localStorage: { getItem: () => climbed } });
  return { hidden: classes.has("no-hero"), links };
}

test("a first-time visitor on the home view is sent the hero paintings, phone and desktop, at the encoded widths", async () => {
  const { artSrcset, sectionArt } = await import("../src/art.ts");
  const { hidden, links } = await firstPaint("", null);
  assert.equal(hidden, false);
  for (const [slot, media] of [["hero-phone", "(max-width: 640px)"], ["hero-desktop", "(min-width: 641px)"]] as const) {
    const a = sectionArt(slot)!;
    const l = links.find((x) => x.media === media);
    assert.ok(l, `a preload for ${slot}`);
    // the same srcset and sizes as the <picture>, or the browser fetches the painting twice
    const pic = heroPicture(sectionArt("hero-desktop"), sectionArt("hero-phone"))!;
    const sizes = pic.sources.find((x) => x.type === "image/avif" && x.srcset === artSrcset(a, "avif"))!.sizes;
    assert.deepEqual({ ...l }, { rel: "preload", as: "image", type: "image/avif", imagesrcset: artSrcset(a, "avif"), imagesizes: sizes, media, fetchpriority: "high" });
  }
});

test("the other pages and a returning explorer start without the hero, and fetch none of it", async () => {
  for (const [hash, climbed] of [["#numbers", null], ["#rules", null], ["#dig", null], ["", "1"]] as const) {
    const { hidden, links } = await firstPaint(hash, climbed);
    assert.equal(hidden, true, `${hash || "home"} climbed=${climbed}`);
    assert.equal(links.length, 0);
  }
});

test("index.html carries no fixed hero preload of its own", async () => {
  const { readFileSync } = await import("node:fs");
  assert.doesNotMatch(readFileSync(new URL("../index.html", import.meta.url), "utf8"), /<link rel="preload" as="image"/);
});

test("the app keeps the hero hidden while it checks for a returning explorer, then follows mode and page", async () => {
  const { heroHidden } = await import("../src/hero.ts");
  assert.equal(heroHidden("intro", "", true), true);
  assert.equal(heroHidden("intro", "", false), false);
  assert.equal(heroHidden("ghost", "", false), false);
  assert.equal(heroHidden("play", "", false), true);
  assert.equal(heroHidden("intro", "#numbers", false), true);
});
