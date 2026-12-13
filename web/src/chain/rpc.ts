// Read-only access to gno.land over plain JSON-RPC: no SDK, one fetch per query.
import { RPC, REALM } from "./config.ts";
import { parseGnoJSON, parseGnoValue } from "./gnovalue.ts";

export class ChainError extends Error {
  readonly raw: string;
  /** The node missed this one (no answer in time, unreachable, busy): asking again may work.
   *  False when the node did answer and the answer was an error, which asking again would only repeat. */
  readonly transient: boolean;
  constructor(message: string, raw: string, transient = false) {
    super(message);
    this.raw = raw;
    this.transient = transient;
  }
}

const b64 = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
const unb64 = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)));

let nextId = 1;

/** How long a read waits for the node before the page says so (a stalled node used to leave the survey blank forever). */
export const QUERY_TIMEOUT_MS = 12_000;

/** Runs `fn` again after `waitMs` when the node missed the request (a transient ChainError), up to `tries` runs in all:
 *  a public node that misses one request should not put an error in front of the reader, and an error the
 *  node or the realm did answer with should not wait 1.5 s to reach the reader only to say the same thing. */
export async function retry<T>(fn: () => Promise<T>, tries = 2, waitMs = 1500): Promise<T> {
  for (let i = 1; ; i++) {
    try {
      return await fn();
    } catch (e) {
      if (!(e instanceof ChainError) || !e.transient || i >= tries) throw e;
      await new Promise((r) => setTimeout(r, waitMs));
    }
  }
}

/** One JSON-RPC round trip, bounded by `timeoutMs`; the caller's own abort passes through untouched. */
async function post(payload: unknown, signal: AbortSignal | undefined, timeoutMs: number): Promise<{ res: Response; body: any }> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(new DOMException("timeout", "TimeoutError")), timeoutMs);
  const onAbort = () => ctl.abort(signal!.reason);
  if (signal?.aborted) onAbort();
  else signal?.addEventListener("abort", onAbort, { once: true });
  try {
    const res = await fetch(RPC, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload), signal: ctl.signal });
    if (!res.ok) throw new ChainError(`The node answered ${res.status}.`, await res.text(), res.status >= 500 || res.status === 429);
    return { res, body: await res.json() };
  } catch (e) {
    if (ctl.signal.aborted && !signal?.aborted) {
      throw new ChainError(`The gno.land node did not answer within ${Math.round(timeoutMs / 1000)} s.`, String((e as Error)?.message ?? e), true);
    }
    // fetch rejects with a TypeError when the connection itself fails
    if (e instanceof TypeError && !signal?.aborted) throw new ChainError("The gno.land node could not be reached.", e.message, true);
    throw e;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
}

export async function abciQuery(path: string, data: string, signal?: AbortSignal, timeoutMs = QUERY_TIMEOUT_MS): Promise<string> {
  const { body } = await post({ jsonrpc: "2.0", id: nextId++, method: "abci_query", params: { path, data: b64(data) } }, signal, timeoutMs);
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
  const { body } = await post({ jsonrpc: "2.0", id: nextId++, method: "status", params: {} }, undefined, QUERY_TIMEOUT_MS);
  return Number(body.result?.sync_info?.latest_block_height ?? 0);
}

async function rpcCall(method: string, params: Record<string, string>): Promise<any> {
  return (await post({ jsonrpc: "2.0", id: nextId++, method, params }, undefined, QUERY_TIMEOUT_MS)).body.result;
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
