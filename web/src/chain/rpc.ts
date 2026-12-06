// Read-only access to gno.land over plain JSON-RPC: no SDK, one fetch per query.
import { RPC, REALM } from "./config.ts";
import { parseGnoJSON, parseGnoValue } from "./gnovalue.ts";

export class ChainError extends Error {
  readonly raw: string;
  constructor(message: string, raw: string) {
    super(message);
    this.raw = raw;
  }
}

const b64 = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
const unb64 = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)));

let nextId = 1;

export async function abciQuery(path: string, data: string, signal?: AbortSignal): Promise<string> {
  const res = await fetch(RPC, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: nextId++, method: "abci_query", params: { path, data: b64(data) } }),
    signal,
  });
  if (!res.ok) throw new ChainError(`The node answered ${res.status}.`, await res.text());
  const body = await res.json();
  if (body.error) throw new ChainError("The node refused the query.", JSON.stringify(body.error));
  const base = body.result?.response?.ResponseBase;
  if (base?.Error) throw new ChainError(firstLine(base.Error.value ?? "query failed"), base.Log ?? "");
  return base?.Data ? unb64(base.Data) : "";
}

function firstLine(s: string): string {
  return s.split("\n")[0].replace(/^.*?:\d+:\d+: /, "");
}

/** Evaluate an expression in the Undercroft realm, e.g. `MapJSON()`. */
export function qeval(expr: string, signal?: AbortSignal): Promise<string> {
  return abciQuery("vm/qeval", `${REALM}.${expr}`, signal);
}

export async function qevalJSON<T>(expr: string, signal?: AbortSignal): Promise<T> {
  return parseGnoJSON<T>(await qeval(expr, signal));
}

export async function qevalString(expr: string, signal?: AbortSignal): Promise<string> {
  const v = parseGnoValue(await qeval(expr, signal));
  return String(v);
}

/** Whether a package path is already taken (vm/qfile lists a package's files). */
export async function pathExists(path: string, signal?: AbortSignal): Promise<boolean> {
  try {
    await abciQuery("vm/qfile", path, signal);
    return true;
  } catch (e) {
    if (e instanceof ChainError && /InvalidPackage|does not exist|not found/i.test(e.message + " " + e.raw)) return false;
    throw e;
  }
}

/** Latest block height, from the node's status. */
export async function latestHeight(): Promise<number> {
  const res = await fetch(RPC, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: nextId++, method: "status", params: {} }),
  });
  const body = await res.json();
  return Number(body.result?.sync_info?.latest_block_height ?? 0);
}

async function rpcCall(method: string, params: Record<string, string>): Promise<any> {
  const res = await fetch(RPC, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: nextId++, method, params }),
  });
  return (await res.json()).result;
}

/**
 * How fast the chain is going, measured from two real block headers: the latest
 * one and one `span` blocks before it. Used to say roughly how long ago a block was.
 */
export async function blockClock(span = 2000): Promise<{ height: number; time: number; msPerBlock: number }> {
  const st = await rpcCall("status", {});
  const height = Number(st.sync_info.latest_block_height);
  const time = Date.parse(st.sync_info.latest_block_time);
  const old = await rpcCall("block", { height: String(Math.max(1, height - span)) });
  const then = Date.parse(old.block.header.time);
  return { height, time, msPerBlock: (time - then) / Math.min(span, height - 1) };
}
