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
  assert.deepEqual(p.img, { src: "art/hero-desktop-1600.webp", width: 2752, height: 1536 });
});

test("without paintings there is no picture (the band stays solid rock)", () => {
  assert.equal(heroPicture(null, null), null);
  assert.equal(heroPicture(null, phone), null);
  assert.equal(heroPicture(desktop, null)!.sources.length, 2);
});

test("index.html preloads the shipped hero paintings, phone and desktop, at exactly the encoded widths", async () => {
  const { readFileSync } = await import("node:fs");
  const { artSrcset, sectionArt } = await import("../src/art.ts");
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const preloads = [...html.matchAll(/<link rel="preload" as="image"[^>]*>/g)].map((m) => m[0]);
  for (const [slot, media] of [["hero-desktop", "(min-width: 641px)"], ["hero-phone", "(max-width: 640px)"]] as const) {
    const a = sectionArt(slot);
    if (!a) continue;
    const tag = preloads.find((t) => t.includes(`media="${media}"`));
    assert.ok(tag, `a preload for ${slot}`);
    assert.ok(tag!.includes(`imagesrcset="${artSrcset(a, "avif")}"`), `${slot} srcset matches art.json`);
    assert.ok(tag!.includes('type="image/avif"') && tag!.includes('imagesizes="100vw"'));
  }
});
