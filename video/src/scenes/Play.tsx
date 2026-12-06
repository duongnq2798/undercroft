import type React from "react";
import { Interactive, Sequence, useVideoConfig } from "remotion";
import game from "../data/game.json";
import { D } from "../data";
import { Footage } from "../parts/Footage";
import { Shot } from "../parts/Shot";
import { Mono, Slip } from "../parts/Slip";
import { Tag } from "../parts/Tag";
import { Wipe } from "../parts/Wipe";
import recStep from "../../public/shots/game/rec-step-s/frames.json";
import recPick from "../../public/shots/game/rec-pick/frames.json";
import recWalk from "../../public/shots/game/rec-walk/frames.json";

// Play, filmed on onyx-1 with scripts/game.mjs: every step and find below is a
// real transaction (docs/measurements/filmed-game.json). Camera positions are in
// 1920x1080 page coordinates.

const schema = { ...Interactive.backgroundSchema };
const G = "shots/game/";
/** "1,672,824" from a filmed shot's receipt. */
const block = (name: string) => game.shots.find((s) => s.name === name)?.receipt?.[0].split(" on ")[0] ?? "";
const FULL = { x: 0, y: 0, w: 1920 };

// Climb down -------------------------------------------------------------------------
const DescendInner: React.FC = () => {
  const { fps } = useVideoConfig();
  const s = (t: number) => Math.round(t * fps);
  return (
    <>
      <Sequence durationInFrames={s(4.4)} layout="none">
        <Shot src={G + "g01-home.png"} cams={[{ at: 0, ...FULL }, { at: s(1.2), ...FULL }, { at: s(3), x: 1080, y: 470, w: 820 }]}
          rings={[{ x: 1385, y: 861, r: 122, from: s(3) }]} />
        <Slip at={s(0.4)} out={s(2.6)} title="No sign-up" body="Your Adena wallet address is your explorer." width={760} />
      </Sequence>
      <Sequence from={s(4.4)} layout="none">
        <Shot src={G + "p10-lantern.png"} cams={[{ at: 0, ...FULL }, { at: s(1.2), ...FULL }, { at: s(4), x: 120, y: 120, w: 1500 }]} />
        <Slip at={s(0.5)} title="Lantern mode" body="Below, the survey is dark except where your lantern has been." side="right" width={640} />
        <Tag at={s(0.5)} text={`Juniper's explorer, read from ${D.chain}`} />
        <Wipe dir="s" />
      </Sequence>
      <Wipe dir="e" />
    </>
  );
};
export const Descend = Interactive.create({ Component: DescendInner, layout: "absolute-fill", schema });

// One step, one transaction --------------------------------------------------------------
const StepInner: React.FC = () => {
  const { fps } = useVideoConfig();
  const s = (t: number) => Math.round(t * fps);
  return (
    <>
      <Sequence durationInFrames={s(6)} layout="none">
        {/* t-clock: 365 ms to send, the 3.9 s wait shown in 0.8 s, then 1.5 s after the block, at half speed */}
        <Footage dir={G + "rec-step-s"} rec={recStep} waitMs={800} speed={0.5}
          cams={[{ at: 0, x: 140, y: 120, w: 1700 }, { at: s(1), x: 140, y: 120, w: 1700 }, { at: s(3.2), x: 180, y: 300, w: 1000 }]} />
      </Sequence>
      <Sequence from={s(6)} layout="none">
        <Shot src={G + "p03-grotto.png"} cams={[{ at: 0, x: 180, y: 300, w: 1000 }, { at: s(4.5), x: 260, y: 400, w: 820 }]}
          rings={[{ x: 543, y: 755, r: 95, from: s(0.3) }]} />
        <Slip at={s(0.3)} title="South, into the Mushroom Grotto" body={<>A room written by Mason. Landed in block <Mono>{block("p03-grotto")}</Mono>.</>} side="right" width={760} />
        <Wipe dir="s" />
      </Sequence>
      <Tag at={s(0.2)} text={`Recorded live on ${D.chain}`} />
      <Wipe dir="e" />
    </>
  );
};
export const Step = Interactive.create({ Component: StepInner, layout: "absolute-fill", schema });

