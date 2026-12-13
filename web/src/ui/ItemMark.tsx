// An item's mark: the house's four treasures drawn in survey ink (art.ts itemIcon, matched by id),
// any other item the glyph its author set on chain.
import { itemIcon, type Icon } from "../art.ts";

const DRAWN: Record<Icon, preact.JSX.Element> = {
  lantern: (
    <>
      <path d="M9 4.5h6M12 2v2.5M8 7.5h8l-1 11H9z" />
      <path d="M7 18.5h10M10 10.5c1.2 1.6 1.2 3.4 2 5 .8-1.6.8-3.4 2-5" />
    </>
  ),
  key: (
    <>
      <circle cx="7.5" cy="12" r="3.75" />
      <path d="M11.25 12H21M17.5 12v3.5M20 12v2.5" />
    </>
  ),
  token: (
    <>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="4.5" />
      <path d="M12 3.5v2M12 18.5v2" />
    </>
  ),
  glowcap: (
    <>
      <path d="M4 12.5c0-4.5 3.6-7.5 8-7.5s8 3 8 7.5z" />
      <path d="M10 12.5v6.5h4v-6.5M8.5 9.5h.01M12 8h.01M15.5 9.5h.01" />
    </>
  ),
};

export function ItemMark({ id, glyph }: { id: string; glyph: string }) {
  const icon = itemIcon(id);
  if (!icon) return <>{glyph}</>;
  return (
    <svg class="item-mark" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      {DRAWN[icon]}
    </svg>
  );
}
