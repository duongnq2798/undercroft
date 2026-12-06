import { test } from "node:test";
import assert from "node:assert/strict";

import { HATS, gained, hash, hatColor, iso, propsFor, stoneFor } from "../src/look.ts";

const lum = (hex: string) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};

test("an explorer's hat is the same every time, and a white initial reads on every dye", () => {
  assert.equal(hatColor("g1klc8f4g4ff0ceaxhh7agl0qpw5sx0t942wtwcg"), hatColor("g1klc8f4g4ff0ceaxhh7agl0qpw5sx0t942wtwcg"));
  assert.equal(hash("abc"), hash("abc"));
  assert.notEqual(hash("abc"), hash("abd"));
  for (const h of HATS) assert.ok(1.05 / (lum(h) + 0.05) >= 4.5, `${h} too light for white text`);
});

test("rooms get furniture from their own verbs (the real verbs on onyx-1)", () => {
  assert.deepEqual(propsFor({ kind: "living", verbs: ["pull"] }), ["lever"]);
  assert.deepEqual(propsFor({ kind: "living", verbs: ["answer"] }), ["well"]);
  assert.deepEqual(propsFor({ kind: "living", verbs: ["pick", "eat"] }), ["mushrooms"]);
  assert.deepEqual(propsFor({ kind: "living", verbs: ["shout"] }), ["horn"]);
  assert.deepEqual(propsFor({ kind: "living", verbs: ["write"] }), ["desk"]);
  assert.deepEqual(propsFor({ kind: "living", verbs: ["trace"] }), ["map-table"]);
  assert.deepEqual(propsFor({ kind: "living", verbs: ["take"] }), ["crate"]);
  assert.deepEqual(propsFor({ kind: "living", verbs: ["wind"] }), ["gear"]);
  assert.deepEqual(propsFor({ kind: "living", verbs: [] }), ["barrel"]);
  assert.deepEqual(propsFor({ kind: "living", verbs: ["dance", "pull", "shout", "write"] }), ["lever", "horn"]);
  assert.deepEqual(propsFor({ kind: "house", verbs: ["look"] }), ["ladder"]);
  assert.deepEqual(propsFor({ kind: "chamber", verbs: [] }), ["tablet"]);
  assert.deepEqual(propsFor({ kind: "sealed", verbs: ["pull"] }), ["rubble"]);
});

test("a room's stone comes from its path", () => {
  assert.equal(stoneFor({ path: "gno.land/r/g1x/nook", name: "Nook" }), stoneFor({ path: "gno.land/r/g1x/nook", name: "Other" }));
  assert.match(stoneFor({ path: "", name: "Chamber" }), /^#[0-9a-f]{6}$/);
});

test("isometric projection: east goes down-right, south goes down-left", () => {
  assert.deepEqual(iso(0, 0), { X: 0, Y: 0 });
  assert.deepEqual(iso(1, 0), { X: 60, Y: 30 });
  assert.deepEqual(iso(0, 1), { X: -60, Y: 30 });
  assert.deepEqual(iso(1, 1), { X: 0, Y: 60 });
});

test("what the pack gained between two reads", () => {
  const before = [{ id: "a:lantern", n: 1 }];
  const after = [{ id: "a:lantern", n: 1 }, { id: "f:key", n: 1, name: "Brass Key" }];
  assert.deepEqual(gained(before, after), [{ id: "f:key", n: 1, name: "Brass Key" }]);
  assert.deepEqual(gained([{ id: "g:cap", n: 2 }], [{ id: "g:cap", n: 3 }]), [{ id: "g:cap", n: 1 }]);
  assert.deepEqual(gained(null, after), [], "the first read of a pack is not a find");
  assert.deepEqual(gained(after, before), []);
});
