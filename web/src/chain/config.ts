// Where the Undercroft lives. Override with VITE_RPC / VITE_CHAIN / VITE_WEB
// (see .env.development for a local gnodev).
const env: Record<string, string | undefined> = (import.meta as any).env ?? {}; // undefined outside Vite (tests)

export const RPC: string = env.VITE_RPC ?? "https://rpc.onyx.testnets.gno.land:443";
export const CHAIN_ID: string = env.VITE_CHAIN ?? "onyx-1";
export const GNOWEB: string = env.VITE_WEB ?? "https://onyx.testnets.gno.land";

export const WARDEN = "g1qxrget3ve4rcvg89m4cl39r5h6waxr5xy624ee";
export const REALM = `gno.land/r/${WARDEN}/undercroft`;

/** Minimum gas price on onyx-1: 1 ugnot per 1000 gas. */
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
