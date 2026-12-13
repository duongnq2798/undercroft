import type React from "react";
import { Easing, Img, Interactive, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import research from "../data/research.json";
import { Crop } from "../Banner";
import { Wipe } from "../parts/Wipe";
import { C, F } from "../theme";

// The opener: where the Undercroft's ideas come from, shown with the historical
// pictures themselves (public domain or openly licensed, credited on screen).

const schema = { ...Interactive.backgroundSchema };
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const out = Easing.bezier(0.16, 1, 0.3, 1);
const credit = (file: string) => research.find((r) => r.file === file)!;

// pixel sizes of the files in public/research, so plates keep their proportions
const SIZE: Record<string, [number, number]> = {
  "research/agricola-1556.jpg": [1440, 2202],
  "research/paracelsus.jpg": [662, 999],
  "research/rackham-gnomes.jpg": [1440, 2009],
  "research/undercroft-york.jpg": [1232, 1632],
  "research/bishop-map-1842.jpg": [1920, 1266],
  "research/mammoth-historic.jpg": [1440, 1920],
  "research/crowther-2012.jpg": [315, 320],
  "research/colossal-cave.jpg": [1920, 1079],
};

/** A picture mounted on the sheet like a plate in a field book, with its credit under it. */
const Plate: React.FC<{ file: string; box: [number, number]; at?: number; zoom?: [string, number]; style?: React.CSSProperties; small?: boolean }> = ({ file, box, at = 0, zoom = ["50% 50%", 1.06], style, small }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const [w, h] = SIZE[file];
  const k = Math.min(box[0] / w, box[1] / h);
  const show = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: out });
  const c = credit(file);
  return (
    <div style={{ position: "absolute", opacity: show, translate: `0 ${(1 - show) * 24}px`, ...style }}>
      <div style={{ width: w * k, height: h * k, overflow: "hidden", border: `10px solid ${C.sheet}`, outline: `1.5px solid ${C.lineStrong}`, boxShadow: "0 22px 50px rgb(23 33 29 / 0.25)", backgroundColor: C.sheet }}>
        <Img src={staticFile(file)} style={{ width: "100%", height: "100%", transformOrigin: zoom[0], scale: String(interpolate(frame, [at, durationInFrames], [1, zoom[1]], clamp)) }} />
      </div>
      <div style={{ width: Math.max(w * k, 300), marginTop: 12, fontFamily: F.notes, fontSize: small ? 18 : 21, lineHeight: 1.35, color: C.pencil }}>
        {c.who}. {c.license}, via Wikimedia Commons.
      </div>
    </div>
  );
};

// the ribbon along the bottom: five centuries, one marker moving along it
const TICKS: [number, string][] = [[1556, "Agricola"], [1536, "Paracelsus"], [1842, "Bishop"], [1976, "Crowther"], [2026, "Undercroft"]];
const X0 = 120, X1 = 1800, Y0 = 1500, Y1 = 2030;
const xOf = (y: number) => X0 + ((y - Y0) / (Y1 - Y0)) * (X1 - X0);
const Ribbon: React.FC<{ from: number; to: number; at?: number }> = ({ from, to, at = 0 }) => {
  const frame = useCurrentFrame();
  const yr = interpolate(frame, [at, at + 24], [from, to], { ...clamp, easing: out });
  return (
    <svg width={1920} height={120} style={{ position: "absolute", left: 0, top: 950, overflow: "visible" }}>
      <line x1={X0} x2={X1} y1={40} y2={40} stroke={C.lineStrong} strokeWidth={2} />
      {TICKS.map(([y, who]) => {
        // neighbours sit close on a 500-year line, so labels alternate above and below it
        const above = who === "Paracelsus" || who === "Crowther";
        const label = who === "Paracelsus" ? "Paracelsus, 1530s" : `${who}, ${y}`;
        return (
          <g key={who}>
            <line x1={xOf(y)} x2={xOf(y)} y1={30} y2={50} stroke={C.ink} strokeWidth={2} />
            <text x={xOf(y)} y={above ? 18 : 84} textAnchor={who === "Paracelsus" ? "end" : who === "Agricola" ? "start" : "middle"} style={{ fontFamily: F.notes, fontSize: 20, fill: C.pencil }}>
              {label}
            </text>
          </g>
        );
      })}
      <circle cx={xOf(yr)} cy={40} r={11} fill={C.lantern} stroke={C.sheet} strokeWidth={3} />
    </svg>
  );
};

