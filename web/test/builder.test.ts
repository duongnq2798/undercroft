import { test } from "node:test";
import assert from "node:assert/strict";
import { gnomod, goString, preflight, readSource, roomSource, slugify, starter, textExpr, validPkg, validVerb, type PreflightInput } from "../src/builder.ts";
import type { Room } from "../src/world.ts";

const ME = "g14vqqfw7m9u2ajd9utec37hyx9gsj87cchxn6u2";
const room = (id: number, x: number, y: number, owner = "g1qxrget3ve4rcvg89m4cl39r5h6waxr5xy624ee", height = 10): Room =>
  ({ id, x, y, kind: "living", name: "r" + id, blurb: "", path: "", owner, ownerHandle: "", visits: 0, visitors: 0, height });
const rooms = [room(0, 0, 0), room(1, 1, 0), room(2, 0, 1, ME, 100)];

test("package names are safe Gno identifiers", () => {
  assert.equal(slugify("The Salt Mine"), "saltmine");
  assert.equal(slugify("Café of Bones"), "cafebones");
  assert.equal(slugify("9 Lives"), "lives");
  assert.equal(slugify("Go"), "roomgo");
  assert.equal(slugify("!!"), "room");
  assert.ok(validPkg(slugify("A very very long room name that goes on")));
  assert.ok(!validPkg("type") && !validPkg("Upper") && !validPkg("a") && !validPkg("with_underscore"));
});

test("author text becomes a Go literal, with {you} read from the Visit", () => {
  assert.equal(textExpr("Hello"), `"Hello"`);
  assert.equal(textExpr("Hi {you}."), `"Hi " + v.Handle() + "."`);
  assert.equal(textExpr("{you}"), `v.Handle()`);
  assert.equal(textExpr("{you}!"), `v.Handle() + "!"`);
  assert.equal(textExpr(""), `""`);
  // quotes, backslashes, newlines and backticks cannot break out of the literal
  assert.equal(goString('a"b\\c\nd`e'), String.raw`"a\"b\\c\nd` + "`" + `e"`);
  assert.equal(goString("}\n\tpanic(1)\n//"), String.raw`"}\n\tpanic(1)\n//"`);
});

test("the generated room has every part the world expects", () => {
  const d = starter(-1, 1);
  const src = roomSource(d);
  assert.match(src, /^package lamplit$/m);
  assert.match(src, /undercroft\.Dig\(cross\(cur\), -1, 1, "Lamplit Cellar", /);
  assert.match(src, /undercroft\.DefineItem\(cross\(cur\), "jar", "Glow Jar", "🏺", /);
  assert.match(src, /v\.Give\("jar", 1\)/);
  assert.match(src, /func \(room\) Verbs\(\) \[\]string \{ return \[\]string\{"take"\} \}/);
  assert.deepEqual(readSource(src), { pkg: "lamplit", x: -1, y: 1 });
  // no verb: no Act, no Verbs, no item
  const bare = roomSource({ ...d, verb: undefined, item: undefined });
  assert.doesNotMatch(bare, /Act|Verbs|DefineItem/);
  assert.equal(gnomod(`gno.land/r/${ME}/lamplit`), `module = "gno.land/r/${ME}/lamplit"\ngno = "0.9"\n`);
});

test("verbs follow the world's rule", () => {
  assert.ok(validVerb("knock") && validVerb("pull lever") && validVerb("x-ray"));
  assert.ok(!validVerb("Knock") && !validVerb(" knock") && !validVerb("knock!") && !validVerb(""));
});

const base = (over: Partial<PreflightInput> = {}): PreflightInput => ({
  addr: ME, rooms, height: 200, maxRooms: 4, cooldown: 30, radius: 12,
  src: roomSource(starter(-1, 0)), pkg: "lamplit", name: "Lamplit Cellar", pathTaken: false, ...over,
});
const fails = (i: PreflightInput) => preflight(i).filter((c) => c.ok === false).map((c) => c.text);

test("preflight passes a good draft", () => {
  assert.deepEqual(fails(base()), []);
});

test("preflight applies the digging rules from the map", () => {
  assert.match(fails(base({ src: roomSource(starter(1, 0)) }))[0], /already dug/);
  assert.match(fails(base({ src: roomSource(starter(5, 5)) }))[0], /must touch/);
  assert.match(fails(base({ src: roomSource(starter(13, 0)) }))[0], /outside the survey/);
  assert.match(fails(base({ height: 120 }))[0], /dust settles in 10 more blocks/);
  const full = [...rooms, room(3, 2, 0, ME), room(4, 3, 0, ME), room(5, 4, 0, ME)];
  assert.match(fails(base({ rooms: full, src: roomSource(starter(5, 0)) }))[0], /each address may dig 4/);
});

test("preflight reads the code itself, so hand edits are checked too", () => {
  assert.match(fails(base({ src: "package other\n" + roomSource(starter(-1, 0)).replace(/^package lamplit$/m, "") }))[0], /must start with "package lamplit"/);
  assert.match(fails(base({ src: "package lamplit\nfunc init(cur realm) {}" })).join(), /must call undercroft\.Dig/);
  assert.match(fails(base({ pathTaken: true }))[0], /already exists/);
  assert.equal(preflight(base({ pathTaken: null })).some((c) => c.ok === null), true);
  assert.match(fails(base({ addr: null }))[0], /Climb down/);
  assert.match(fails(base({ name: "" }))[0], /needs a name/);
});
