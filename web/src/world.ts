// Typed views of the Undercroft's JSON API (see gno/r/undercroft/api.gno).
import { qevalJSON, qevalString } from "./chain/rpc.ts";

export type Kind = "house" | "living" | "chamber" | "sealed";

export interface Room {
  id: number;
  x: number;
  y: number;
  kind: Kind;
  name: string;
  blurb: string;
  path: string;
  owner: string;
  ownerHandle: string;
  visits: number;
  visitors: number;
  height: number;
}

export interface Item {
  id: string;
  name: string;
  glyph: string;
  about?: string;
  room: number;
  minted?: number;
}

export interface RoomDetail extends Room {
  items: Item[];
  verbs: string[];
  acts: boolean;
  gated: boolean;
  sealReason: string;
}

export interface Stack {
  id: string;
  n: number;
  name?: string;
  glyph?: string;
  room?: number;
}

export interface Player {
  address: string;
  handle: string;
  at: number;
  steps: number;
  joined: number;
  inventory: Stack[];
  seen: [number, number][];
  journal: string[];
  scene: string;
}

export interface WorldInfo {
  rooms: number;
  players: number;
  items: number;
  radius: number;
  maxWalk: number;
  maxRoomsPerOwner: number;
  digCooldown: number;
  height: number;
  warden: string;
  path: string;
  events: number;
}

export interface Happening {
  height: number;
  text: string;
}

export const fetchMap = (s?: AbortSignal) => qevalJSON<Room[]>("MapJSON()", s);
export const fetchWorld = (s?: AbortSignal) => qevalJSON<WorldInfo>("WorldJSON()", s);
export const fetchRecent = (s?: AbortSignal) => qevalJSON<Happening[]>("RecentJSON()", s);
export const fetchRoom = (id: number, s?: AbortSignal) => qevalJSON<RoomDetail>(`RoomJSON(${id | 0})`, s);
export const fetchPreview = (id: number, s?: AbortSignal) => qevalString(`Preview(${id | 0})`, s);

export function fetchPlayer(addr: string, s?: AbortSignal): Promise<Player | null> {
  if (!/^g1[0-9a-z]{38}$/.test(addr)) return Promise.resolve(null);
  return qevalJSON<Player | null>(`PlayerJSON("${addr}")`, s);
}

export interface Ledger {
  explorers: { address: string; handle: string; explored: number; steps: number }[];
  rooms: { id: number; name: string; owner: string; visitors: number }[];
}

export const fetchLedger = (s?: AbortSignal) => qevalJSON<Ledger>("LedgerJSON()", s);

/** A piece of a world event: plain text, or a room named in it (written **Name** by the realm). */
export type Bit = { text: string; named?: boolean; room?: Room };

/**
 * Splits a world event into text and room names. Every piece stays plain text:
 * handles and room names are chosen by players, so nothing here becomes markup.
 * A room name links only when exactly that name is on the survey.
 */
export function readHappening(text: string, rooms: Room[]): Bit[] {
  const parts = text.split("**");
  // an unpaired ** is just two asterisks someone typed
  if (parts.length % 2 === 0) return [{ text }];
  const out: Bit[] = [];
  parts.forEach((p, i) => {
    if (!p) return;
    out.push(i % 2 === 1 ? { text: p, named: true, room: rooms.find((r) => r.name === p) } : { text: p });
  });
  return out;
}
