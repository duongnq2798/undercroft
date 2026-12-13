// The first screen's logic, kept out of the component so it can be tested without a DOM.
import { artSrcset, type Art } from "./art.ts";

/** Visitors on the home view get the hero; players and the #numbers, #rules and #dig pages start at their content. */
export function showHero(mode: "intro" | "ghost" | "play", page: string): boolean {
  return page === "" && mode !== "play";
}

/** Whether <html> carries "no-hero": while the app checks for a returning explorer the hero stays hidden
 * (index.html hid it before first paint), so a reload below ground never flashes the first screen. */
export function heroHidden(mode: "intro" | "ghost" | "play", page: string, checking: boolean): boolean {
  return checking || !showHero(mode, page);
}

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** "10 rooms by 4 authors · block 1,819,212 · gno.land onyx-1", every figure read from the chain. */
export function liveLine(rooms: { owner: string }[] | null, height: number | null, chain: string): string {
  if (!rooms) return `Reading the survey from gno.land ${chain}…`;
  const authors = new Set(rooms.map((r) => r.owner)).size;
  const parts = [`${plural(rooms.length, "room")} by ${plural(authors, "author")}`];
  if (height) parts.push(`block ${height.toLocaleString("en-US")}`);
  parts.push(`gno.land ${chain}`);
  return parts.join(" · ");
}

export type Source = { media?: string; type: "image/avif" | "image/webp"; srcset: string; sizes: string };
export type Picture = {
  sources: Source[];
  img: { src: string; width: number; height: number; alt: ""; fetchpriority: "high"; decoding: "async" };
};

const PHONE = "(max-width: 640px)";
/** The phone painting fills the screen; the wide one fills it too, until a wide screen (styles.css) starts it 16% in. */
const PHONE_SIZES = "100vw";
const WIDE_SIZES = "(min-width: 1024px) 84vw, 100vw";

/** The <picture> for the hero: the 4:5 phone painting first (when there is one), then the wide one. */
export function heroPicture(desktop: Art | null, phone: Art | null): Picture | null {
  if (!desktop) return null;
  const pair = (a: Art, sizes: string, media?: string): Source[] => [
    { media, type: "image/avif", srcset: artSrcset(a, "avif"), sizes },
    { media, type: "image/webp", srcset: artSrcset(a, "webp"), sizes },
  ];
  const fallback = desktop.widths.includes(1600) ? 1600 : desktop.widths[desktop.widths.length - 1];
  return {
    sources: [...(phone ? pair(phone, PHONE_SIZES, PHONE) : []), ...pair(desktop, WIDE_SIZES)],
    img: { src: `art/${desktop.name}-${fallback}.webp`, width: desktop.w, height: desktop.h, alt: "", fetchpriority: "high", decoding: "async" },
  };
}
