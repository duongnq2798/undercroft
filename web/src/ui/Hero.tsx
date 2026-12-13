// The first screen: a painted cross-section of the Undercroft behind the one line that says what it is.
import { useEffect, useRef } from "preact/hooks";
import { sectionArt } from "../art.ts";
import { attachGlow } from "./glow.ts";
import { SectionArt } from "./SectionArt.tsx";
import { heroPicture, liveLine } from "../hero.ts";
import { DEMO } from "../demo.ts";
import { PlayMark } from "./Demo.tsx";

export function Hero({ rooms, height, chain, mode, busy, onClimb, onLook, onWatch }: {
  rooms: { owner: string }[] | null; height: number | null; chain: string;
  mode: "intro" | "ghost"; busy: boolean; onClimb(): void; onLook(): void; onWatch(): void;
}) {
  const pic = heroPicture(sectionArt("hero-desktop"), sectionArt("hero-phone"));
  const ref = useRef<HTMLElement>(null);
  useEffect(() => (ref.current ? attachGlow(ref.current) : undefined), []);
  return (
    <section ref={ref} class={"hero glow-host" + (pic ? "" : " bare")} aria-labelledby="hero-title">
      <div class="hero-stage">
        {pic && (
          <picture class="hero-art">
            {pic.sources.map((s) => <source key={s.type + (s.media ?? "")} media={s.media} type={s.type} srcset={s.srcset} sizes={s.sizes} />)}
            <img {...pic.img} />
          </picture>
        )}
        <div class="hero-head">
          <h2 id="hero-title">What's under the tavern?</h2>
        </div>
      </div>
      <div class="hero-body">
        <p class="hero-lead">A dungeon dug by strangers. Every room is someone's code.</p>
        <div class="actions">
          <button type="button" class="btn primary" onClick={onClimb} disabled={busy}>Climb down with Adena</button>
          {mode === "intro" && <button type="button" class="btn" onClick={onLook}>Look around first</button>}
          <button type="button" class="btn watch" onClick={onWatch} aria-haspopup="dialog">
            <PlayMark />Watch the demo<span class="watch-len">{DEMO.length}</span>
          </button>
        </div>
        <p class="hero-live">{liveLine(rooms, height, chain)}</p>
      </div>
    </section>
  );
}

// The closing band above the footer: the trapdoor glowing from below, and the same first step as the hero.
// Shown only where the hero is (visitors who have not climbed down) and only once its painting exists.
export function Closing({ busy, onClimb }: { busy: boolean; onClimb(): void }) {
  if (!sectionArt("cta-trapdoor")) return null;
  return (
    <section class="closing" aria-labelledby="closing-title">
      <SectionArt slot="cta-trapdoor" sizes="100vw" />
      <div class="closing-body">
        <h2 id="closing-title">The trapdoor is open.</h2>
        <button type="button" class="btn primary" onClick={onClimb} disabled={busy}>Climb down with Adena</button>
      </div>
    </section>
  );
}
