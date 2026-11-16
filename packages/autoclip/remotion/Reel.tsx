import type { CSSProperties } from "react";
import { AbsoluteFill, OffthreadVideo, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { pushAt, segmentAt, shotsOf, zoomAt, type Cue, type Line, type Word } from "../src/motion.ts";
import type { Segment } from "../src/types.ts";
import { Graphics, type GraphicProps } from "./Graphics.tsx";
import { STYLES, type Style, type StyleDef, type Tier } from "./styles.ts";

export type Frame = "tall" | "letterbox" | "card" | "crop";
export type ReelProps = {
  video: string; duration: number; hook: string; lines: Line[]; cues: Cue[]; style: Style;
  /** How the 16:9 edit sits in the 9:16 frame. */
  frame: Frame;
  segments: Segment[];
  graphics?: GraphicProps[];
};

/** Usable text width on a 1080 frame, clear of the right rail. */
const WIDTH = 940;
const SHADOW = "0 2px 4px rgba(0,0,0,0.55), 0 8px 26px rgba(0,0,0,0.45)";
/** The edit is 16:9. */
const ASPECT = 16 / 9;

type Box = { left: number; top: number; width: number; height: number; radius: number };
/**
 * Where the picture sits and how the 16:9 edit fills it. Tall (the default) is
 * a 4:5 picture, the size a Reel fills on a phone, held on the speaker; card is
 * a rounded square on the speaker; crop fills the whole frame; letterbox keeps
 * the whole 16:9 shot on black. A wide shot or split screen, whose faces would
 * not fit a crop, is always shown whole: cropping its centre showed half of
 * each person and the divider between them.
 */
function place(frame: Frame, seg: Segment | undefined): { box: Box; video: { left: number; width: number; height: number }; faceX: number } {
  const faceX = seg?.kind === "crop" ? seg.x : 0.5;
  const hold = (boxW: number, boxH: number) => {
    const width = boxH * ASPECT;
    return { left: Math.min(0, Math.max(boxW - width, boxW / 2 - faceX * width)), width, height: boxH };
  };
  const wide = seg?.kind === "fit";
  if (frame === "tall" && !wide) return { box: { left: 0, top: 285, width: 1080, height: 1350, radius: 0 }, video: hold(1080, 1350), faceX };
  if (frame === "card" && !wide) return { box: { left: 60, top: 400, width: 960, height: 960, radius: 44 }, video: hold(960, 960), faceX };
  if (frame === "crop" && !wide) return { box: { left: 0, top: 0, width: 1080, height: 1920, radius: 0 }, video: hold(1080, 1920), faceX };
  const height = Math.round(1080 / ASPECT);
  return { box: { left: 0, top: Math.round((1920 - height) / 2), width: 1080, height, radius: 0 }, video: { left: 0, width: 1080, height }, faceX };
}

/**
 * Where a caption phrase sits: below the speaker's chin, never on the face. In
 * a letterbox the band is too short to fit text under a face, so captions go in
 * the black below it. Otherwise: under the chin with a gap, no higher than 55%
 * down the picture, and leaving room for two rows before the picture ends.
 */
function captionTop(frame: Frame, seg: Segment | undefined): number {
  const { box } = place(frame, seg);
  if (frame === "letterbox" || seg?.kind === "fit") return box.top + box.height + 48;
  const chin = box.top + (seg?.y ?? 0.55) * box.height;
  return Math.round(Math.min(box.top + box.height - 250, Math.max(chin + 60, box.top + box.height * 0.55)));
}

/** Where the story graphics sit: in the space above the picture, or high on it when the picture fills the frame. */
const GRAPHIC_Y: Record<Frame, number> = { tall: 150, card: 215, letterbox: 470, crop: 300 };

export const Reel = ({ video, hook, lines, cues, style, frame: framing, segments, graphics = [] }: ReelProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const seg = segmentAt(segments, t);
  const z = zoomAt(t, cues);
  // One slow push-in per camera shot that carries straight through jump cuts, so motion never restarts mid-shot.
  const scale = z.scale * pushAt(t, shotsOf(segments));
  const { box, video: v, faceX } = place(framing, seg);
  const s: StyleDef = STYLES[style] ?? STYLES.clausten;
  // Zoom toward the face inside the box, so the picture never spills out of its frame.
  const originX = ((v.left + faceX * v.width) / box.width) * 100;
  return (
    <AbsoluteFill style={{ backgroundColor: "black" }}>
      <div style={{ position: "absolute", left: box.left, top: box.top, width: box.width, height: box.height, overflow: "hidden", borderRadius: box.radius }}>
        <div style={{ position: "absolute", inset: 0, transform: `scale(${scale})`, transformOrigin: `${originX}% ${z.originY * 100}%` }}>
          {video ? (
            <OffthreadVideo
              src={staticFile(video)}
              style={{ position: "absolute", left: v.left, top: 0, width: v.width, height: v.height, filter: "contrast(1.06) saturate(0.95)" }}
            />
          ) : null}
        </div>
        {/* The clipping reels' dark, cinematic edge, and a shade low on the picture where the captions sit. */}
        <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.45) 100%)" }} />
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to bottom, transparent 50%, rgba(0,0,0,0.45) 100%)" }} />
      </div>
      {hook ? <Hook text={hook} tier={s.hook} frame={frame} fps={fps} /> : null}
      <Graphics items={graphics} t={t} fps={fps} y={GRAPHIC_Y[framing]} />
      <Caption lines={lines} t={t} fps={fps} styleName={style} topAt={(time) => captionTop(framing, segmentAt(segments, time))} />
    </AbsoluteFill>
  );
};

