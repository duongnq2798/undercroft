// A section's painting (dig, treasures, ledger, the closing trapdoor). Decorative, so alt="";
// lazy, because every slot sits below the fold; width and height reserve the box so nothing shifts.
// Renders nothing until the painting is in the manifest.
import { artSrcset, sectionArt, type Slot } from "../art.ts";

export function SectionArt({ slot, sizes = "(min-width: 1024px) 60rem, 100vw" }: { slot: Slot; sizes?: string }) {
  const a = sectionArt(slot);
  if (!a) return null;
  const src = a.widths.includes(960) ? 960 : a.widths[a.widths.length - 1];
  return (
    <picture class={`section-art section-art-${slot}`}>
      <source type="image/avif" srcset={artSrcset(a, "avif")} sizes={sizes} />
      <source type="image/webp" srcset={artSrcset(a, "webp")} sizes={sizes} />
      <img src={`art/${a.name}-${src}.webp`} width={a.w} height={a.h} alt="" loading="lazy" decoding="async" />
    </picture>
  );
}
