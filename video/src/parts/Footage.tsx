import type React from "react";
import { Img, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { camAt, type Cam } from "./Shot";
import { C, F } from "../theme";

/** A screencast recorded by scripts/game.mjs: frame times (ms) and when the transaction was sent and landed. */
export type Rec = { frames: number[]; marks: { sent?: number; landed?: number | null } };

/**
 * Plays a recording of the live app at real speed, except the wait for the
 * next block, which is shortened to `waitMs` and labelled with its real length.
 * `start` skips into the recording; `cams` frame it (1920x1080 coordinates).
 */
export const Footage: React.FC<{ dir: string; rec: Rec; waitMs?: number; start?: number; speed?: number; cams?: Cam[] }> = ({ dir, rec, waitMs = 1200, start = 0, speed = 1, cams }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { frames, marks } = rec;
  const sent = marks.sent ?? 0, landed = marks.landed ?? sent;
  const wait = Math.max(0, landed - sent);
  const t = start + (frame / fps) * 1000 * speed; // playback clock, before compression
  let real: number, waiting = false;
  if (t < sent || wait === 0) real = t;
  else if (t < sent + waitMs) { waiting = true; real = sent + ((t - sent) / waitMs) * wait; }
  else real = t - waitMs + wait;
  let lo = 0, hi = frames.length - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (frames[mid] <= real) lo = mid; else hi = mid - 1; }
  const cam = cams ? camAt(frame, cams) : { x: 0, y: 0, w: 1920 };
  const s = 1920 / cam.w;
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", backgroundColor: C.linen }}>
      <Img src={staticFile(`${dir}/${String(lo).padStart(4, "0")}.jpg`)}
        style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transformOrigin: "0 0", translate: `${-cam.x * s}px ${-cam.y * s}px`, scale: String(s) }} />
      {waiting && (
        <div style={{ position: "absolute", left: "50%", top: 38, translate: "-50% 0", whiteSpace: "nowrap", fontFamily: F.notes, fontSize: 30, color: C.sheet, backgroundColor: C.ink, padding: "10px 18px" }}>
          waiting for the next block: {(wait / 1000).toFixed(1)} s, shown faster
        </div>
      )}
    </div>
  );
};
