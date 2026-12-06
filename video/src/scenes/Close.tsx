import type React from "react";
import { Easing, Interactive, interpolate, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import { D, LINKS, M, mgas } from "../data";
import { CodeCard } from "../parts/CodeCard";
import { Shot } from "../parts/Shot";
import { Slip } from "../parts/Slip";
import { Wipe } from "../parts/Wipe";
import { C, F } from "../theme";

const schema = { ...Interactive.backgroundSchema };
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const out = Easing.bezier(0.16, 1, 0.3, 1);

// 10. What a room can and cannot do --------------------------------------------------
const RulesInner: React.FC = () => {
  const { fps } = useVideoConfig();
  return (
    <>
      <Shot src="shots/12-rules.png" cams={[{ at: 0, x: 1190, y: 40, w: 1320 }, { at: 3 * fps, x: 1190, y: 40, w: 1320 }, { at: 5 * fps, x: 1190, y: 337, w: 1320 }, { at: 7 * fps, x: 0, y: 0, w: 1920 }]} />
      <CodeCard at={Math.round(7.4 * fps)} file={D.code.check.file} line={D.code.check.line} code={D.code.check.code} mark={[3]} size={28} style={{ left: 80, top: 100, width: 1060 }} />
      <CodeCard at={Math.round(8.6 * fps)} file={D.code.give.file} line={D.code.give.line} code={D.code.give.code} mark={[8, 9]} more size={26} style={{ left: 80, top: 420, width: 1060 }} />
      <Slip at={Math.round(0.4 * fps)} out={Math.round(6.8 * fps)} title="A room gets a Visit, not your wallet" body="It can read your pack, give items it defined, take only what you offered, and talk." side="right" width={860} />
      <Slip at={Math.round(10.5 * fps)} title="Enforced in the world realm" body="A Visit stops working when the call returns. A room cannot mint another room's items." side="right" width={700} />
      <Wipe dir="e" />
    </>
  );
};
export const Rules = Interactive.create({ Component: RulesInner, layout: "absolute-fill", schema });

// 11. Anyone can dig -------------------------------------------------------------------
const DigInner: React.FC = () => {
  const { fps } = useVideoConfig();
  const half = Math.round(4.6 * fps); // "...and the page writes the Gno"
  const dug = D.map.filter((r) => r.kind !== "house").sort((a, b) => b.height - a.height).slice(0, 2);
  return (
    <>
      <Shot src="shots/game/g09-dig.png" cams={[{ at: 0, x: 0, y: 0, w: 1920 }, { at: Math.round(1.3 * fps), x: 0, y: 0, w: 1920 }, { at: Math.round(2.7 * fps), x: 420, y: 40, w: 1440 }]}
        rings={[{ x: 680, y: 356, r: 85, from: Math.round(2.5 * fps), to: half }]} />
      <Slip at={Math.round(0.3 * fps)} out={Math.round(2.3 * fps)} title="Anyone can dig the next room" body="Pick a free cell. The room is pencilled in on the survey while you describe it." side="right" width={860} />
      <Sequence from={half} layout="none">
        <Shot src="shots/game/g09b-dig-code.png" cams={[{ at: 0, x: 700, y: 0, w: 1220 }, { at: Math.round(2.4 * fps), x: 700, y: 0, w: 1220 }, { at: Math.round(3.6 * fps), x: 700, y: 394, w: 1220 }]} />
        <Slip at={Math.round(0.2 * fps)} out={Math.round(3.7 * fps)} title="The page writes the realm in Gno" body="Then it checks the world's rules: free cell, free path, room limit, cool-down." side="left" width={720} />
        <Slip at={Math.round(4.3 * fps)} title="The last two rooms got here this way" body={<>{dug.map((r) => r.name).join(" and ")}, each from its own address. Live on {D.chain}.</>} side="left" width={760} />
      </Sequence>
      <Wipe dir="e" />
    </>
  );
};
export const Dig = Interactive.create({ Component: DigInner, layout: "absolute-fill", schema });

// 12. The ledger: measured, not estimated -----------------------------------------------
const NumbersInner: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const rows: [string, string][] = [
    ["One step", `${mgas(M.stepMin)} to ${mgas(M.stepMax)} gas, median ${mgas(M.stepMedian)}`],
    ["Five rooms in one Walk", `${mgas(M.walk5)} gas (five single steps at the median: ${mgas(5 * M.stepMedian)})`],
    ["First visit (Enter)", `${mgas(M.enter)} gas, ${M.enterBytes.toLocaleString("en")} bytes stored (${M.enterDepositGnot.toFixed(2)} GNOT deposit)`],
    ["Fee per step", `${M.stepFeeGnot.toFixed(2)} testnet GNOT`],
    ["Deploying the world realm", `${mgas(M.worldDeploy)} gas`],
    ["Tests passing", `${D.tests.gno} Gno tests and filetests, ${D.tests.web} web tests`],
    ["Web client", `${(D.web.jsGzip / 1000).toFixed(1)} KB of JavaScript gzipped (room builder +${(D.web.jsLazyGzip / 1000).toFixed(1)} KB on demand), no SDK, no server`],
  ];
  const scroll = interpolate(frame, [fps, 13 * fps], [0, -D.tour.length * 92 + 860], clamp);
  return (
    <>
      <div style={{ position: "absolute", left: 120, top: 110, width: 1180 }}>
        <div style={{ fontFamily: F.proclaim, fontSize: 80, lineHeight: 1.05, color: C.ink }}>Measured on {D.chain}</div>
        <div style={{ fontFamily: F.ui, fontSize: 36, color: C.pencil, marginTop: 12 }}>A full tour, {M.txs} transactions, every one recorded with its hash.</div>
        <div style={{ marginTop: 40 }}>
          {rows.map(([k, v], i) => (
            <div key={k} style={{ display: "grid", gridTemplateColumns: "430px 1fr", gap: 24, padding: "16px 0", borderBottom: `1px solid ${C.line}`,
              opacity: interpolate(frame, [0.6 * fps + i * 8, 0.6 * fps + i * 8 + 12], [0, 1], clamp), translate: `${interpolate(frame, [0.6 * fps + i * 8, 0.6 * fps + i * 8 + 12], [-30, 0], { ...clamp, easing: out })}px 0` }}>
              <span style={{ fontFamily: F.ui, fontSize: 36, color: C.ink }}>{k}</span>
              <span style={{ fontFamily: F.notes, fontWeight: 700, fontSize: 34, color: C.lantern }}>{v}</span>
            </div>
          ))}
        </div>
      </div>
      <div style={{ position: "absolute", right: 60, top: 100, width: 540, height: 880, overflow: "hidden", borderLeft: `1.5px solid ${C.lineStrong}`, paddingLeft: 24 }}>
        <div style={{ translate: `0 ${scroll}px` }}>
          {D.tour.map((t) => (
            <div key={t.hash} style={{ height: 92, whiteSpace: "nowrap" }}>
              <div style={{ fontFamily: F.ui, fontSize: 24, color: C.ink }}>{t.step}. {t.call.replace(/ -args/g, "")}</div>
              <div style={{ fontFamily: F.notes, fontSize: 19, color: C.pencil }}>{t.hash}</div>
            </div>
          ))}
        </div>
      </div>
      <Wipe dir="e" />
    </>
  );
};
export const Numbers = Interactive.create({ Component: NumbersInner, layout: "absolute-fill", schema });

