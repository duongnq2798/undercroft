// The demo's running order: each scene's length and its narration. Demo.tsx lays
// the scenes end to end from this list, and scripts/voice.mjs makes one clip per
// line, starting `lead` seconds into its scene. Every fact a line says is on
// screen in that scene.
export type Scene = { id: string; name: string; len: number; say?: string; lead?: number };

export const SCENES: Scene[] = [
  { id: "hook", name: "The question", len: 6, lead: 0.15, say: "What's under the tavern? A dungeon on gno.land, dug by strangers." },
  { id: "mines", name: "Research: cross-sections", len: 8, say: "Five hundred years ago, Agricola drew mines as cuts through the hill: shafts and tunnels under the houses." },
  { id: "gnomes", name: "Research: gnomes", len: 7.5, say: "Paracelsus named the gnome: a spirit that moves through rock the way a fish moves through water." },
  { id: "surveys", name: "Research: undercrofts and surveys", len: 9.5, say: "An undercroft is the room beneath a building. In 1842, Stephen Bishop, an enslaved guide, mapped Mammoth Cave by hand." },
  { id: "adventure", name: "Research: the first text adventure", len: 12.5, say: "Will Crowther, a caver, turned his survey into Colossal Cave Adventure, the first text adventure. Undercroft asks: what if every room had a different author?" },
  { id: "survey", name: "The survey, from the chain", len: 14, say: "Here, every room is a smart contract that someone wrote and deployed on gno.land. This map is read live from gno.land mainnet: eight rooms, by two authors." },
  { id: "descend", name: "Climb down", len: 10.5, say: "There's no sign-up: your wallet is your explorer. Climb down, and the page goes dark. You see only what your lantern has reached." },
  { id: "step", name: "A step is a transaction", len: 10.5, say: "One step is one transaction. Your gnome waits at the door until the block lands, then the map inks the room you walked into." },
  { id: "find", name: "A find", len: 9.5, say: "Pick a glowcap, and the Grotto's own code mints it. The chain counts every copy ever made: this one is the second." },
  { id: "authors", name: "A whole route, one transaction", len: 13, say: "Click a room on the survey, and the page plots a route through open doors. One transaction walks all of it, and every door on the way still runs its own check." },
  { id: "key", name: "The Foundry's key", len: 9, say: "The Brass Foundry wants three pulls, on three different blocks. Then it casts a key that only it can mint." },
  { id: "door", name: "Rooms read each other", len: 11, say: "Next door, the Clockwork Door imports the Foundry's code and asks for that key. Rooms read each other, so they compose like parts." },
  { id: "refused", name: "Doors can say no", len: 8, say: "And doors can say no. The Vault of Three wants a lantern, the key, and a token from the well." },
  { id: "treasures", name: "Treasures and the quest", len: 11, say: "Every treasure down here was minted by a room's own code, so none can be forged. The cabinet stamps yours, and counts how far down you've been." },
  { id: "rules", name: "What a room can do", len: 15, say: "Why trust a stranger's room? It never gets your wallet. It gets a Visit, a pass that dies when the call returns. The world realm enforces the rules, and no room can trap you." },
  { id: "dig", name: "Anyone can dig", len: 14.5, say: "Anyone can dig the next room. Pick a free cell, describe it, and the page writes the Gno and deploys it with one signature. On mainnet, a new room opens once gno.land approves the package." },
  { id: "numbers", name: "Measured", len: 12, say: "Every number here was measured on gno.land mainnet: a full tour of nineteen transactions, each one with its hash." },
  { id: "end", name: "Where to go", len: 12, say: "Undercroft. Climb down, read the code, and dig a room of your own." },
];

/** Start of each scene, in seconds. */
export const starts = (() => {
  let t = 0;
  return Object.fromEntries(SCENES.map((s) => { const at = t; t += s.len; return [s.id, at]; })) as Record<string, number>;
})();
export const TOTAL = SCENES.reduce((n, s) => n + s.len, 0);
