// The find: when a transaction puts something new in your pack, the chest
// opens and the item rises out of it, with what the chain says about it: the
// room whose code minted it and how many have ever been made.
import { useEffect, useRef } from "preact/hooks";
import { ItemMark } from "./ItemMark.tsx";

export interface Find {
  id: string;
  name: string;
  glyph: string;
  n: number; // how many this transaction added
  about: string;
  room: string; // the room whose code minted it
  made: number | null; // copies ever made, read after the block; null if the room could not be read
}

export function Loot({ finds, onClose }: { finds: Find[]; onClose(): void }) {
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    btn.current?.focus({ preventScroll: true });
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [finds]);
  const first = finds[0];
  return (
    <section class="loot" role="dialog" aria-modal="false" aria-labelledby="loot-title">
      <div class="rays" aria-hidden="true" />
      <svg class="chest" viewBox="0 0 120 90" aria-hidden="true">
        <g stroke="var(--ink)" stroke-width="2.2" stroke-linejoin="round">
          <rect x="14" y="44" width="92" height="40" rx="4" fill="#8a5a2b" />
          <path d="M14 58 H106" stroke-width="1.6" />
          <rect x="52" y="52" width="16" height="14" rx="2" fill="var(--lantern-glow)" />
          <g class="lid">
            <path d="M14 44 C14 22 106 22 106 44 Z" fill="#9b6833" />
            <path d="M14 44 H106" />
          </g>
        </g>
      </svg>
      <p class="glyph" aria-hidden="true"><ItemMark id={first.id} glyph={first.glyph} /></p>
      <h2 id="loot-title">You found {finds.length === 1 ? (first.n > 1 ? `${first.n} × ${first.name}` : first.name) : `${finds.length} things`}</h2>
      {finds.map((f) => (
        <p key={f.id} class="loot-line">
          {finds.length > 1 && <><strong>{f.glyph} {f.name}.</strong> </>}
          Minted by the code of <strong>{f.room}</strong>
          {f.made !== null && <>: {f.made === 1 ? "the first ever made" : `${f.made.toLocaleString("en")} ever made, yours included`}</>}.
          {f.about && <span class="about"> {f.about}</span>}
        </p>
      ))}
      <button ref={btn} class="btn primary" onClick={onClose}>Put it in the pack</button>
    </section>
  );
}
