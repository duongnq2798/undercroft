import { test } from "node:test";
import assert from "node:assert/strict";

import { readReceipt, chainMessage, WalletError, gasFor, switchNetwork, settle, hashToBase64, deploy } from "../src/chain/adena.ts";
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

// The reply real Adena 1.23 gave for a Go e on onyx-1, and what the node then had for it.
const adenaReply = { status: "success", data: { error: null, data: null, Log: "", hash: "66fd0a5f639b9515e97cabf0278d1819f55758b845a79368bb00b85443822975" }, code: 0, message: "Transaction has been successfully executed.", type: "TRANSACTION_SUCCESS" };
const foundry = '("## Brass Foundry\\n\\nA squat furnace." string)\n';

test("a thin Adena reply is filled in from the node once the transaction is in a block", async () => {
  const thin = readReceipt(adenaReply);
  assert.equal(thin.height, 0);
  const asked: string[] = [];
  let calls = 0;
  const r = await settle(thin, async (h) => {
    asked.push(h);
    return ++calls < 3 ? null : { height: "1670014", tx_result: { ResponseBase: { Error: null, Data: Buffer.from(foundry).toString("base64"), Log: "" }, GasWanted: "19818785", GasUsed: "18017768" } };
  }, 5, 0);
  assert.equal(asked[0], "Zv0KX2OblRXpfKvwJ40YGfVXWLhFp5NouwC4VEOCKXU=");
  assert.equal(r.hash, "Zv0KX2OblRXpfKvwJ40YGfVXWLhFp5NouwC4VEOCKXU=");
  assert.equal(r.height, 1670014);
  assert.equal(r.gasUsed, 18017768);
  assert.equal(r.gasWanted, 19818785);
  assert.equal(r.result, "## Brass Foundry\n\nA squat furnace.");
});

test("a transaction that failed in its block is an error, not a receipt", async () => {
  await assert.rejects(settle(readReceipt(adenaReply), async () => ({ height: 9, tx_result: { ResponseBase: { Error: { "@type": "/std.InternalError" }, Log: 'undercroft: the door is shut\n--- stack' } } }), 1, 0),
    (e: any) => e instanceof WalletError && e.problem.kind === "failed" && e.problem.message === "the door is shut");
});

test("a full receipt is left alone; a slow block keeps the base64 hash", async () => {
  const full = { hash: "h=", height: 5, gasUsed: 1, gasWanted: 2, result: "" };
  assert.equal(await settle(full, async () => { throw new Error("not called"); }), full);
  const r = await settle(readReceipt(adenaReply), async () => null, 2, 0);
  assert.equal(r.height, 0);
  assert.equal(r.hash, hashToBase64(adenaReply.data.hash));
});

// Found with real Adena on onyx-1: the builder listed saltmine.gno before gnomod.toml and the
// chain refused the package (InvalidPkgPathError: unsorted files). gnokey had always sorted them.
test("a deploy sends the package files sorted by name, as the chain requires", async () => {
  let sent: any;
  (globalThis as any).window = { adena: { DoContract: async (tx: any) => ((sent = tx), { status: "success", data: { hash: "h=", height: 7 } }) } };
  try {
    await deploy("g1me", "saltmine", "gno.land/r/g1me/saltmine", [{ name: "saltmine.gno", body: "package saltmine" }, { name: "gnomod.toml", body: "module = \"gno.land/r/g1me/saltmine\"" }]);
    assert.deepEqual(sent.messages[0].value.package.files.map((f: any) => f.name), ["gnomod.toml", "saltmine.gno"]);
  } finally { delete (globalThis as any).window; }
});

// Adena injects window.adena shortly after load; a click before that must wait, not report "missing".
test("waits for Adena to inject itself, and gives up after the timeout", async () => {
  const { whenAdena } = await import("../src/chain/adena.ts");
  (globalThis as any).window = {};
  try {
    setTimeout(() => { (globalThis as any).window.adena = {}; }, 250);
    assert.equal(await whenAdena(2000), true);
    delete (globalThis as any).window.adena;
    assert.equal(await whenAdena(200), false);
  } finally { delete (globalThis as any).window; }
});
