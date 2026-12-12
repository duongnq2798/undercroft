// A room's painting, when the room is one the paintings were made for (matched by package path in art.ts);
// otherwise the fallback (the drawn vignette), so a stranger's room never shows a broken image.
import type { ComponentChildren } from "preact";
import { artSrcset, roomArt } from "../art.ts";

export function RoomArt({ path, fallback = null, class: cls = "room-art" }: { path: string; fallback?: ComponentChildren; class?: string }) {
  const a = roomArt(path);
  if (!a) return <>{fallback}</>;
  const src = a.widths.includes(800) ? 800 : a.widths[a.widths.length - 1];
  return (
    <picture class={cls}>
      <source type="image/avif" srcset={artSrcset(a, "avif")} sizes="(min-width: 1024px) 28rem, 100vw" />
      <source type="image/webp" srcset={artSrcset(a, "webp")} sizes="(min-width: 1024px) 28rem, 100vw" />
      <img src={`art/${a.name}-${src}.webp`} width={a.w} height={a.h} alt="" loading="lazy" decoding="async" />
    </picture>
  );
}
