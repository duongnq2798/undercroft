import type React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, F } from "../theme";

/** Where footage comes from, pinned to the top-right corner like a field-sheet label. */
export const Tag: React.FC<{ at?: number; text: string }> = ({ at = 0, text }) => {
  const frame = useCurrentFrame();
  const show = interpolate(frame, [at, at + 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", zIndex: 5, right: 48, top: 40, opacity: show, fontFamily: F.notes, fontSize: 24, color: C.sheet, backgroundColor: "rgb(23 33 29 / 0.82)", padding: "8px 16px", whiteSpace: "nowrap" }}>
      {text}
    </div>
  );
};
