import { AbsoluteFill, OffthreadVideo, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { pushAt, segmentAt, shotsOf } from "../src/motion.ts";
import type { Segment } from "../src/types.ts";
import { place, type Box, type Frame } from "../src/look.ts";

/**
 * The picture only: the reframed edit with its slow push, and the
 * voice. Captions, hook, graphics and music are HyperFrames layers on top (see
 * src/hyperframes.ts), so the look lives in one place.
 */
export type ReelProps = {
  video: string; duration: number;
  /** How the 16:9 edit sits in the 9:16 frame. */
  frame: Frame;
  segments: Segment[];
  /** What shows around the picture: black, or a page format's colour. */
  bg?: string;
  /** A page format's own picture box, measured from its reference. */
  box?: Box;
};

export const Reel = ({ video, frame: framing, segments, bg = "black", box: override }: ReelProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const seg = segmentAt(segments, t);
  // One slow push-in per camera shot that carries straight through jump cuts, so motion never restarts mid-shot.
  const scale = pushAt(t, shotsOf(segments));
  const { box, video: v, faceX } = place(framing, seg, override);
  // Zoom toward the face inside the box, so the picture never spills out of its frame.
  const originX = ((v.left + faceX * v.width) / box.width) * 100;
  return (
    <AbsoluteFill style={{ backgroundColor: bg }}>
      {framing === "blur" && video ? (
        // The whole shot over a blurred, darkened copy of itself filling the frame.
        <OffthreadVideo
          src={staticFile(video)}
          muted
          style={{ position: "absolute", top: 0, height: 1920, width: (1920 * 16) / 9, left: (1080 - (1920 * 16) / 9) / 2, filter: "blur(36px) brightness(0.78) saturate(1.35)", transform: "scale(1.08)" }}
        />
      ) : null}
      <div style={{ position: "absolute", left: box.left, top: box.top, width: box.width, height: box.height, overflow: "hidden", borderRadius: box.radius }}>
        <div style={{ position: "absolute", inset: 0, transform: `scale(${scale})`, transformOrigin: `${originX}% 35%` }}>
          {video ? (
            <OffthreadVideo
              src={staticFile(video)}
              style={{ position: "absolute", left: v.left, top: v.top ?? 0, width: v.width, height: v.height, filter: "contrast(1.06) saturate(0.95)" }}
            />
          ) : null}
        </div>
        {/* The clipping reels' dark, cinematic edge, and a shade low on the picture where the captions sit. */}
        <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.45) 100%)" }} />
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to bottom, transparent 50%, rgba(0,0,0,0.45) 100%)" }} />
      </div>
    </AbsoluteFill>
  );
};