/** The left column: a big word or year, and a line under it. */
const Heading: React.FC<{ big: string; line: string; at?: number; italic?: boolean }> = ({ big, line, at = 0, italic }) => {
  const frame = useCurrentFrame();
  const ink = interpolate(frame, [at, at + 20], [100, 0], { ...clamp, easing: out });
  const show = interpolate(frame, [at + 10, at + 24], [0, 1], clamp);
  return (
    <div style={{ position: "absolute", left: 120, top: 150, width: 640 }}>
      <div style={{ fontFamily: F.proclaim, fontSize: big.length > 7 ? 104 : 150, whiteSpace: "nowrap", width: 860, lineHeight: 1, color: C.lantern, letterSpacing: "-0.02em", fontStyle: italic ? "italic" : undefined, clipPath: `inset(0 ${ink}% 0 0)` }}>{big}</div>
      <div style={{ fontFamily: F.proclaim, fontSize: 54, lineHeight: 1.15, color: C.ink, marginTop: 34, opacity: show }}>{line}</div>
    </div>
  );
};

const MinesInner: React.FC = () => (
  <>
    <Heading big="1556" line="Mines drawn as cuts through the hill: shafts and tunnels under the houses." />
    <Plate file="research/agricola-1556.jpg" box={[900, 800]} zoom={["40% 78%", 1.12]} style={{ left: 1000, top: 50 }} />
    <Ribbon from={1500} to={1556} />
  </>
);
export const Mines = Interactive.create({ Component: MinesInner, layout: "absolute-fill", schema });

const GnomesInner: React.FC = () => {
  const { fps } = useVideoConfig();
  return (
    <>
      <Heading big="gnomus" italic line="A spirit of the earth that moves through rock the way a fish moves through water." />
      <Plate file="research/paracelsus.jpg" box={[330, 500]} small style={{ left: 820, top: 70 }} />
      <Plate file="research/rackham-gnomes.jpg" box={[600, 800]} at={Math.round(1.6 * fps)} zoom={["60% 65%", 1.08]} style={{ left: 1210, top: 50 }} />
      <Ribbon from={1556} to={1536} />
      <Wipe dir="e" />
    </>
  );
};
export const Gnomes = Interactive.create({ Component: GnomesInner, layout: "absolute-fill", schema });

const SurveysInner: React.FC = () => {
  const { fps } = useVideoConfig();
  const turn = Math.round(3.4 * fps); // "...In 1842"
  return (
    <>
      <Sequence durationInFrames={turn} layout="none">
        <Heading big="undercroft" line="The vaulted room beneath a building." />
        <Plate file="research/undercroft-york.jpg" box={[700, 800]} zoom={["50% 60%", 1.05]} style={{ left: 1080, top: 50 }} />
        <Ribbon from={1536} to={1536} />
      </Sequence>
      <Sequence from={turn} layout="none">
        <Heading big="1842" line="Stephen Bishop, an enslaved guide, maps Mammoth Cave by hand." />
        <Plate file="research/bishop-map-1842.jpg" box={[1060, 700]} zoom={["30% 70%", 1.1]} style={{ left: 800, top: 70 }} />
        <Plate file="research/mammoth-historic.jpg" box={[160, 200]} small at={Math.round(1.8 * fps)} style={{ left: 120, top: 620 }} />
        <Ribbon from={1536} to={1842} />
        <Wipe dir="e" />
      </Sequence>
      <Wipe dir="e" />
    </>
  );
};
export const Surveys = Interactive.create({ Component: SurveysInner, layout: "absolute-fill", schema });

const AdventureInner: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const turn = Math.round(7.4 * fps); // "Undercroft asks..."
  return (
    <>
      <Sequence durationInFrames={turn} layout="none">
        <Heading big="1976" line="A caver who surveyed the cave writes it as a game: Colossal Cave Adventure." />
        <Plate file="research/colossal-cave.jpg" box={[1000, 600]} zoom={["50% 55%", 1.18]} style={{ left: 820, top: 70 }} />
        <Plate file="research/crowther-2012.jpg" box={[210, 214]} small at={Math.round(1.4 * fps)} style={{ left: 1580, top: 600 }} />
        <Ribbon from={1842} to={1976} />
      </Sequence>
      <Sequence from={turn} layout="none">
        <Heading big="2026" line="Undercroft: every room has a different author." />
        <div style={{ position: "absolute", left: 820, top: 110, opacity: interpolate(frame - turn, [0, 14], [0, 1], clamp) }}>
          <Crop src="shots/game/g01-home.png" x={120} y={96} w={1780} h={770} width={1000}
            style={{ border: `10px solid ${C.sheet}`, outline: `1.5px solid ${C.lineStrong}`, boxShadow: "0 22px 50px rgb(23 33 29 / 0.25)" }} />
          <div style={{ marginTop: 12, fontFamily: F.notes, fontSize: 21, color: C.pencil }}>The Undercroft's first screen, live on gno.land mainnet.</div>
        </div>
        <Ribbon from={1976} to={2026} />
        <Wipe dir="e" />
      </Sequence>
      <Wipe dir="e" />
    </>
  );
};
export const Adventure = Interactive.create({ Component: AdventureInner, layout: "absolute-fill", schema });
