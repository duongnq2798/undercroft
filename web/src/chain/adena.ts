// Writing to the chain through the Adena wallet extension. Nothing here holds
// keys: Adena signs, we only describe the call.
import { CHAIN_ID, REALM, RPC, UGNOT_PER_GAS } from "./config.ts";
import { parseGnoValue } from "./gnovalue.ts";

interface AdenaResponse {
  code?: number;
  status?: string;
  type?: string;
  message?: string;
  data?: any;
}

interface Adena {
  AddEstablish(name: string): Promise<AdenaResponse>;
  GetAccount(): Promise<AdenaResponse>;
  SwitchNetwork(chainId: string): Promise<AdenaResponse>;
  AddNetwork(n: { chainId: string; chainName: string; rpcUrl: string }): Promise<AdenaResponse>;
  DoContract(tx: { messages: unknown[]; gasFee: number; gasWanted: number; memo?: string }): Promise<AdenaResponse>;
  On?(event: "changedAccount" | "changedNetwork", cb: (v: unknown) => void): void;
}

declare global {
  interface Window {
    adena?: Adena;
  }
}

export type WalletProblem =
  | { kind: "missing" }
  | { kind: "rejected" }
  | { kind: "network"; current: string }
  | { kind: "locked" }
  | { kind: "failed"; message: string; raw: string };

export class WalletError extends Error {
  readonly problem: WalletProblem;
  constructor(problem: WalletProblem) {
    super(problem.kind);
    this.problem = problem;
  }
}

export const hasAdena = () => typeof window !== "undefined" && !!window.adena;

/**
 * Adena injects window.adena a moment after the page loads, so a fast click
 * (or a check made at startup) can find nothing there yet. Wait up to `ms`.
 */
export async function whenAdena(ms = 2500): Promise<boolean> {
  for (let t = 0; !hasAdena() && t < ms; t += 100) await new Promise((ok) => setTimeout(ok, 100));
  return hasAdena();
}

function wallet(): Adena {
  if (!window.adena) throw new WalletError({ kind: "missing" });
  return window.adena;
}

/** Connect, make sure we are on the right chain, return the address. */
export async function connect(): Promise<string> {
  await whenAdena();
  const a = wallet();
  const est = await a.AddEstablish("Undercroft");
  if (est.status === "failure" && est.type !== "ALREADY_CONNECTED") {
    throw new WalletError(est.type === "CONNECTION_REJECTED" ? { kind: "rejected" } : { kind: "failed", message: est.message ?? "Adena refused the connection.", raw: JSON.stringify(est) });
  }
  return account();
}

export async function account(): Promise<string> {
  const acc = await wallet().GetAccount();
  if (acc.status !== "success" || !acc.data?.address) {
    throw new WalletError(acc.type === "WALLET_LOCKED" ? { kind: "locked" } : { kind: "failed", message: acc.message ?? "Adena gave no account.", raw: JSON.stringify(acc) });
  }
  const chain = acc.data.chainId ?? acc.data.chain_id ?? "";
  if (chain && chain !== CHAIN_ID) throw new WalletError({ kind: "network", current: chain });
  return acc.data.address as string;
}

// Adena's answer when the wallet is already on the chain we asked for
// (for example, the person switched in the wallet before pressing our button).
const ALREADY_THERE = "REDUNDANT_CHANGE_REQUEST";

/** Ask Adena to switch to our chain, adding it first if it does not know it. */
export async function switchNetwork(): Promise<void> {
  const a = wallet();
  let r = await a.SwitchNetwork(CHAIN_ID);
  if (r.type === ALREADY_THERE) return;
  if (r.status !== "success") {
    await a.AddNetwork({ chainId: CHAIN_ID, chainName: CHAIN_ID, rpcUrl: RPC });
    r = await a.SwitchNetwork(CHAIN_ID);
    if (r.type === ALREADY_THERE) return;
  }
  if (r.status !== "success") throw new WalletError({ kind: "failed", message: r.message ?? "Could not switch network.", raw: JSON.stringify(r) });
}

/** Calls back with the chain id whenever the person changes network inside Adena. */
export function onNetworkChange(cb: (chainId: string) => void): void {
  window.adena?.On?.("changedNetwork", (v) => cb(typeof v === "string" ? v : String((v as any)?.chainId ?? (v as any)?.data?.chainId ?? "")));
}

export interface Receipt {
  hash: string;
  height: number;
  gasUsed: number;
  gasWanted: number;
  result: string; // the function's return value, decoded
}

/** Gas we ask for per call. Measured use is 11–30M; walking costs more per step. */
export function gasFor(func: string, steps = 1): number {
  if (func === "Walk") return Math.min(20_000_000 + steps * 5_000_000, 90_000_000);
  if (func === "Carve") return 40_000_000;
  return 30_000_000;
}

export async function call(caller: string, func: string, args: string[], steps = 1): Promise<Receipt> {
  const gasWanted = gasFor(func, steps);
  const res = await wallet().DoContract({
    messages: [{ type: "/vm.m_call", value: { caller, send: "", pkg_path: REALM, func, args } }],
    gasFee: Math.ceil(gasWanted * UGNOT_PER_GAS),
    gasWanted,
    memo: "",
  });
  return settle(readReceipt(res));
}

