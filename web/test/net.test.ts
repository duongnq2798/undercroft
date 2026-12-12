import { test } from "node:test";
import assert from "node:assert/strict";
import { NETS, pickNet } from "../src/chain/config.ts";

test("mainnet is the default network", () => {
  assert.equal(pickNet("").chain, "gnoland-1");
  assert.equal(pickNet("?net=mainnet").chain, "gnoland-1");
  assert.equal(pickNet("?net=anything").chain, "gnoland-1");
  assert.equal(pickNet("").approval, true, "mainnet parks new packages for approval");
  assert.equal(pickNet("").faucet, false);
});

test("?net=onyx opens the testnet copy", () => {
  const n = pickNet("?net=onyx");
  assert.deepEqual(n, NETS.onyx);
  assert.equal(n.faucet, true);
  assert.equal(n.approval, false);
});

test("VITE_ overrides win (local gnodev)", () => {
  const n = pickNet("?net=onyx", { VITE_RPC: "http://127.0.0.1:26657", VITE_CHAIN: "dev", VITE_WEB: "http://127.0.0.1:8888" });
  assert.equal(n.key, "custom");
  assert.equal(n.chain, "dev");
  assert.equal(n.rpc, "http://127.0.0.1:26657");
  assert.equal(n.approval, false);
});
