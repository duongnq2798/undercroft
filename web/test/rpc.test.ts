import { test } from "node:test";
import assert from "node:assert/strict";
import { ChainError, abciQuery } from "../src/chain/rpc.ts";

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
