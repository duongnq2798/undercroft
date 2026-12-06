import type React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { C, F } from "../theme";

/**
 * A caption as a field-note slip laid on the sheet: the app's own quote
 * style (lantern rule on the left). It is inked in left to right, like the
 * survey inks a room, and lifted off at `out`.
 */
export const Slip: React.FC<{
  at: number;
  out?: number;
  title: string;
  body?: React.ReactNode;
  side?: "left" | "right";
  top?: boolean;
  width?: number;
}> = ({ at, out, title, body, side = "left", top = false, width = 980 }) => {
  const frame = useCurrentFrame();
  const ink = interpolate(frame, [at, at + 16], [100, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.16, 1, 0.3, 1) });
  const lift = out === undefined ? 1 : interpolate(frame, [out, out + 10], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  if (frame < at) return null;
  return (
    <div
      style={{
        position: "absolute",
        [side]: 80,
        [top ? "top" : "bottom"]: 100,
        width,
        backgroundColor: C.sheet,
        border: `1.5px solid ${C.lineStrong}`,
        borderLeft: `8px solid ${C.lantern}`,
        padding: "34px 44px 38px",
        boxShadow: "0 18px 40px rgb(23 33 29 / 0.18)",
        clipPath: `inset(0 ${ink}% 0 0)`,
        opacity: lift,
      }}
    >
      <div style={{ fontFamily: F.proclaim, fontSize: 64, lineHeight: 1.08, color: C.ink, letterSpacing: "-0.01em" }}>{title}</div>
      {body && <div style={{ fontFamily: F.ui, fontSize: 44, lineHeight: 1.32, color: C.ink, marginTop: 18 }}>{body}</div>}
    </div>
  );
};

/** Inline machine voice: hashes, gas, block heights. */
export const Mono: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span style={{ fontFamily: F.notes, fontWeight: 700, color: C.lantern }}>{children}</span>
);