// 13. Where to go next -------------------------------------------------------------------
const EndInner: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const show = (s: number) => interpolate(frame, [s * fps, s * fps + 14], [0, 1], clamp);
  return (
    <>
      <div style={{ position: "absolute", left: 160, top: 220 }}>
        <div style={{ fontFamily: F.proclaim, fontSize: 150, lineHeight: 1, color: C.ink, letterSpacing: "-0.02em", clipPath: `inset(0 ${interpolate(frame, [0.2 * fps, 1.2 * fps], [100, 0], { ...clamp, easing: out })}% 0 0)` }}>Undercroft</div>
        <div style={{ fontFamily: F.ui, fontSize: 50, color: C.ink, marginTop: 40, opacity: show(1.2) }}>Climb down: <span style={{ fontFamily: F.notes, fontWeight: 700, color: C.lantern }}>{LINKS.app}</span></div>
        <div style={{ fontFamily: F.ui, fontSize: 50, color: C.ink, marginTop: 18, opacity: show(1.8) }}>Read it, fork it, dig a room: <span style={{ fontFamily: F.notes, fontWeight: 700, color: C.lantern }}>{LINKS.repo}</span></div>
      </div>
      <div style={{ position: "absolute", left: 160, bottom: 90, width: 1600, fontFamily: F.notes, fontSize: 28, color: C.pencil, opacity: show(2.6) }}>
        {D.world.path} on {D.chain}
        <div style={{ fontFamily: F.ui, fontSize: 26, marginTop: 10 }}>Footage: the real web client on {D.chain}. To film it, a local dev signer signed in place of the Adena extension.</div>
        <div style={{ fontFamily: F.ui, fontSize: 26, marginTop: 6 }}>Narration: ElevenLabs, voice “Eric” (Eleven v3). Music: Eleven Music.</div>
        <div style={{ fontFamily: F.ui, fontSize: 26, marginTop: 6 }}>Historical pictures: Agricola, Hirschvogel, Rackham, Stephen Bishop, the US National Park Service, Kaly99, Nancy Crowther, the Digital Game Museum, via Wikimedia Commons (credits in the README).</div>
      </div>
      <Wipe dir="e" />
    </>
  );
};
export const End = Interactive.create({ Component: EndInner, layout: "absolute-fill", schema });
