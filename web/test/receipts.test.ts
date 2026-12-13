import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { receiptURL } from "../src/chain/config.ts";

const tour = JSON.parse(readFileSync(new URL("../src/data/tour.json", import.meta.url), "utf8"));
const measured = JSON.parse(readFileSync(new URL("../src/data/measured.json", import.meta.url), "utf8"));
const RPC_OF: Record<string, string> = { "gnoland-1": "https://rpc.gno.land/tx?hash=", "onyx-1": "https://rpc.onyx.testnets.gno.land/tx?hash=" };

test("the page's numbers come from the mainnet tour", () => {
  assert.equal(measured.network, "gnoland-1");
  assert.equal(measured.source, "mainnet-tour.tsv");
  assert.equal(tour.tour.length, 19);
});

test("every receipt links to the chain it was recorded on, whatever network the page reads", () => {
  const rows = [...tour.tour.map((r: { hash: string }) => ({ ...r, chain: tour.network })), ...tour.deploys];
  assert.ok(tour.deploys.some((d: { chain: string }) => d.chain === "onyx-1"), "the browser-built rooms were measured on onyx-1");
  for (const r of rows) {
    assert.ok(RPC_OF[r.chain], `${r.hash} has a known chain (${r.chain})`);
    assert.equal(receiptURL(r.hash, r.chain), RPC_OF[r.chain] + encodeURIComponent(r.hash));
  }
});

test("the deploy chart shows the Grotto that runs, and names the rooms built on onyx-1", async () => {
  const { deployName } = await import("../src/story.ts");
  const paths = tour.deploys.map((d: { path: string }) => d.path);
  assert.ok(paths.includes("gno.land/r/g14vqqfw7m9u2ajd9utec37hyx9gsj87cchxn6u2/grotto2"));
  assert.ok(!paths.includes("gno.land/r/g14vqqfw7m9u2ajd9utec37hyx9gsj87cchxn6u2/grotto"), "the never-enabled first submission is left out");
  const names = tour.deploys.filter((d: { chain: string }) => d.chain === "onyx-1").map((d: { path: string; name?: string }) => deployName(d, []));
  assert.deepEqual(names.sort(), ["Cartographer's Nook", "Salt Mine"]);
});
