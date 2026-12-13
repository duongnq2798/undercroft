// Bringing something the reader should watch into view, without moving a page that already shows it.

/** Whether any part of a box is cut off by a viewport `viewportH` tall. */
export function outOfView(r: { top: number; bottom: number }, viewportH: number): boolean {
  return r.top < 0 || r.bottom > viewportH;
}

/** Scrolls `el` to the middle of the screen when it is cut off: smoothly, or at once for reduced motion. */
export function reveal(el: Element): void {
  if (!outOfView(el.getBoundingClientRect(), document.documentElement.clientHeight)) return;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" });
}
