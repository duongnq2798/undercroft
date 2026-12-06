import { test } from "node:test";
import assert from "node:assert/strict";
import { compress, expand, index, plot, trace, type Cell, type Dir } from "../src/route.ts";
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


test("numbered lines keep their numbers", () => {
  const b = parseBlocks("Names:\n\n2. Odo (block 9)\n1. Corwin (block 7)");
  assert.deepEqual(b.map((x) => [x.t, (x as { n?: number }).n]), [["p", undefined], ["li", 2], ["li", 1]]);
  assert.equal(plain(b[1].c), "Odo (block 9)");
});

test("a walk's scene: passed-through line before the heading, exits taken out", () => {
  const s = splitScene("_Passed through Echo Cellar._\n\n## Vault of Three\n\nA round room.\n\n_Exits: west_");
  assert.equal(s.title, "Vault of Three");
  assert.equal(s.body, "_Passed through Echo Cellar._\n\nA round room.");
  assert.equal(s.exits, "west");
});

test("compressed routes read back the same way the world reads them", () => {
  // a count repeats the whole run of letters after it, so it must be closed
  assert.equal(compress(["w", "w", "w", "s", "w"]), "3w-sw");
  assert.deepEqual(expand("3wsw"), ["w", "s", "w", "w", "s", "w", "w", "s", "w"]);
  assert.equal(compress(["s", "s", "e", "e", "e"]), "2s3e");
  const dirs: Dir[] = ["n", "e", "s", "w"];
  let seed = 7;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let k = 0; k < 500; k++) {
    const r = Array.from({ length: 1 + Math.floor(rnd() * 12) }, () => dirs[Math.floor(rnd() * 4)]);
    assert.deepEqual(expand(compress(r)), r, compress(r));
  }
});
