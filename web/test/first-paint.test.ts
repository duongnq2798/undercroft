import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
// @ts-expect-error plain .mjs helper shared with scripts/prerender.mjs
import { FIRST_PAINT, sourceHash } from "../scripts/first-paint-hash.mjs";

test("the first-paint snapshot was taken from the current sources", () => {
  const head = readFileSync(FIRST_PAINT, "utf8").split("\n")[0];
  const recorded = /sources ([0-9a-f]{16})/.exec(head)?.[1];
  assert.equal(recorded, sourceHash(), "src/ changed since the snapshot: run `npm run build`, `npx vite preview --port 4173`, then `node scripts/prerender.mjs`");
});

test("the snapshot is the intro, with no script, style or built asset path in it", () => {
  const html = readFileSync(FIRST_PAINT, "utf8");
  assert.match(html, /id="intro-title"/);
  assert.doesNotMatch(html, /<script|<style|\/assets\//i);
});
