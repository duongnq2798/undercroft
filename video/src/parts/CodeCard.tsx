import type React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { C, F } from "../theme";

/**
 * Real source, read from the repo by the snapshot script. Lines are typed
 * in one after another; `mark` lines (1-based within the excerpt) get the
 * lantern rule once they are in.
 */
export const CodeCard: React.FC<{
  at: number;
  file: string;
  line: number;
  code: string;
  mark?: number[];
  more?: boolean;
  style?: React.CSSProperties;
  size?: number;
}> = ({ at, file, line, code, mark = [], more = false, style, size = 30 }) => {
  const frame = useCurrentFrame();
  const lines = code.split("\n");
  const shown = interpolate(frame, [at, at + lines.length * 3], [0, lines.length], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const lift = interpolate(frame, [at, at + 14], [24, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.16, 1, 0.3, 1) });
  if (frame < at) return null;
  return (
    <div style={{ position: "absolute", backgroundColor: C.sheet, border: `1.5px solid ${C.lineStrong}`, boxShadow: "0 18px 40px rgb(23 33 29 / 0.18)", translate: `0 ${lift}px`, ...style }}>
      <div style={{ fontFamily: F.ui, fontSize: 28, color: C.pencil, padding: "18px 28px", borderBottom: `1px solid ${C.line}` }}>
        {file}, line {line}
      </div>
      <pre style={{ margin: 0, padding: "22px 28px 26px", fontFamily: F.notes, fontSize: size, lineHeight: 1.45, color: C.ink, whiteSpace: "pre-wrap" }}>
        {lines.map((l, i) => (
          <div key={i} style={{ opacity: i < shown ? 1 : 0, borderLeft: `6px solid ${mark.includes(i + 1) && i < shown ? C.lantern : "transparent"}`, paddingLeft: 14, marginLeft: -20, backgroundColor: mark.includes(i + 1) && i < shown ? "#FBF6EC" : "transparent" }}>
            {l || " "}
          </div>
        ))}
        {more && <div style={{ color: C.pencil, opacity: shown >= lines.length ? 1 : 0 }}>  …</div>}
      </pre>
    </div>
  );
};
