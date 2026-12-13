import { test } from "node:test";
import assert from "node:assert/strict";
import { outOfView } from "../src/reveal.ts";

// On a phone the climb starts at the hero, and the descent it plays sits under the survey,
// a screen or more below: the page brings it into view only when some of it is cut off.
test("a box wholly on screen stays where it is", () => {
  assert.equal(outOfView({ top: 120, bottom: 300 }, 800), false);
  assert.equal(outOfView({ top: 0, bottom: 800 }, 800), false);
});

test("a box below the fold, above it, or cut by either edge is out of view", () => {
  assert.equal(outOfView({ top: 1400, bottom: 1530 }, 800), true);
  assert.equal(outOfView({ top: -400, bottom: -270 }, 800), true);
  assert.equal(outOfView({ top: 700, bottom: 830 }, 800), true);
  assert.equal(outOfView({ top: -10, bottom: 120 }, 800), true);
});
