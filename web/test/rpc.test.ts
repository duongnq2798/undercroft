import { test } from "node:test";
import assert from "node:assert/strict";
import { ChainError, abciQuery, retry } from "../src/chain/rpc.ts";

// A node that accepts the connection and never answers: the page used to wait
// on it forever, with a blank survey and no message.
function stalledFetch(): typeof fetch {
  return ((_url: string, init?: RequestInit) =>
    new Promise((_ok, fail) => {
      init?.signal?.addEventListener("abort", () => fail(init.signal!.reason ?? new DOMException("aborted", "AbortError")));
    })) as typeof fetch;
}

test("a query to a node that never answers fails with a ChainError instead of hanging", async () => {
  const real = globalThis.fetch;
  globalThis.fetch = stalledFetch();
  try {
    const t0 = Date.now();
    await assert.rejects(abciQuery("vm/qeval", "x", undefined, 50), (e: unknown) => {
      assert.ok(e instanceof ChainError, "is a ChainError");
      assert.match((e as Error).message, /did not answer/);
      return true;
    });
    assert.ok(Date.now() - t0 < 1000, "gave up near the deadline");
  } finally {
    globalThis.fetch = real;
  }
});

test("a caller's own abort still aborts (not reported as a slow node)", async () => {
  const real = globalThis.fetch;
  globalThis.fetch = stalledFetch();
  try {
    const c = new AbortController();
    const p = abciQuery("vm/qeval", "x", c.signal, 5000);
    c.abort();
    await assert.rejects(p, (e: unknown) => !(e instanceof ChainError));
  } finally {
    globalThis.fetch = real;
  }
});

test("a node hiccup is retried once before the reader sees an error", async () => {
  let calls = 0;
  const v = await retry(async () => { calls++; if (calls === 1) throw new ChainError("did not answer"); return 7; }, 2, 1);
  assert.equal(v, 7);
  assert.equal(calls, 2);
});

test("a node that stays silent still surfaces its error after the retry", async () => {
  let calls = 0;
  await assert.rejects(retry(async () => { calls++; throw new ChainError("did not answer " + calls); }, 2, 1), /did not answer 2/);
  assert.equal(calls, 2);
});

test("errors that are not the node's (a cancelled read, a bug) are not retried", async () => {
  let calls = 0;
  await assert.rejects(retry(async () => { calls++; throw new TypeError("bad"); }, 2, 1), TypeError);
  assert.equal(calls, 1);
});

test("a node that cannot be reached is the node's trouble too (so it is retried)", async () => {
  const real = globalThis.fetch;
  globalThis.fetch = (() => Promise.reject(new TypeError("Failed to fetch"))) as typeof fetch;
  try {
    await assert.rejects(abciQuery("vm/qeval", "x"), (e: unknown) => e instanceof ChainError && /could not be reached/.test((e as Error).message));
  } finally {
    globalThis.fetch = real;
  }
});
