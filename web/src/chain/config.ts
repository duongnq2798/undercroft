// Where the Undercroft lives. The same packages are deployed, from the same
// keys and at the same paths, on gno.land mainnet (gnoland-1) and on the onyx-1
// testnet. Mainnet is the default; `?net=onyx` opens the testnet copy, where
// GNOT is free from a faucet. VITE_RPC / VITE_CHAIN / VITE_WEB override both
// (see .env.development for a local gnodev).
const env: Record<string, string | undefined> = (import.meta as any).env ?? {}; // undefined outside Vite (tests)

export type Net = {
  key: "mainnet" | "onyx" | "custom";
  rpc: string;
  chain: string;
  web: string;
  /** GNOT is free from https://faucet.gno.land/ */
  faucet: boolean;
  /**
   * New packages are parked until gno.land's package approver enables them
   * (code_submission_policy = "inert"), so a freshly deployed room shows up
   * later, not with the next block.
   */
  approval: boolean;
};

export const NETS: Record<"mainnet" | "onyx", Net> = {
  mainnet: { key: "mainnet", rpc: "https://rpc.gno.land:443", chain: "gnoland-1", web: "https://gno.land", faucet: false, approval: true },
  onyx: { key: "onyx", rpc: "https://rpc.onyx.testnets.gno.land:443", chain: "onyx-1", web: "https://onyx.testnets.gno.land", faucet: true, approval: false },
};

/** `?net=onyx` picks the testnet; anything else, or nothing, is mainnet. */
export function pickNet(search: string, e: Record<string, string | undefined> = {}): Net {
  if (e.VITE_RPC || e.VITE_CHAIN) {
    return { key: "custom", rpc: e.VITE_RPC ?? NETS.mainnet.rpc, chain: e.VITE_CHAIN ?? NETS.mainnet.chain, web: e.VITE_WEB ?? NETS.mainnet.web, faucet: true, approval: false };
  }
  return new URLSearchParams(search).get("net") === "onyx" ? NETS.onyx : NETS.mainnet;
}

const search = typeof location === "undefined" ? "" : location.search;
export const NET: Net = pickNet(search, env);
export const RPC: string = NET.rpc;
export const CHAIN_ID: string = NET.chain;
export const GNOWEB: string = NET.web;
/** True on a test network (free GNOT); false on mainnet. */
export const TESTNET: boolean = NET.faucet;

/** Link to this page on the other network (keeps the hash). */
export function otherNetHref(): string {
  return NET.key === "onyx" ? "./" : "./?net=onyx";
}

export const WARDEN = "g1qxrget3ve4rcvg89m4cl39r5h6waxr5xy624ee";
export const REALM = `gno.land/r/${WARDEN}/undercroft`;

/** Minimum gas price on gno.land (gnoland-1 and onyx-1 alike): 1 ugnot per 1000 gas. */
export const UGNOT_PER_GAS = 1 / 1000;
/** Storage deposit on gno.land: 100 ugnot per byte. */
export const UGNOT_PER_BYTE = 100;

/** gnoweb URL of a package path ("gno.land/r/x" -> ".../r/x"). */
export function webURL(pkgPath: string, suffix = ""): string {
  return GNOWEB + pkgPath.replace(/^gno\.land/, "") + suffix;
}

/** The node's own record of a transaction (raw JSON, nothing in between). */
export function txURL(hash: string): string {
  return RPC.replace(/:443$/, "") + "/tx?hash=" + encodeURIComponent(hash);
}

/** A recorded transaction's receipt on the chain it was recorded on (gnoland-1 or onyx-1), not the page's own network. */
export function receiptURL(hash: string, chain: string): string {
  const net = Object.values(NETS).find((n) => n.chain === chain);
  return net ? net.rpc.replace(/:443$/, "") + "/tx?hash=" + encodeURIComponent(hash) : txURL(hash);
}
