import { Composition, Still } from "remotion";
import { Cover } from "./Cover";
import { Demo } from "./Demo";

export const RemotionRoot = () => (
  <>
    <Composition id="Demo" component={Demo} width={1920} height={1080} fps={30} durationInFrames={4860} />
    <Still id="Cover" component={Cover} width={1920} height={1080} />
  </>
);
