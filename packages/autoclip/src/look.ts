/**
 * Where things sit in a 1080×1920 reel, shared by the Remotion render and the
 * HyperFrames preview so both place the picture, captions and graphics alike.
 */
import type { Segment } from "./types.ts";

export type Frame = "tall" | "letterbox" | "card" | "crop" | "blur" | "photo" | "square" | "framed" | "wide" | "classic" | "inset";
export type Box = { left: number; top: number; width: number; height: number; radius: number };

/**
 * The size a format is designed at. Most are 1080×1920; a few page formats are
 * laid out landscape as their reference pages are: wide (16:9, or a rounded
 * card on a colour) and classic (4:3). The preview draws those, whole, in the
 * middle of a 9:16 canvas with the title in the band above, and export scales
 * it to a 1080×1920 reel (toReel in hyperframes.ts), so every reel posts vertical.
 */
export function canvas(frame: Frame): { w: number; h: number } {
  if (frame === "wide" || frame === "inset") return { w: 1920, h: 1080 };
  if (frame === "classic") return { w: 1440, h: 1080 };
  return { w: 1080, h: 1920 };
}

/** Usable text width on a 1080 frame, clear of the right rail. */
export const WIDTH = 940;
export const SHADOW = "0 2px 4px rgba(0,0,0,0.55), 0 8px 26px rgba(0,0,0,0.45)";
/** The edit is 16:9. */
const ASPECT = 16 / 9;

/**
 * Where the picture sits and how the 16:9 edit fills it. Tall (the default) is
 * a 4:5 picture, the size a Reel fills on a phone, held on the speaker; card is
 * a rounded square on the speaker; crop fills the whole frame; letterbox keeps
 * the whole 16:9 shot on black. A wide shot or split screen, whose faces would
 * not fit a crop, is always shown whole: cropping its centre showed half of
 * each person and the divider between them.
 */
export function place(frame: Frame, seg: Segment | undefined, override?: Box): { box: Box; video: { left: number; top?: number; width: number; height: number }; faceX: number } {
  const faceX = seg?.kind === "crop" ? seg.x : 0.5;
  const hold = (boxW: number, boxH: number) => {
    // A box wider than 16:9 is filled by width instead, losing a little top and bottom.
    if (boxW / boxH > ASPECT) return { left: 0, top: Math.round((boxH - boxW / ASPECT) * 0.35), width: boxW, height: boxW / ASPECT };
    const width = boxH * ASPECT;
    return { left: Math.min(0, Math.max(boxW - width, boxW / 2 - faceX * width)), width, height: boxH };
  };
  // The whole shot inside a box, on black.
  const whole = (boxW: number, boxH: number) => {
    const width = Math.min(boxW, boxH * ASPECT);
    return { left: (boxW - width) / 2, top: (boxH - width / ASPECT) / 2, width, height: width / ASPECT };
  };
  const wide = seg?.kind === "fit";
  const at = (left: number, top: number, width: number, height: number, radius = 0) => {
    const box = { left, top, width, height, radius };
    return { box, video: wide ? whole(width, height) : hold(width, height), faceX };
  };
  // A page format measured from its reference sets its own box.
  if (override) return at(override.left, override.top, override.width, override.height, override.radius);
  if (frame === "photo") return at(0, 600, 1080, 756);
  if (frame === "square") return at(0, 500, 1080, 1080);
  if (frame === "framed") return at(0, 390, 1080, 1350);
  if (frame === "classic") return at(0, 0, 1440, 1080);
  if (frame === "inset") return { box: { left: 60, top: 156, width: 1800, height: 872, radius: 28 }, video: hold(1800, 872), faceX };
  if (frame === "wide") return { box: { left: 0, top: 0, width: 1920, height: 1080, radius: 0 }, video: { left: 0, width: 1920, height: 1080 }, faceX };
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
export function captionTop(frame: Frame, seg: Segment | undefined, override?: Box): number {
  const { box } = place(frame, seg, override);
  // The page formats' bands are short: captions sit low on the picture, as on the pages they follow.
  if (frame === "photo" || frame === "square") return box.top + box.height - 150;
  if (frame === "wide" || frame === "classic") return Math.round(box.height * 0.68);
  if (frame === "inset") return box.top + box.height - 90;
  if (frame === "letterbox" || frame === "blur" || seg?.kind === "fit") return box.top + box.height + 48;
  const chin = box.top + (seg?.y ?? 0.55) * box.height;
  return Math.round(Math.min(box.top + box.height - 250, Math.max(chin + 60, box.top + box.height * 0.55)));
}

/** Where the story graphics sit: in the space above the picture, or high on it when the picture fills the frame. */
export const GRAPHIC_Y: Record<Frame, number> = { tall: 150, card: 215, letterbox: 545, crop: 300, blur: 545, photo: 450, square: 360, framed: 230, wide: 140, classic: 140, inset: 80 };
/** Where a persistent title sits: in the band above the picture, clear of the top 14% that Instagram's own UI covers. */
export const TITLE_Y: Record<Frame, number> = { tall: 205, card: 280, letterbox: 360, crop: 330, blur: 360, photo: 480, square: 400, framed: 300, wide: 90, classic: 90, inset: 84 };

/**
 * The speaker's head in the frame: centre and a radius that takes in the hair,
 * for graphics that sit around him. None on a wide shot or in a letterbox,
 * where there is no single head to work around.
 * ponytail: head size is a fixed share of the picture (faces only store their chin); store the face height if graphics sit off.
 */
export function head(frame: Frame, seg: Segment | undefined): { cx: number; cy: number; r: number } | undefined {
  if (!["tall", "card", "crop"].includes(frame) || seg?.kind !== "crop") return undefined;
  const { box, video } = place(frame, seg);
  const r = Math.round(box.height * 0.2);
  return { cx: box.left + video.left + seg.x * video.width, cy: box.top + (seg.y ?? 0.55) * box.height - r * 1.05, r };
}