export interface PkgFile {
  name: string;
  body: string;
}

/** Gas we ask for to deploy a room realm (Adena estimates its own; the dev signer uses this). */
export const DEPLOY_GAS = 60_000_000;

/**
 * Deploy a package with Adena (/vm.m_addpkg). The message shape is the one
 * Adena validates (packages/adena-extension/src/common/validation/
 * validation-message.ts): creator, package {name, path, files[{name, body}]}.
 */
export async function deploy(creator: string, name: string, path: string, files: PkgFile[]): Promise<Receipt> {
  // The chain refuses a package whose files are not sorted by name (tm2
  // MemPackage.ValidateBasic, reported as InvalidPkgPathError). gnokey sorts
  // for you; Adena sends the files in the order given.
  const sorted = [...files].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  const res = await wallet().DoContract({
    messages: [{ type: "/vm.m_addpkg", value: { creator, package: { name, path, files: sorted }, send: "", max_deposit: "" } }],
    gasFee: Math.ceil(DEPLOY_GAS * UGNOT_PER_GAS),
    gasWanted: DEPLOY_GAS,
    memo: "",
  });
  return settle(readReceipt(res));
}

/** Turn whatever shape Adena returns into a Receipt, or throw a WalletError. */
export function readReceipt(res: AdenaResponse): Receipt {
  if (res.status !== "success") {
    if (res.type === "TRANSACTION_REJECTED" || res.code === 4000 && /reject/i.test(res.message ?? "")) {
      throw new WalletError({ kind: "rejected" });
    }
    throw new WalletError({ kind: "failed", message: chainMessage(res), raw: JSON.stringify(res).slice(0, 4000) });
  }
  const d = res.data ?? {};
  const deliver = pick(d, "deliverTx", "deliver_tx") ?? {};
  const base = pick(deliver, "ResponseBase", "response_base") ?? deliver;
  const err = pick(base, "Error", "error");
  if (err) throw new WalletError({ kind: "failed", message: chainMessage({ message: pick(base, "Log", "log") ?? JSON.stringify(err) }), raw: JSON.stringify(d).slice(0, 4000) });
  const rawData = pick(base, "Data", "data");
  let result = "";
  if (typeof rawData === "string" && rawData) {
    const text = looksBase64(rawData) ? new TextDecoder().decode(Uint8Array.from(atob(rawData), (c) => c.charCodeAt(0))) : rawData;
    try {
      result = String(parseGnoValue(text));
    } catch {
      result = "";
    }
  }
  return {
    hash: String(pick(d, "hash", "txHash") ?? ""),
    height: Number(pick(d, "height") ?? 0),
    gasUsed: Number(pick(deliver, "GasUsed", "gasUsed", "gas_used") ?? 0),
    gasWanted: Number(pick(deliver, "GasWanted", "gasWanted", "gas_wanted") ?? 0),
    result,
  };
}

/** The node's /tx takes a base64 hash; Adena 1.23 hands back hex. */
export function hashToBase64(h: string): string {
  if (!/^[0-9a-fA-F]{64}$/.test(h)) return h;
  let bin = "";
  for (let i = 0; i < 64; i += 2) bin += String.fromCharCode(parseInt(h.slice(i, i + 2), 16));
  return btoa(bin);
}

type NodeTx = { height: string | number; tx_result: unknown } | null;

async function txFromNode(hash: string): Promise<NodeTx> {
  const res = await fetch(RPC, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tx", params: { hash } }),
  });
  return ((await res.json()).result as NodeTx) ?? null;
}

/**
 * Adena 1.23 answers a signed call with only a hex hash: no block, no gas, no
 * result ({status:"success", data:{error:null, data:null, Log:"", hash}}).
 * When the wallet's answer is that thin, read the transaction from the node
 * once it is in a block: the real height, gas and result, or the realm's
 * error if it failed there. Waiting for the block also means the reads that
 * follow see the new state.
 */
export async function settle(r: Receipt, lookup: (hash: string) => Promise<NodeTx> = txFromNode, tries = 30, waitMs = 1000): Promise<Receipt> {
  if (r.height > 0 || !r.hash) return r;
  const hash = hashToBase64(r.hash);
  for (let i = 0; i < tries; i++) {
    const tx = await lookup(hash).catch(() => null);
    if (tx) return readReceipt({ status: "success", data: { hash, height: tx.height, deliverTx: tx.tx_result } });
    await new Promise((ok) => setTimeout(ok, waitMs));
  }
  return { ...r, hash }; // not in a block yet: keep the hash, which still links to the node
}

function pick(o: any, ...keys: string[]): any {
  if (!o || typeof o !== "object") return undefined;
  for (const k of keys) if (o[k] !== undefined && o[k] !== null) return o[k];
  return undefined;
}

function looksBase64(s: string): boolean {
  return /^[A-Za-z0-9+/]+={0,2}$/.test(s) && s.length % 4 === 0 && !s.startsWith("(");
}

/** The realm's panic message, without the VM's stack noise. */
export function chainMessage(res: { message?: string }): string {
  const m = res.message ?? "";
  const hit = /undercroft: ([^\n"\\]+)/.exec(m);
  if (hit) return hit[1].trim();
  return m.split("\n")[0].slice(0, 200) || "The transaction failed.";
}
