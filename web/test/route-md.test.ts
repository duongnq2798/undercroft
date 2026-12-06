import { test } from "node:test";
import assert from "node:assert/strict";
import { compress, index, plot, trace, type Cell } from "../src/route.ts";
import { parseBlocks, parseInline, plain, splitScene } from "../src/md.ts";

// the seed layout: trapdoor at the centre, a corridor east to the vault
const cells: Cell[] = [
  { id: 0, x: 0, y: 0, kind: "house" },
  { id: 1, x: 1, y: 0, kind: "living" },
  { id: 2, x: 2, y: 0, kind: "living" },
  { id: 3, x: 0, y: -1, kind: "living" },
  { id: 6, x: 0, y: -2, kind: "living" },
  { id: 7, x: 3, y: 0, kind: "living" },
  { id: 9, x: 1, y: -1, kind: "sealed" },
];
const grid = index(cells);
const at = (id: number) => cells.find((c) => c.id === id)!;

test("plots the shortest route and compresses it", () => {
  const r = plot(grid, at(6), at(7))!;
  assert.equal(compress(r), "2s3e");
  assert.deepEqual(trace(grid, at(6), r).map((c) => c.id), [3, 0, 1, 2, 7]);
});

test("never routes through a sealed room", () => {
  assert.equal(plot(grid, at(3), at(9)), null);
  assert.equal(compress(plot(grid, at(3), at(1))!), "se");
});

test("tracing stops at rock", () => {
  assert.deepEqual(trace(grid, at(0), ["w", "n"]).map((c) => c.id), []);
});

test("markdown: escapes become literal, emphasis nests, links stay text", () => {
  assert.equal(plain(parseInline("is anyone \\*there\\*?")), "is anyone *there*?");
  assert.deepEqual(parseInline("**Door** _ticks_"), [
    { t: "b", c: [{ t: "text", v: "Door" }] },
    { t: "text", v: " " },
    { t: "i", c: [{ t: "text", v: "ticks" }] },
  ]);
  const link = parseBlocks("[click](javascript:alert(1)) <b>x</b> ![i](data:x)");
  assert.equal(link.length, 1);
  assert.equal(plain(link[0].c), "[click](javascript:alert(1)) <b>x</b> ![i](data:x)");
});

test("markdown: quotes and list items", () => {
  const b = parseBlocks("Hello.\n\n> A voice: no key.\n\n- one\n- two");
  assert.deepEqual(b.map((x) => x.t), ["p", "quote", "li", "li"]);
});

test("splits a realm scene into title, body and exits", () => {
  const s = splitScene("## Scribe's Alcove\n\nChalk.\n\n> You write it.\n\n_Exits: east_");
  assert.equal(s.title, "Scribe's Alcove");
  assert.equal(s.body, "Chalk.\n\n> You write it.");
  assert.equal(s.exits, "east");
});
