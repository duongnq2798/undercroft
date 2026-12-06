import { Composition, Still } from "remotion";
import { Cover } from "./Cover";
import { Demo } from "./Demo";
import { Banner } from "./Banner";
import { TOTAL } from "./timeline";

export const RemotionRoot = () => (
  <>
    <Composition id="Demo" component={Demo} width={1920} height={1080} fps={30} durationInFrames={Math.round(TOTAL * 30)} />
    <Still id="Cover" component={Cover} width={1920} height={1080} />
    <Still id="Banner" component={Banner} width={1600} height={720} />
  </>
);
