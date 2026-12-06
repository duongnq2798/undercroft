import { test } from "node:test";
import assert from "node:assert/strict";

import { readReceipt, chainMessage, WalletError, gasFor, switchNetwork } from "../src/chain/adena.ts";
import { CHAIN_ID } from "../src/chain/config.ts";

const scene = '("## Brass Foundry\\n\\nWhoomph. (1/3)" string)\n';
const b64 = Buffer.from(scene).toString("base64");

test("reads a camelCase receipt with base64 result data", () => {
  const r = readReceipt({
    status: "success",
    data: { hash: "abc=", height: "120", deliverTx: { ResponseBase: { Data: b64 }, GasUsed: "11689992", GasWanted: "30000000" } },
  });
  assert.equal(r.result, "## Brass Foundry\n\nWhoomph. (1/3)");
  assert.equal(r.height, 120);
  assert.equal(r.gasUsed, 11689992);
});

test("reads a snake_case receipt with plain result data", () => {
  const r = readReceipt({ status: "success", data: { hash: "h", height: 5, deliver_tx: { response_base: { data: scene }, gas_used: 7 } } });
  assert.equal(r.result, "## Brass Foundry\n\nWhoomph. (1/3)");
  assert.equal(r.gasUsed, 7);
});

test("a rejected signature is its own problem", () => {
  assert.throws(() => readReceipt({ status: "failure", type: "TRANSACTION_REJECTED" }), (e: any) => e instanceof WalletError && e.problem.kind === "rejected");
});

test("realm panics are shown without VM noise", () => {
  const msg = 'Data: &errors.errorString{s:"undercroft: you are not carrying gno.land/x:key\\n--- stack"}';
  assert.equal(chainMessage({ message: msg }), "you are not carrying gno.land/x:key");
});

test("walking longer routes asks for more gas, capped", () => {
  assert.ok(gasFor("Walk", 5) > gasFor("Walk", 1));
  assert.equal(gasFor("Walk", 99), 90_000_000);
});

// Adena v1.23 on a real browser: the person had already switched to onyx-1 in the wallet,
// so SwitchNetwork answered with a failure that means "nothing to do".
test("switching to the chain the wallet is already on is not an error", async () => {
  const calls: string[] = [];
  (globalThis as any).window = { adena: {
    SwitchNetwork: async (id: string) => (calls.push("switch " + id), { status: "failure", data: { chainId: id }, code: 4001, message: "Unable to change to the current network.", type: "REDUNDANT_CHANGE_REQUEST" }),
    AddNetwork: async () => (calls.push("add"), { status: "success" }),
  } };
  try {
    await switchNetwork();
    assert.deepEqual(calls, ["switch " + CHAIN_ID]);
  } finally { delete (globalThis as any).window; }
});

test("an unknown network is added, then switched to; a real refusal still throws", async () => {
  const calls: string[] = [];
  let known = false;
  (globalThis as any).window = { adena: {
    SwitchNetwork: async () => (calls.push("switch"), known ? { status: "success" } : { status: "failure", type: "UNADDED_NETWORK" }),
    AddNetwork: async () => (calls.push("add"), (known = true), { status: "success" }),
  } };
  try {
    await switchNetwork();
    assert.deepEqual(calls, ["switch", "add", "switch"]);
    (globalThis as any).window.adena.SwitchNetwork = async () => ({ status: "failure", type: "SWITCH_NETWORK_REJECTED", message: "no" });
    (globalThis as any).window.adena.AddNetwork = async () => ({ status: "failure" });
    await assert.rejects(switchNetwork(), (e: any) => e instanceof WalletError && e.problem.kind === "failed");
  } finally { delete (globalThis as any).window; }
});
