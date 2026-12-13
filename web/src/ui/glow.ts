// The signature interaction: the lantern glow follows the pointer over the dark survey and the hero.
// It only writes --glow-x/--glow-y (px from the element's corner); CSS moves a glow layer with
// transform: translate(...), so nothing reflows or repaints the page. Off under reduced motion.

export function attachGlow(
  el: HTMLElement,
  mq: MediaQueryList = matchMedia("(prefers-reduced-motion: reduce)"),
): () => void {
  if (mq.matches) return () => {};
  let frame = 0;
  let last: { x: number; y: number } | null = null;
  const apply = () => {
    frame = 0;
    if (!last) return;
    el.style.setProperty("--glow-x", `${Math.round(last.x)}px`);
    el.style.setProperty("--glow-y", `${Math.round(last.y)}px`);
  };
  const move = (e: PointerEvent) => {
    const r = el.getBoundingClientRect();
    last = { x: e.clientX - r.left, y: e.clientY - r.top };
    // in a browser, wait for the next frame; where there is none (tests), write at once
    if (typeof requestAnimationFrame === "function") frame ||= requestAnimationFrame(apply);
    else apply();
  };
  el.addEventListener("pointermove", move as EventListener);
  return () => {
    el.removeEventListener("pointermove", move as EventListener);
    if (frame) cancelAnimationFrame(frame);
  };
}
