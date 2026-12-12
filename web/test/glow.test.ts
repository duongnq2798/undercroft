import { test } from "node:test";
import assert from "node:assert/strict";
import { attachGlow } from "../src/ui/glow.ts";

// a stand-in for the element: records listeners and the custom properties set on it
function fakeEl() {
  const listeners = new Map<string, (e: any) => void>();
  const props = new Map<string, string>();
  return {
    listeners, props,
    style: { setProperty: (k: string, v: string) => props.set(k, v) },
    addEventListener: (t: string, f: (e: any) => void) => listeners.set(t, f),
    removeEventListener: (t: string) => listeners.delete(t),
    getBoundingClientRect: () => ({ left: 100, top: 50, width: 400, height: 200 }),
  };
}

test("under reduced motion the glow does not follow the pointer", () => {
  const el = fakeEl();
  attachGlow(el as unknown as HTMLElement, { matches: true } as MediaQueryList);
  assert.equal(el.listeners.size, 0);
  assert.equal(el.props.size, 0);
});

test("otherwise the glow sits where the pointer is, in px from the element's corner (moved by transform)", () => {
  const el = fakeEl();
  const detach = attachGlow(el as unknown as HTMLElement, { matches: false } as MediaQueryList);
  el.listeners.get("pointermove")!({ clientX: 200, clientY: 100 });
  assert.equal(el.props.get("--glow-x"), "100px");
  assert.equal(el.props.get("--glow-y"), "50px");
  detach();
  assert.equal(el.listeners.size, 0);
});
