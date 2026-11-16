import { Composition } from "remotion";
import { Reel, type ReelProps } from "./Reel.tsx";

const FPS = 25;
const empty: ReelProps = { video: "", duration: 1, hook: "", lines: [], cues: [], style: "minimal", frame: "tall", segments: [], graphics: [] };

export const Root = () => (
  <Composition
    id="Reel"
    component={Reel}
    fps={FPS}
    width={1080}
    height={1920}
    durationInFrames={FPS}
    defaultProps={empty}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.max(1, Math.round(props.duration * FPS)) })}
  />
);
