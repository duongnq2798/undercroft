import type React from "react";
import { Img, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, F } from "../theme";

/**
 * Plays frames recorded from the live app (video/scripts/capture.mjs).
 * The wait for the next block is compressed to `waitMs` and labelled with
 * its real length; the room-inking animation after it plays at `slow` speed.
 */
export const Screencast: React.FC<{ dir: string; times: number[]; waitMs?: number; slow?: number; holdMs?: number }> = ({ dir, times, waitMs = 1400, slow = 0.4, holdMs = 300 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = (frame / fps) * 1000;
  // frames[0..1] are the click; frames[2..] arrive once the block lands
  const land = times[2];
  let real: number;
  let waiting = false;
  if (t < holdMs) real = Math.min(t, times[1]);
  else if (t < holdMs + waitMs) {
    waiting = true;
    real = times[1] + ((t - holdMs) / waitMs) * (land - times[1]);
  } else real = land + (t - holdMs - waitMs) * slow;
  let i = 0;
  while (i + 1 < times.length && times[i + 1] <= real) i++;
  const label = waiting ? `waiting for the next block, ${(land / 1000).toFixed(1)} s, shown faster` : real > land ? `the survey inks the new room, shown at ${Math.round(slow * 100)}% speed` : "";
  return (
    <div style={{ position: "absolute", inset: 0, backgroundColor: C.linen }}>
      <Img src={staticFile(`${dir}/${String(i).padStart(4, "0")}.jpg`)} style={{ width: 1920, height: 1080 }} />
      {label && (
        <div style={{ position: "absolute", left: "50%", top: 38, translate: "-50% 0", whiteSpace: "nowrap", fontFamily: F.notes, fontSize: 30, color: C.sheet, backgroundColor: C.ink, padding: "10px 18px" }}>
          {label}
        </div>
      )}
    </div>
  );
};
