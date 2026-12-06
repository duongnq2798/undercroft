import type React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { C } from "../theme";

/**
 * The app's one orchestrated motion, used between scenes: a cover of blank
 * paper slides off in the direction of travel, revealing the new sheet.
 */
export const Wipe: React.FC<{ dir?: "e" | "w" | "n" | "s"; frames?: number }> = ({ dir = "e", frames = 18 }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [0, frames], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.16, 1, 0.3, 1) });
  if (p <= 0) return null;
  const origin = { e: "right center", w: "left center", n: "center top", s: "center bottom" }[dir];
  const horizontal = dir === "e" || dir === "w";
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        backgroundColor: C.sheet,
        transformOrigin: origin,
        scale: horizontal ? `${p} 1` : `1 ${p}`,
        borderLeft: dir === "e" ? `3px solid ${C.ink}` : undefined,
        borderRight: dir === "w" ? `3px solid ${C.ink}` : undefined,
      }}
    />
  );
};
