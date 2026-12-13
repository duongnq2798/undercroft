import type React from "react";
import { Easing, Interactive, interpolate, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import { authors, D } from "../data";
import game from "../data/game.json";

/** The block a filmed shot's receipt names, as "Recorded live on gnoland-1, block 2,251,393". */
const filmed = (name: string) => `Recorded live on ${D.chain}, block ${game.shots.find((s) => s.name === name)?.receipt?.[0].split(" on ")[0] ?? ""}`;
import { CodeCard } from "../parts/CodeCard";
import { Shot } from "../parts/Shot";
import { Mono, Slip } from "../parts/Slip";
import { SurveyDraw } from "../parts/SurveyDraw";
import { Tag } from "../parts/Tag";
import { Wipe } from "../parts/Wipe";
import { C, F } from "../theme";

const schema = { ...Interactive.backgroundSchema };
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const out = Easing.bezier(0.16, 1, 0.3, 1);

// 1. The question ------------------------------------------------------------
const HookInner: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <>
      <div style={{ position: "absolute", left: 160, top: 250, width: 1500 }}>
        <div style={{ fontFamily: F.proclaim, fontSize: 168, lineHeight: 1.0, color: C.ink, letterSpacing: "-0.02em", clipPath: `inset(0 ${interpolate(frame, [0.2 * fps, 1.4 * fps], [100, 0], { ...clamp, easing: out })}% 0 0)` }}>
          What's under the tavern?
        </div>
        <div style={{ fontFamily: F.ui, fontSize: 50, lineHeight: 1.35, color: C.ink, marginTop: 56, maxWidth: 1240, opacity: interpolate(frame, [1.6 * fps, 2.4 * fps], [0, 1], clamp) }}>
          A dungeon on gno.land where every room is a smart contract that someone deployed, and every step you take is a transaction.
        </div>
      </div>
      <div style={{ position: "absolute", left: 160, bottom: 110, fontFamily: F.notes, fontSize: 32, color: C.pencil, opacity: interpolate(frame, [2.6 * fps, 3.2 * fps], [0, 1], clamp) }}>
        Undercroft, built for the Gnome Tavern. Live on {D.chain}.
      </div>
    </>
  );
};
export const Hook = Interactive.create({ Component: HookInner, layout: "absolute-fill", schema });

// 2. The survey, drawn from the chain ------------------------------------------
const SurveyInner: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const rooms = [...D.map].sort((a, b) => a.height - b.height || a.id - b.id);
  const every = Math.round(0.9 * fps);
  const start = Math.round(0.8 * fps);
  return (
    <>
      <SurveyDraw at={start} every={every} size={940} style={{ position: "absolute", left: 90, top: 130, border: `1.5px solid ${C.lineStrong}`, backgroundColor: C.sheet }} />
      <div style={{ position: "absolute", left: 1080, top: 130, width: 760 }}>
        <div style={{ fontFamily: F.proclaim, fontSize: 66, lineHeight: 1.05, color: C.ink, whiteSpace: "nowrap" }}>
          {D.map.length} rooms by {authors} authors
        </div>
        <div style={{ fontFamily: F.ui, fontSize: 36, color: C.pencil, marginTop: 14 }}>read from {D.chain} at block {D.world.height.toLocaleString("en")}</div>
        <div style={{ marginTop: 34 }}>
          {rooms.map((r, i) => (
            <div key={r.id} style={{ display: "flex", justifyContent: "space-between", gap: 24, fontSize: 31, lineHeight: 1.62, borderBottom: `1px solid ${C.line}`, opacity: interpolate(frame, [start + i * every + every * 0.6, start + i * every + every], [0, 1], clamp) }}>
              <span style={{ fontFamily: F.notes, fontWeight: 700, color: C.ink }}>{r.name}</span>
              <span style={{ fontFamily: F.ui, color: C.pencil }}>{r.kind === "house" ? "the Undercroft" : r.ownerHandle}</span>
            </div>
          ))}
        </div>
      </div>
      <div style={{ position: "absolute", left: 1080, top: 820, width: 760, fontFamily: F.ui, fontSize: 40, lineHeight: 1.3, color: C.ink, opacity: interpolate(frame, [start + rooms.length * every, start + rooms.length * every + 15], [0, 1], clamp) }}>
        Each room is its own realm, deployed by whoever dug it. Read its code before you walk in.
      </div>
      <Wipe dir="e" />
    </>
  );
};
export const Survey = Interactive.create({ Component: SurveyInner, layout: "absolute-fill", schema });

// 5. The Foundry's key ------------------------------------------------------------
const KeyInner: React.FC = () => {
  const { fps } = useVideoConfig();
  return (
    <>
      <Sequence durationInFrames={Math.round(3.6 * fps)} layout="none">
        {/* the Foundry's sign: THREE BREATHS, THREE BLOCKS */}
        <Shot src="shots/game/p05-foundry.png" cams={[{ at: 0, x: 1140, y: 300, w: 780 }, { at: Math.round(3.6 * fps), x: 1180, y: 420, w: 700 }]} />
      </Sequence>
      <Sequence from={Math.round(3.6 * fps)} layout="none">
        <Shot src="shots/game/p12-key.png" cams={[{ at: 0, x: 520, y: 470, w: 1060 }, { at: Math.round(2 * fps), x: 640, y: 600, w: 820 }]} />
        <Tag text={filmed("p12-key")} />
      </Sequence>
      <Slip at={Math.round(0.4 * fps)} out={Math.round(3.4 * fps)} title="The room's own code gives the key" body="Three pulls on three different blocks. The Foundry counts them and casts a Brass Key, an item only it may mint." side="left" width={860} top />
      <Wipe dir="e" />
    </>
  );
};
export const Key = Interactive.create({ Component: KeyInner, layout: "absolute-fill", schema });

// 6. Rooms read each other --------------------------------------------------------
const DoorInner: React.FC = () => {
  const { fps } = useVideoConfig();
  return (
    <>
      <Tag text={filmed("p13-door")} />
      <Shot src="shots/game/p13-door.png" cams={[{ at: 0, x: 200, y: 120, w: 1500 }]} rings={[{ x: 811, y: 620, r: 90, from: Math.round(0.6 * fps) }]} />
      <CodeCard at={Math.round(1.2 * fps)} file={D.code.door.file} line={D.code.door.line} code={D.code.door.code} mark={[2]} size={26}
        style={{ right: 80, top: 100, width: 900 }} />
      <Slip at={Math.round(4.5 * fps)} title="Rooms read each other" body="The Clockwork Door imports the Foundry and asks for its key. Two realms, composed like parts." width={900} />
      <Wipe dir="e" />
    </>
  );
};
export const Door = Interactive.create({ Component: DoorInner, layout: "absolute-fill", schema });

// 7. ...and can refuse -------------------------------------------------------------
const RefusedInner: React.FC = () => {
  const { fps } = useVideoConfig();
  return (
    <>
      <Tag text={filmed("p14-refused")} />
      <Shot src="shots/game/p14-refused.png" cams={[{ at: 0, x: 140, y: 60, w: 1600 }, { at: 2.5 * fps, x: 1100, y: 330, w: 860 }]} rings={[{ x: 946, y: 620, r: 90, from: Math.round(0.4 * fps), to: Math.round(2.2 * fps) }]} />
      <Slip at={Math.round(0.6 * fps)} title="Doors can say no" body="The Vault of Three wants your lantern, the key, and a token from the Riddle Well. Its own code decides." side="left" width={860} top />
      <Wipe dir="e" />
    </>
  );
};
export const Refused = Interactive.create({ Component: RefusedInner, layout: "absolute-fill", schema });

