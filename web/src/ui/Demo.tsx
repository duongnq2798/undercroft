// The demo video, played over the page. A native <dialog> keeps focus inside it and closes on Esc;
// the player is only created while it is open, so closing it stops the video and nothing from
// YouTube loads for a visitor who never presses Watch.
import { useEffect, useRef } from "preact/hooks";
import { DEMO, embedURL } from "../demo.ts";

export function PlayMark() {
  return (
    <svg class="play-mark" viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r="9" fill="none" stroke="currentColor" stroke-width="1.5" />
      <path d="M8 6.2 L14 10 L8 13.8 Z" fill="currentColor" />
    </svg>
  );
}

export function DemoDialog({ open, onClose }: { open: boolean; onClose(): void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} class="demo" aria-labelledby="demo-title" onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      <div class="demo-frame">
        <header class="demo-head">
          <div>
            <h2 id="demo-title">The Undercroft, on film</h2>
            <p>{DEMO.length} · filmed on gno.land mainnet: a new explorer's first descent, nine real transactions.</p>
          </div>
          <button type="button" class="btn demo-close" onClick={onClose} autofocus>Close</button>
        </header>
        <div class="demo-screen">
          {open && (
            <iframe src={embedURL(DEMO.id)} title="Undercroft demo video" loading="eager"
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen
              referrerpolicy="strict-origin-when-cross-origin" />
          )}
        </div>
        <p class="demo-note">
          Plays from YouTube in its privacy-enhanced mode, only once you press Watch.{" "}
          <a href={DEMO.watch} target="_blank" rel="noopener">Open it on YouTube</a>
        </p>
      </div>
    </dialog>
  );
}
