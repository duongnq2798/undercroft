import type React from "react";
import { Easing, Interactive, interpolate, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import { authors, blockOf, D } from "../data";
import { CodeCard } from "../parts/CodeCard";
import { Screencast } from "../parts/Screencast";
import { Shot } from "../parts/Shot";
import { Mono, Slip } from "../parts/Slip";
import { SurveyDraw } from "../parts/SurveyDraw";
import { Wipe } from "../parts/Wipe";
import stepTimes from "../../public/shots/rec-step-east/frames.json";
import walkTimes from "../../public/shots/rec-walk/frames.json";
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

// 3. Climb down -----------------------------------------------------------------
const ClimbInner: React.FC = () => {
  const { fps } = useVideoConfig();
  return (
    <>
      <Sequence durationInFrames={6 * fps} layout="none">
        <Shot src="shots/01-intro.png" cams={[{ at: 0, x: 0, y: 0, w: 1920 }, { at: 3 * fps, x: 0, y: 0, w: 1920 }, { at: 4.5 * fps, x: 1190, y: 120, w: 1320 }]} rings={[{ x: 1384, y: 628, r: 140, from: Math.round(4.4 * fps) }]} />
        <Slip at={Math.round(0.6 * fps)} out={Math.round(3 * fps)} title="Climb down with Adena" body="No sign-up form. Your wallet address is your explorer, and one transaction lands you in the Trapdoor." />
      </Sequence>
      <Sequence from={6 * fps} durationInFrames={9 * fps} layout="none">
        <Shot src="shots/03-trapdoor.png" cams={[{ at: 0, x: 1190, y: 40, w: 1320 }, { at: 4 * fps, x: 1190, y: 40, w: 1320 }, { at: 6 * fps, x: 1190, y: 337, w: 1320 }]} rings={[{ x: 1490, y: 645, r: 120, from: Math.round(1.2 * fps), to: Math.round(3.8 * fps) }]} />
        <Slip at={Math.round(0.4 * fps)} side="right" width={860} title="The Trapdoor hands you a lantern" body={<>Recorded in block <Mono>{blockOf("03-trapdoor")}</Mono> on {D.chain}. The receipt links to the node's own record.</>} />
        <Wipe dir="s" />
      </Sequence>
      <Wipe dir="e" />
    </>
  );
};
export const Climb = Interactive.create({ Component: ClimbInner, layout: "absolute-fill", schema });

// 4. A step is a transaction ----------------------------------------------------
const StepInner: React.FC = () => {
  const { fps } = useVideoConfig();
  return (
    <>
      <Sequence durationInFrames={6 * fps} layout="none">
        <Screencast dir="shots/rec-step-east" times={stepTimes} waitMs={1500} slow={0.35} holdMs={500} />
      </Sequence>
      <Sequence from={6 * fps} durationInFrames={6 * fps} layout="none">
        <Shot src="shots/04-foundry.png" cams={[{ at: 0, x: 0, y: 0, w: 1920 }, { at: 2 * fps, x: 200, y: 160, w: 1400 }]} rings={[{ x: 676, y: 572, r: 90, from: Math.round(2 * fps) }]} />
      </Sequence>
      <Slip at={Math.round(0.3 * fps)} title="One step, one transaction" body="Press E and sign. The move lands with the next block, and the survey inks the room you walked into." />
      <Wipe dir="e" />
    </>
  );
};
export const Step = Interactive.create({ Component: StepInner, layout: "absolute-fill", schema });

// 5. The Foundry's key ------------------------------------------------------------
const KeyInner: React.FC = () => {
  const { fps } = useVideoConfig();
  return (
    <>
      <Shot src="shots/05-key.png" cams={[{ at: 0, x: 320, y: 0, w: 1600 }, { at: 2.5 * fps, x: 1190, y: 40, w: 1320 }]} rings={[{ x: 1305, y: 620, r: 52, from: Math.round(2.6 * fps) }]} />
      <Slip at={Math.round(0.4 * fps)} title="The room's own code gives the key" body="Three pulls on three different blocks. The Foundry counts them and casts a Brass Key, an item only it may mint." side="right" width={860} />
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
      <Shot src="shots/06-door.png" cams={[{ at: 0, x: 200, y: 120, w: 1500 }]} rings={[{ x: 811, y: 572, r: 90, from: Math.round(0.6 * fps) }]} />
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
      <Shot src="shots/07-vault-refused.png" cams={[{ at: 0, x: 140, y: 60, w: 1600 }, { at: 2.5 * fps, x: 1190, y: 40, w: 1320 }]} rings={[{ x: 946, y: 572, r: 90, from: Math.round(0.4 * fps), to: Math.round(2.2 * fps) }]} />
      <Slip at={Math.round(0.6 * fps)} title="Doors can say no" body="The Vault of Three wants your lantern, the key, and a token from the Riddle Well. Its own code decides." side="right" width={860} />
      <Wipe dir="e" />
    </>
  );
};
export const Refused = Interactive.create({ Component: RefusedInner, layout: "absolute-fill", schema });

// 8. Echo and Well ---------------------------------------------------------------
const EchoWellInner: React.FC = () => {
  const { fps } = useVideoConfig();
  return (
    <>
      <Sequence durationInFrames={5 * fps} layout="none">
        <Shot src="shots/08-echo.png" cams={[{ at: 0, x: 1190, y: 40, w: 1320 }]} />
        <Slip at={Math.round(0.4 * fps)} title="The Echo Cellar remembers" body="It keeps the last shout for whoever comes down next." side="right" width={860} />
      </Sequence>
      <Sequence from={5 * fps} durationInFrames={7 * fps} layout="none">
        <Shot src="shots/09-well.png" cams={[{ at: 0, x: 1190, y: 40, w: 1320 }]} />
        <Slip at={Math.round(0.4 * fps)} title="The Riddle Well checks a hash" body="The answer is never in the code, only its hash. Say it right and a token rises up the shaft." side="right" width={860} />
        <Wipe dir="n" />
      </Sequence>
      <Wipe dir="n" />
    </>
  );
};
export const EchoWell = Interactive.create({ Component: EchoWellInner, layout: "absolute-fill", schema });

// 9. Plot a route, pace it ---------------------------------------------------------
const WalkInner: React.FC = () => {
  const { fps } = useVideoConfig();
  return (
    <>
      <Sequence durationInFrames={5 * fps} layout="none">
        <Shot src="shots/10-route.png" cams={[{ at: 0, x: 0, y: 0, w: 1920 }, { at: 2.5 * fps, x: 260, y: 160, w: 1660 }]} rings={[{ x: 1651, y: 281, r: 90, from: Math.round(2.6 * fps) }]} />
        <Slip at={Math.round(0.3 * fps)} title="Plot a route on the survey" body="Click the Vault. The route is drawn through open doors, and one transaction will pace all of it." width={900} />
      </Sequence>
      <Sequence from={5 * fps} durationInFrames={5 * fps} layout="none">
        <Screencast dir="shots/rec-walk" times={walkTimes} waitMs={1300} slow={0.35} holdMs={300} />
      </Sequence>
      <Sequence from={10 * fps} durationInFrames={7 * fps} layout="none">
        <Shot src="shots/11-vault.png" cams={[{ at: 0, x: 1190, y: 40, w: 1320 }, { at: 3 * fps, x: 1190, y: 300, w: 1320 }]} />
        <Slip at={Math.round(0.4 * fps)} title="Five rooms, one transaction" body={<>Every door on the way still ran its own check. The Vault carved this explorer's name, in block <Mono>{blockOf("11-vault")}</Mono>.</>} side="right" width={860} />
      </Sequence>
      <Wipe dir="e" />
    </>
  );
};
export const Walk = Interactive.create({ Component: WalkInner, layout: "absolute-fill", schema });
