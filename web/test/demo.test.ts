import { test } from "node:test";
import assert from "node:assert/strict";
import { DEMO, embedURL } from "../src/demo.ts";

// The Watch button opens the demo in a dialog. The page promises no trackers, so the player
// is YouTube's privacy-enhanced one, and it is only created once someone presses Watch.
test("the player comes from YouTube's privacy-enhanced domain", () => {
  const u = new URL(embedURL(DEMO.id));
  assert.equal(u.origin, "https://www.youtube-nocookie.com");
  assert.equal(u.pathname, "/embed/" + DEMO.id);
});

test("it starts playing at once, inline on a phone, and suggests nothing from other channels", () => {
  const p = new URL(embedURL(DEMO.id)).searchParams;
  assert.equal(p.get("autoplay"), "1");
  assert.equal(p.get("playsinline"), "1");
  assert.equal(p.get("rel"), "0");
});

test("an id with characters that do not belong in a path is escaped", () => {
  assert.equal(new URL(embedURL("a/b?c")).pathname, "/embed/a%2Fb%3Fc");
});

test("the demo is the mainnet cut, and its watch link and length match it", () => {
  assert.equal(DEMO.id, "NvMCv3pOfw4");
  assert.equal(DEMO.watch, "https://youtu.be/NvMCv3pOfw4");
  assert.equal(DEMO.length, "3:14");
});
