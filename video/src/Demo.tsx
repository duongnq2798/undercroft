import type React from "react";
import { AbsoluteFill, Track, useVideoConfig } from "remotion";
import { Door, Hook, Key, Refused, Survey } from "./scenes/Story";
import { Adventure, Gnomes, Mines, Surveys } from "./scenes/Lineage";
import { Authors, Descend, Find, Step, Treasures } from "./scenes/Play";
import { Dig, End, Numbers, Rules } from "./scenes/Close";
import { Soundtrack } from "./parts/Soundtrack";
import { SCENES, starts } from "./timeline";
import { C } from "./theme";
import "./fonts";

// One component per scene id in src/timeline.ts; lengths and starts come from there,
// so the narration (scripts/voice.mjs) and the picture never drift apart.
const BY_ID = {
  hook: Hook, mines: Mines, gnomes: Gnomes, surveys: Surveys, adventure: Adventure,
  survey: Survey, descend: Descend, step: Step, find: Find, authors: Authors,
  key: Key, door: Door, refused: Refused, treasures: Treasures,
  rules: Rules, dig: Dig, numbers: Numbers, end: End,
} as const;

export const Demo: React.FC = () => {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: C.linen }}>
      <Track name="Scenes">
        {SCENES.map((sc) => {
          const Scene = BY_ID[sc.id as keyof typeof BY_ID];
          return <Scene key={sc.id} name={sc.name} from={Math.round(starts[sc.id] * fps)} durationInFrames={Math.round(sc.len * fps)} style={{ backgroundColor: C.linen }} />;
        })}
      </Track>
      <Soundtrack />
    </AbsoluteFill>
  );
};
