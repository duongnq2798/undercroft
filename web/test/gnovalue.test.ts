import { test } from "node:test";
import assert from "node:assert/strict";
import { parseGnoValue, parseGnoJSON, unquoteGo } from "../src/chain/gnovalue.ts";

test("unquotes Go escapes, unicode and raw utf-8 bytes", () => {
  assert.equal(unquoteGo('a\\"b\\\\c\\nd'), 'a"b\\c\nd');
  assert.equal(unquoteGo("\\u2192 \\U0001F344"), "→ 🍄");
  assert.equal(unquoteGo("\\xe2\\x80\\x94"), "—");
});

test("parses string, int and bool results", () => {
  assert.equal(parseGnoValue('("## Echo Cellar\\n\\nhi" string)'), "## Echo Cellar\n\nhi");
  assert.equal(parseGnoValue("(7 int)"), 7);
  assert.equal(parseGnoValue("(true bool)\n"), true);
});

test("parses the first of several values", () => {
  assert.equal(parseGnoValue('("a" string)\n(3 int)'), "a");
});

test("parses JSON carried in a string result", () => {
  const raw = '("[{\\"id\\":0,\\"name\\":\\"The Trapdoor\\"}]" string)';
  assert.deepEqual(parseGnoJSON(raw), [{ id: 0, name: "The Trapdoor" }]);
});

test("rejects garbage instead of guessing", () => {
  assert.throws(() => parseGnoValue("panic: boom"));
});
