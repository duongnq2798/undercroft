// A room's painting, when the room is one the paintings were made for (matched by package path in art.ts);
// otherwise the fallback (the drawn vignette), so a stranger's room never shows a broken image.
import type { ComponentChildren } from "preact";
import { artSrcset, roomArt } from "../art.ts";

/** A stranger's room, drawn in the survey's ink: its walls, its doors and where it lies, at the paintings' 4:3. */
export function RoomSketch({ name, x, y }: { name: string; x: number; y: number }) {
  return (
    <svg class="room-art room-sketch" viewBox="0 0 400 300" role="img" aria-label={`A sketch of ${name} on the survey`}>
      <rect x="110" y="40" width="180" height="180" fill="var(--sheet)" stroke="var(--ink)" stroke-width="3" />
      <rect x="118" y="48" width="164" height="164" fill="none" stroke="var(--ink)" stroke-width="1" stroke-dasharray="4 5" />
      <path d="M185 40v-24M215 40v-24M185 220v24M215 220v24M110 115h-24M110 145h-24M290 115h24M290 145h24" stroke="var(--ink)" stroke-width="2" />
      <text x="200" y="138" text-anchor="middle" class="room-sketch-name">{name.length > 18 ? name.slice(0, 17) + "…" : name}</text>
      <text x="200" y="272" text-anchor="middle" class="room-sketch-at">({x}, {y})</text>
    </svg>
  );
}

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
