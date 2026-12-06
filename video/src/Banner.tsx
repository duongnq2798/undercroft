import type React from "react";
import { AbsoluteFill, Img, staticFile, continueRender, delayRender } from "remotion";
import { useEffect, useState } from "react";
import { C, F } from "./theme";
import { fontsReady } from "./fonts";

// The README's opening picture: two real screenshots of the live app on onyx-1
// (lantern mode and a find), on the rock colour of lantern mode.
const ROCK = "#262b25";

/** A window onto a 1600x900 screenshot (stored at 3840x2160): x, y, w, h in 1600-wide page pixels. */
export const Crop: React.FC<{ src: string; x: number; y: number; w: number; h: number; width: number; style?: React.CSSProperties }> = ({ src, x, y, w, h, width, style }) => {
  const s = width / w;
  return (
    <div style={{ position: "relative", width, height: h * s, overflow: "hidden", ...style }}>
      <Img src={staticFile(src)} style={{ position: "absolute", left: -x * s, top: -y * s, width: 1600 * s, height: 900 * s }} />
    </div>
  );
};

export const Banner: React.FC = () => {
  const [handle] = useState(() => delayRender("fonts"));
  useEffect(() => { fontsReady.then(() => continueRender(handle)); }, [handle]);
  return (
    <AbsoluteFill style={{ backgroundColor: ROCK, fontFamily: F.ui, color: C.sheet }}>
      <div style={{ position: "absolute", left: 72, top: 84, width: 540 }}>
        <div style={{ fontFamily: F.proclaim, fontSize: 100, lineHeight: 1, letterSpacing: "-0.02em" }}>Undercroft</div>
        <p style={{ fontSize: 30, lineHeight: 1.42, margin: "30px 0 0", color: "#e8ebe4" }}>
          A dungeon under the Gnome Tavern. Every room is a smart contract a player deployed on gno.land, and every step you take is a transaction.
        </p>
        <p style={{ fontFamily: F.notes, fontSize: 22, lineHeight: 1.5, margin: "34px 0 0", color: C.glow }}>
          Live on onyx-1: 10 rooms by 4 authors.
          <br />
          Screenshots from a real session, block 1,672,827.
        </p>
      </div>
      <Crop src="shots/game/p03-grotto.png" x={250} y={190} w={640} h={560} width={600}
        style={{ position: "absolute", right: 300, top: 60, borderRadius: 10, border: "1px solid #4a5147", boxShadow: "0 30px 70px -30px #000" }} />
      <Crop src="shots/game/p04-find-glowcap.png" x={593} y={542} w={415} h={342} width={400}
        style={{ position: "absolute", right: 56, bottom: 48, borderRadius: 10, boxShadow: "0 30px 70px -20px #000" }} />
    </AbsoluteFill>
  );
};