let ctx: CanvasRenderingContext2D | null = null;
const GAP = 0.26;

/** Width of a row of words as the caption lays it out: each word measured in its font, plus the gaps. */
function rowWidth(tier: Tier, size: number, words: string[]): number {
  ctx ??= document.createElement("canvas").getContext("2d")!;
  ctx.font = `${tier.italic ? "italic " : ""}${tier.weight} ${size}px ${tier.family}`;
  const text = words.map((w) => (tier.upper ? w.toUpperCase() : w));
  const spacing = tier.upper ? 0.01 * size : 0;
  return text.reduce((a, w) => a + ctx!.measureText(w).width + spacing * w.length, 0) + GAP * size * (text.length - 1);
}

/**
 * The tier's size, shrunk only as far as needed for the row to fit WIDTH, but
 * never below 60%: past that the row wraps onto a second line instead of
 * turning into fine print. Fonts load before the first frame, so measuring is exact.
 */
function fit(tier: Tier, words: string[]): { size: number; wrap: boolean } {
  const size = Math.min(tier.size, (tier.size * WIDTH) / Math.max(1, rowWidth(tier, tier.size, words)));
  return size < tier.size * 0.6 ? { size: tier.size * 0.6, wrap: true } : { size, wrap: false };
}

const tierStyle = (tier: Tier, size: number): CSSProperties => ({
  fontFamily: tier.family,
  fontWeight: tier.weight,
  fontStyle: tier.italic ? "italic" : "normal",
  fontSize: size,
  lineHeight: 1.04,
  textTransform: tier.upper ? "uppercase" : "none",
  letterSpacing: tier.upper ? "0.01em" : 0,
  ...(tier.gradient
    ? { backgroundImage: tier.gradient, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", filter: "drop-shadow(0 4px 10px rgba(0,0,0,0.5))" }
    : { color: tier.color, textShadow: SHADOW }),
});

/** White card with the hook for the first 2.4 s, set in the style's own face: springs down in, lifts away. */
const Hook = ({ text, tier, frame, fps }: { text: string; tier: Tier; frame: number; fps: number }) => {
  const enter = spring({ frame, fps, config: { damping: 14, stiffness: 160 } });
  const leave = interpolate(frame, [2.1 * fps, 2.5 * fps], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  if (leave >= 1) return null;
  // Two lines are fine for the hook; only a single word too wide for the card shrinks it.
  const longest = text.split(/\s+/).sort((a, b) => b.length - a.length)[0] ?? "";
  const size = Math.min(tier.size, (tier.size * 820) / Math.max(1, rowWidth(tier, tier.size, [longest])));
  return (
    <AbsoluteFill style={{ alignItems: "center", top: "10%" }}>
      <div
        style={{
          ...tierStyle({ ...tier, gradient: undefined }, size), textShadow: "none", textAlign: "center", lineHeight: 1.12,
          background: "#fff", borderRadius: 24, padding: "22px 34px", maxWidth: 900, boxShadow: "0 18px 50px rgba(0,0,0,0.35)",
          opacity: 1 - leave,
          transform: `translateY(${(1 - enter) * -80 - leave * 40}px) scale(${0.85 + 0.15 * enter})`,
        }}
      >
        {text}
      </div>
    </AbsoluteFill>
  );
};

/** Consecutive words of the same tier form one row: a small lead-in row, a big punch row, and so on. */
function rows(words: Word[]): Word[][] {
  const out: Word[][] = [];
  for (const w of words) {
    const last = out[out.length - 1];
    if (last && last[0].punch === w.punch) last.push(w);
    else out.push([w]);
  }
  return out;
}

/**
 * The current phrase. Words appear as they are spoken and hold their place, so
 * nothing reflows: lead-in words rise in out of a blur, punch words land big and
 * settle. The phrase cuts away when the next one starts, or holds briefly
 * across a short pause so captions do not blink.
 */
const Caption = ({ lines, t, fps, styleName, topAt }: { lines: Line[]; t: number; fps: number; styleName: Style; topAt: (time: number) => number }) => {
  const s: StyleDef = STYLES[styleName] ?? STYLES.clausten;
  const idx = lines.findIndex((l, i) => t >= l.start && t < Math.max(l.end, Math.min(lines[i + 1]?.start ?? Infinity, l.end + 0.7)));
  if (idx < 0) return null;
  const line = lines[idx];
  // Placed for the shot the phrase starts in, and held there, so text never jumps mid-phrase.
  const top = topAt(line.start + 0.01);
  return (
    <AbsoluteFill style={{ top, alignItems: s.align === "left" ? "flex-start" : "center", padding: s.align === "left" ? "0 0 0 64px" : 0 }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: s.align === "left" ? "flex-start" : "center", gap: 6, width: WIDTH }}>
        {rows(line.words).map((row, r) => {
          const tier = row[0].punch ? s.punch : s.lead;
          const { size, wrap } = fit(tier, row.map((w) => w.w));
          return (
            <div key={r} style={{ display: "flex", flexWrap: wrap ? "wrap" : "nowrap", maxWidth: WIDTH, gap: `${size * 0.08}px ${size * GAP}px`, justifyContent: s.align === "left" ? "flex-start" : "center" }}>
              {row.map((w, i) => {
                const since = t - w.start;
                let motion: CSSProperties;
                if (since < 0) motion = { opacity: 0 };
                else if (w.punch) {
                  const k = spring({ frame: Math.round(since * fps), fps, config: { damping: 11, stiffness: 190, mass: 0.6 } });
                  motion = { opacity: Math.min(1, k * 2), transform: `scale(${1.18 - 0.18 * k})`, filter: `blur(${Math.max(0, (1 - k) * 10)}px)${tier.gradient ? " drop-shadow(0 4px 10px rgba(0,0,0,0.5))" : ""}` };
                } else {
                  const e = 1 - (1 - Math.min(1, since / 0.22)) ** 3;
                  motion = { opacity: e, transform: `translateY(${(1 - e) * 18}px)`, filter: `blur(${(1 - e) * 6}px)` };
                }
                return (
                  <span key={i} style={{ ...tierStyle(tier, size), display: "inline-block", whiteSpace: "nowrap", ...motion }}>
                    {w.w}
                  </span>
                );
              })}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
