import { test } from "node:test";
import assert from "node:assert/strict";

import { readHappening, type Room } from "../src/world.ts";
import { actionWords, agoText, deployName, othersByRoom } from "../src/story.ts";

const room = (id: number, name: string): Room => ({ id, name, x: id, y: 0, kind: "living", blurb: "", path: "", owner: "", ownerHandle: "", visits: 0, visitors: 0, height: 0 });
const rooms = [room(1, "Brass Foundry"), room(9, "Salt Mine")];

// real events from RecentJSON on onyx-1
test("a world event names its room, which links to the survey", () => {
  const b = readHappening("Pip Brightlode dug **Salt Mine** at (1,1)", rooms);
  assert.deepEqual(b.map((x) => x.text), ["Pip Brightlode dug ", "Salt Mine", " at (1,1)"]);
  assert.equal(b[1].room?.id, 9);
  assert.equal(b[1].named, true);
  assert.equal(b[0].room, undefined);
});

test("an event with no room is one piece of text", () => {
  assert.deepEqual(readHappening("Pip Brightlode climbed down the hatch", rooms), [{ text: "Pip Brightlode climbed down the hatch" }]);
});

test("a room name that is not on the survey stays plain, and stray asterisks are text", () => {
  const b = readHappening("Odo found **Gone Room**", rooms);
  assert.equal(b[1].room, undefined);
  assert.equal(b[1].named, true);
  // a handle with ** in it leaves an odd count: nothing is read as a room
  assert.deepEqual(readHappening("**Odo climbed down", rooms), [{ text: "**Odo climbed down" }]);
});

test("how long ago, from the chain's measured block pace", () => {
  const clock = { height: 1000, time: 1_000_000_000, msPerBlock: 2000 };
  const now = clock.time;
  assert.equal(agoText(1000, clock, now), "just now");
  assert.equal(agoText(1000 - 300, clock, now), "about 10 minutes ago");
  assert.equal(agoText(1000 - 1800, clock, now), "about 1 hour ago");
  assert.equal(agoText(1000 - 1800 * 50, clock, now), "about 2 days ago");
  assert.equal(agoText(5, null, now), "");
});

test("explorers are grouped by the room they stand in, the reader left out", () => {
  const m = othersByRoom([
    { address: "g1a", handle: "Odo", at: 1 },
    { address: "g1b", handle: "Juniper", at: 1 },
    { address: "g1me", handle: "Me", at: 9 },
    { address: "g1c", handle: "Tobias", at: 9 },
  ], "g1me");
  assert.deepEqual(m.get(1), ["Odo", "Juniper"]);
  assert.deepEqual(m.get(9), ["Tobias"]);
});

test("recorded moves read as everyday words", () => {
  assert.equal(actionWords({ fn: "Go", args: ["e"], scene: "Brass Foundry" }), "Step east into Brass Foundry");
  assert.equal(actionWords({ fn: "Go", args: ["e"], scene: "Vault of Three", refused: true }), "Try to step east: Vault of Three refused");
  assert.equal(actionWords({ fn: "Walk", args: ["ss3e"], scene: "" }), "Walk 5 rooms in one go");
  assert.equal(actionWords({ fn: "Do", args: ["answer", "hole"], scene: "Riddle Well" }), "“answer”: “hole” in Riddle Well");
});

test("deployed packages are named for a reader", () => {
  const W = "gno.land/r/g1qxrget3ve4rcvg89m4cl39r5h6waxr5xy624ee/undercroft";
  assert.match(deployName({ path: W }, []), /world itself/);
  assert.equal(deployName({ path: W.replace("/r/", "/p/") + "/atlas" }, []), "The map maths it uses");
  assert.equal(deployName({ path: "gno.land/r/g1x/nook" }, [{ ...rooms[0], path: "gno.land/r/g1x/nook", name: "Cartographer's Nook" }]), "Cartographer's Nook");
  assert.equal(deployName({ path: "gno.land/r/g1x/saltmine" }, []), "Saltmine");
});
