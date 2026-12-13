import { test } from "node:test";
import assert from "node:assert/strict";
import { roomArt, sectionArt, artSrcset, type Manifest } from "../src/art.ts";

const WARDEN = "g1qxrget3ve4rcvg89m4cl39r5h6waxr5xy624ee";
const full: Manifest = Object.fromEntries(
  ["room-trapdoor", "room-foundry", "room-door", "room-echo", "room-well", "room-scribe", "room-vault",
   "room-grotto", "room-saltmine", "room-nook", "hero-desktop", "dig"]
    .map((n) => [n, { w: 1200, h: 900, widths: [400, 800, 1200] }]),
);

test("the house's own rooms get their painting by package path", () => {
  assert.equal(roomArt(`gno.land/r/${WARDEN}/undercroft/rooms/foundry`, full)?.name, "room-foundry");
  assert.equal(roomArt(`gno.land/r/${WARDEN}/undercroft/rooms/vault`, full)?.name, "room-vault");
  assert.equal(roomArt(`gno.land/r/${WARDEN}/undercroft`, full)?.name, "room-trapdoor");
  assert.equal(roomArt("gno.land/r/g14vqqfw7m9u2ajd9utec37hyx9gsj87cchxn6u2/grotto", full)?.name, "room-grotto");
  assert.equal(roomArt("gno.land/r/g14vqqfw7m9u2ajd9utec37hyx9gsj87cchxn6u2/grotto2", full)?.name, "room-grotto", "the mainnet Grotto");
});

test("a stranger's room with a copied name gets no painting", () => {
  assert.equal(roomArt("gno.land/r/g1someoneelse0000000000000000000000000/echo", full), null);
  assert.equal(roomArt(`gno.land/r/g1someoneelse0000000000000000000000000/undercroft/rooms/echo`, full), null);
  assert.equal(roomArt("", full), null);
});

test("the two player rooms on onyx-1 get theirs, nowhere else", () => {
  assert.equal(roomArt("gno.land/r/g1klc8f4g4ff0ceaxhh7agl0qpw5sx0t942wtwcg/saltmine", full)?.name, "room-saltmine");
  assert.equal(roomArt("gno.land/r/g1xxlfhlt0sqn4rmr23wh690qqus8hkfr673mhmh/nook", full)?.name, "room-nook");
  assert.equal(roomArt("gno.land/r/g1xxlfhlt0sqn4rmr23wh690qqus8hkfr673mhmh/saltmine", full), null);
});

test("a painting missing from the manifest gives no image rather than a broken one", () => {
  assert.equal(roomArt(`gno.land/r/${WARDEN}/undercroft/rooms/foundry`, {}), null);
  assert.equal(sectionArt("hero-phone", full), null);
  assert.equal(sectionArt("dig", full)?.name, "dig");
});

test("srcset lists every width with a relative URL", () => {
  assert.equal(
    artSrcset({ name: "x", w: 1600, h: 900, widths: [640, 1600] }, "avif"),
    "art/x-640.avif 640w, art/x-1600.avif 1600w",
  );
});

// The house's four treasures get a drawn icon, chosen by item id (package path + key) like the paintings;
// any other item, whatever it is called, keeps the glyph its author set on chain.
test("house treasures are drawn by id; a stranger's item of the same name keeps its own glyph", async () => {
  const { itemIcon } = await import("../src/art.ts");
  const W = "gno.land/r/g1qxrget3ve4rcvg89m4cl39r5h6waxr5xy624ee/undercroft";
  const M = "gno.land/r/g14vqqfw7m9u2ajd9utec37hyx9gsj87cchxn6u2";
  assert.equal(itemIcon(W + ":lantern"), "lantern");
  assert.equal(itemIcon(W + "/rooms/foundry:key"), "key");
  assert.equal(itemIcon(W + "/rooms/well:token"), "token");
  assert.equal(itemIcon(M + "/grotto:glowcap"), "glowcap");
  assert.equal(itemIcon(M + "/grotto2:glowcap"), "glowcap");
  assert.equal(itemIcon("gno.land/r/g1someone/myroom:lantern"), null);
  assert.equal(itemIcon(W + "/rooms/foundry:lantern"), null);
});
