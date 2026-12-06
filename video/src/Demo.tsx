import { AbsoluteFill, Track, useVideoConfig } from "remotion";
import { Climb, Door, EchoWell, Hook, Key, Refused, Step, Survey, Walk } from "./scenes/Story";
import { Dig, End, Numbers, Rules } from "./scenes/Close";
import { Soundtrack } from "./parts/Soundtrack";
import { C } from "./theme";
import "./fonts";

// 162 s at 30 fps. Each scene starts where the previous one ends.
export const Demo: React.FC = () => {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: C.linen }}>
      <Track name="Scenes">
        <Hook name="The question" from={0} durationInFrames={6 * fps} style={{ backgroundColor: C.linen }} />
        <Survey name="The survey, from the chain" from={6 * fps} durationInFrames={14 * fps} style={{ backgroundColor: C.linen }} />
        <Climb name="Climb down" from={20 * fps} durationInFrames={15 * fps} style={{ backgroundColor: C.linen }} />
        <Step name="A step is a transaction" from={35 * fps} durationInFrames={12 * fps} style={{ backgroundColor: C.linen }} />
        <Key name="The Foundry's key" from={47 * fps} durationInFrames={10 * fps} style={{ backgroundColor: C.linen }} />
        <Door name="Rooms read each other" from={57 * fps} durationInFrames={14 * fps} style={{ backgroundColor: C.linen }} />
        <Refused name="Doors can say no" from={71 * fps} durationInFrames={9 * fps} style={{ backgroundColor: C.linen }} />
        <EchoWell name="Echo and Well" from={80 * fps} durationInFrames={12 * fps} style={{ backgroundColor: C.linen }} />
        <Walk name="Plot and pace" from={92 * fps} durationInFrames={17 * fps} style={{ backgroundColor: C.linen }} />
        <Rules name="What a room can do" from={109 * fps} durationInFrames={17 * fps} style={{ backgroundColor: C.linen }} />
        <Dig name="Anyone can dig" from={126 * fps} durationInFrames={13 * fps} style={{ backgroundColor: C.linen }} />
        <Numbers name="Measured" from={139 * fps} durationInFrames={14 * fps} style={{ backgroundColor: C.linen }} />
        <End name="Where to go" from={153 * fps} durationInFrames={9 * fps} style={{ backgroundColor: C.linen }} />
      </Track>
      <Soundtrack />
    </AbsoluteFill>
  );
};