// A find -----------------------------------------------------------------------------------
const FindInner: React.FC = () => {
  const { fps } = useVideoConfig();
  const s = (t: number) => Math.round(t * fps);
  return (
    <>
      <Sequence durationInFrames={s(4.6)} layout="none">
        <Footage dir={G + "rec-pick"} rec={recPick} waitMs={900}
          cams={[{ at: 0, x: 900, y: 300, w: 1000 }, { at: s(1.1), x: 900, y: 300, w: 1000 }, { at: s(2.6), x: 520, y: 470, w: 1060 }]} />
      </Sequence>
      <Sequence from={s(4.6)} layout="none">
        <Shot src={G + "p04-find-glowcap.png"} cams={[{ at: 0, x: 520, y: 470, w: 1060 }, { at: s(1.6), x: 640, y: 600, w: 820 }]} />
        <Tag at={0} text={`Glowcap minted in block ${block("p04-find-glowcap")} on ${D.chain}`} />
      </Sequence>
      <Sequence durationInFrames={s(4.6)} layout="none">
        <Tag at={s(0.2)} text={`Recorded live on ${D.chain}`} />
      </Sequence>
      <Wipe dir="e" />
    </>
  );
};
export const Find = Interactive.create({ Component: FindInner, layout: "absolute-fill", schema });

// Rooms by other players ---------------------------------------------------------------------
const AuthorsInner: React.FC = () => {
  const { fps } = useVideoConfig();
  const s = (t: number) => Math.round(t * fps);
  return (
    <>
      <Sequence durationInFrames={s(4.2)} layout="none">
        <Shot src={G + "p05-find-rubbing.png"} cams={[{ at: 0, x: 140, y: 60, w: 1780 }, { at: s(4), x: 300, y: 150, w: 1640 }]} />
        <Slip at={s(0.3)} title="The Cartographer's Nook" body="Written by Tobias Ashcombe. It hands out a Survey Rubbing." side="left" width={700} top />
      </Sequence>
      <Sequence from={s(4.2)} durationInFrames={s(3.6)} layout="none">
        <Shot src={G + "p06-route.png"} cams={[{ at: 0, x: 330, y: 260, w: 1450 }]} rings={[{ x: 1652, y: 476, r: 82, from: s(1) }]} />
        <Slip at={s(0.2)} title="Click the Salt Mine" body="The route is plotted through open doors. One transaction paces it." side="left" width={720} top />
        <Wipe dir="s" />
      </Sequence>
      <Sequence from={s(7.8)} durationInFrames={s(3.4)} layout="none">
        {/* framed on the survey: the walk itself */}
        <Footage dir={G + "rec-walk"} rec={recWalk} waitMs={700} start={150}
          cams={[{ at: 0, x: 160, y: 320, w: 1060 }]} />
        <Tag at={0} text={`Recorded live on ${D.chain}`} />
      </Sequence>
      <Sequence from={s(11.2)} layout="none">
        <Shot src={G + "p07-find-jar.png"} cams={[{ at: 0, x: 140, y: 60, w: 1780 }, { at: s(3.6), x: 300, y: 150, w: 1640 }]} />
        <Slip at={s(0.3)} title="The Salt Mine" body={<>Dug by a fourth address with the room builder. Block <Mono>{block("p07-find-jar")}</Mono>.</>} side="left" width={700} top />
        <Wipe dir="s" />
      </Sequence>
      <Wipe dir="e" />
    </>
  );
};
export const Authors = Interactive.create({ Component: AuthorsInner, layout: "absolute-fill", schema });

// Treasures and the quest ---------------------------------------------------------------------
const TreasuresInner: React.FC = () => {
  const { fps } = useVideoConfig();
  const s = (t: number) => Math.round(t * fps);
  return (
    <>
      <Shot src={G + "p08-cabinet.png"} cams={[{ at: 0, x: 400, y: 0, w: 1500 }, { at: s(1.4), x: 840, y: 10, w: 1120 }, { at: s(5.2), x: 840, y: 10, w: 1120 }, { at: s(7.2), x: 840, y: 450, w: 1120 }]} />
      <Slip at={s(0.4)} out={s(5)} title="The treasure cabinet" body="Every item and how many were ever made. Yours are stamped." side="left" width={560} />
      <Slip at={s(7.4)} title="The way to the Vault" body="The quest ticks itself off from what you carry." side="left" width={560} />
      <Wipe dir="e" />
    </>
  );
};
export const Treasures = Interactive.create({ Component: TreasuresInner, layout: "absolute-fill", schema });
