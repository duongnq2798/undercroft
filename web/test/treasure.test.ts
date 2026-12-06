import { test } from "node:test";
import assert from "node:assert/strict";

import type { Player, Room, RoomDetail } from "../src/world.ts";
import { progress, quest, roomsWithCode, treasures } from "../src/treasure.ts";

const room = (id: number, name: string, kind: Room["kind"] = "living"): Room => ({ id, name, x: id, y: 0, kind, blurb: "", path: "", owner: "", ownerHandle: "", visits: 0, visitors: 0, height: 0 });
const detail = (r: Room, items: RoomDetail["items"]): RoomDetail => ({ ...r, items, verbs: [], acts: true, gated: false, sealReason: "" });

// ids and counts as RoomJSON gave them on onyx-1
const W = "gno.land/r/g1qxrget3ve4rcvg89m4cl39r5h6waxr5xy624ee/undercroft";
const trap = detail(room(0, "The Trapdoor", "house"), [{ id: W + ":lantern", name: "Lantern", glyph: "🏮", room: 0, minted: 5 }]);
const foundry = detail(room(1, "Brass Foundry"), [{ id: W + "/rooms/foundry:key", name: "Brass Key", glyph: "🗝", room: 1, minted: 4 }]);
const well = detail(room(5, "Riddle Well"), [{ id: W + "/rooms/well:token", name: "Well Token", glyph: "🔘", room: 5, minted: 4 }]);
const vault = detail(room(6, "Vault of Three"), []);
const sealed = detail(room(11, "Bad Room", "sealed"), [{ id: "x:bad", name: "Bad Thing", glyph: "", room: 11 }]);

const me = (inv: Player["inventory"], seen: [number, number][] = []): Player => ({ address: "g1me", handle: "Me", at: 0, steps: 3, joined: 1, inventory: inv, seen, journal: [], scene: "" });

test("the cabinet lists every room's items in survey order, sealed rooms left out", () => {
  const t = treasures([well, sealed, foundry, trap], null);
  assert.deepEqual(t.map((x) => x.name), ["Lantern", "Brass Key", "Well Token"]);
  assert.equal(t[0].made, 5);
  assert.equal(t[0].room.name, "The Trapdoor");
  assert.ok(t.every((x) => x.carried === 0));
});

test("what the reader carries is marked, by item id", () => {
  const t = treasures([trap, foundry], me([{ id: W + ":lantern", n: 1 }]));
  assert.equal(t[0].carried, 1);
  assert.equal(t[1].carried, 0);
});

test("an item with no glyph still gets a mark", () => {
  const t = treasures([detail(room(3, "Plain"), [{ id: "p:x", name: "Thing", glyph: "", room: 3 }])], null);
  assert.equal(t[0].glyph, "◆");
});

test("only rooms that run code are asked for items", () => {
  assert.deepEqual(roomsWithCode([room(0, "T", "house"), room(1, "L"), room(2, "C", "chamber"), room(3, "S", "sealed")]).map((r) => r.id), [0, 1]);
});

test("progress counts rooms seen and kinds of treasure held", () => {
  const rooms = [trap, foundry, well, vault];
  const t = treasures(rooms, me([{ id: W + ":lantern", n: 1 }], [[0, 2], [1, 1]]));
  assert.deepEqual(progress(me([], [[0, 2], [1, 1]]), rooms, t), { explored: 2, rooms: 4, kinds: 1, treasures: 3 });
});

test("the way to the Vault: each step is checked against the reader's pack and record", () => {
  const rooms = [trap, foundry, well, vault];
  const none = quest(rooms, null);
  assert.equal(none?.length, 4);
  assert.ok(none!.every((s) => !s.done));
  assert.equal(none![1].room?.name, "Brass Foundry");

  const p = me([{ id: W + ":lantern", n: 1 }, { id: W + "/rooms/foundry:key", n: 1 }], [[0, 1], [1, 3]]);
  assert.deepEqual(quest(rooms, p)!.map((s) => s.done), [true, true, false, false]);
  const done = me([{ id: W + ":lantern", n: 1 }, { id: W + "/rooms/foundry:key", n: 1 }, { id: W + "/rooms/well:token", n: 1 }], [[6, 1]]);
  assert.deepEqual(quest(rooms, done)!.map((s) => s.done), [true, true, true, true]);
});

test("no Vault on the map, no quest", () => {
  assert.equal(quest([trap, foundry], null), null);
});
