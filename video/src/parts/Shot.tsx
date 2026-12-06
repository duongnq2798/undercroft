import type React from "react";
import { CanvasImage, Easing, interpolate, staticFile, useCurrentFrame } from "remotion";
import { C, W } from "../theme";

/** A camera position over a 1920x1080 screenshot: the top-left corner and
 * the width of the visible window (height follows 16:9). */
export type Cam = { at: number; x: number; y: number; w: number };
/** A lantern ring drawn around something worth looking at, in screenshot pixels. */
export type Ring = { x: number; y: number; r: number; from: number; to?: number };

const ease = Easing.bezier(0.65, 0, 0.35, 1);

export function camAt(frame: number, cams: Cam[]) {
  if (cams.length === 1) return cams[0];
  const at = cams.map((c) => c.at);
  const opt = { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease } as const;
  return {
    at: frame,
    x: interpolate(frame, at, cams.map((c) => c.x), opt),
    y: interpolate(frame, at, cams.map((c) => c.y), opt),
    w: interpolate(frame, at, cams.map((c) => c.w), opt),
  };
}

export const Shot: React.FC<{ src: string; cams: Cam[]; rings?: Ring[]; children?: React.ReactNode }> = ({ src, cams, rings = [], children }) => {
  const frame = useCurrentFrame();
  const cam = camAt(frame, cams);
  const s = W / cam.w;
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", backgroundColor: C.linen }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transformOrigin: "0 0", translate: `${-cam.x * s}px ${-cam.y * s}px`, scale: String(s) }}>
        {/* a 2x canvas keeps zoomed-in text sharp (shots are captured at 3840x2160) */}
        <CanvasImage src={staticFile(src)} width={3840} height={2160} fit="fill" style={{ width: 1920, height: 1080 }} />
        {children}
      </div>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {rings.map((g, i) => (
          <LanternRing key={i} ring={g} frame={frame} cx={(g.x - cam.x) * s} cy={(g.y - cam.y) * s} r={g.r * s} />
        ))}
      </svg>
    </div>
  );
};

const LanternRing: React.FC<{ ring: Ring; frame: number; cx: number; cy: number; r: number }> = ({ ring, frame, cx, cy, r }) => {
  const on = interpolate(frame, [ring.from, ring.from + 12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.16, 1, 0.3, 1) });
  const off = ring.to === undefined ? 1 : interpolate(frame, [ring.to, ring.to + 8], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const circ = 2 * Math.PI * r;
  return (
    <circle cx={cx} cy={cy} r={r} fill="none" stroke={C.lantern} strokeWidth={5} strokeLinecap="round"
      strokeDasharray={circ} strokeDashoffset={circ * (1 - on)} opacity={off} transform={`rotate(-90 ${cx} ${cy})`} />
  );
};
