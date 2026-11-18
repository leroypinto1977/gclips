import { Composition } from "remotion";
import { Reel, type ReelProps } from "./Reel.tsx";
import { canvas } from "../src/look.ts";

const FPS = 25;
const empty: ReelProps = { video: "", duration: 1, frame: "tall", segments: [] };

export const Root = () => (
  <Composition
    id="Reel"
    component={Reel}
    fps={FPS}
    width={1080}
    height={1920}
    durationInFrames={FPS}
    defaultProps={empty}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.max(1, Math.round(props.duration * FPS)), width: canvas(props.frame).w, height: canvas(props.frame).h })}
  />
);
