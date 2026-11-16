/**
 * Where things sit in a 1080×1920 reel, shared by the Remotion render and the
 * HyperFrames preview so both place the picture, captions and graphics alike.
 */
import type { Segment } from "./types.ts";

export type Frame = "tall" | "letterbox" | "card" | "crop";
export type Box = { left: number; top: number; width: number; height: number; radius: number };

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
export function place(frame: Frame, seg: Segment | undefined): { box: Box; video: { left: number; width: number; height: number }; faceX: number } {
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
export function captionTop(frame: Frame, seg: Segment | undefined): number {
  const { box } = place(frame, seg);
  if (frame === "letterbox" || seg?.kind === "fit") return box.top + box.height + 48;
  const chin = box.top + (seg?.y ?? 0.55) * box.height;
  return Math.round(Math.min(box.top + box.height - 250, Math.max(chin + 60, box.top + box.height * 0.55)));
}

/** Where the story graphics sit: in the space above the picture, or high on it when the picture fills the frame. */
export const GRAPHIC_Y: Record<Frame, number> = { tall: 150, card: 215, letterbox: 470, crop: 300 };

/** Icons drawn as single strokes (24×24), so they can draw themselves on. */
export const ICON_PATHS: Record<string, string[]> = {
  heart: ["M12 21s-7-4.5-9.5-9A5.5 5.5 0 0 1 12 6a5.5 5.5 0 0 1 9.5 6C19 16.5 12 21 12 21z"],
  clock: ["M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z", "M12 7v5l3 2"],
  coin: ["M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z", "M14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.5 0-2.5.8-2.5 2s1 1.6 2.5 2 2.5.8 2.5 2-1 2-2.5 2c-1 0-2-.5-2.5-1.5", "M12 6.5v1.5", "M12 16v1.5"],
  shield: ["M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"],
  trend: ["M3 17l6-6 4 4 8-8", "M15 7h6v6"],
  scale: ["M12 4v16", "M7 20h10", "M5 7h14", "M5 7l-3 6a3 3 0 0 0 6 0z", "M19 7l-3 6a3 3 0 0 0 6 0z"],
  people: ["M9 11a3.5 3.5 0 1 0 0-7a3.5 3.5 0 1 0 0 7z", "M2.5 20c.5-3.5 3.3-6 6.5-6s6 2.5 6.5 6", "M16 4.5a3.5 3.5 0 0 1 0 6.5", "M18 14c2 .8 3.3 2.9 3.5 6"],
  warning: ["M12 3l9.5 17h-19z", "M12 10v4.5", "M12 17.5v.5"],
  calendar: ["M4 6h16v14H4z", "M4 10h16", "M8 3v5", "M16 3v5"],
  home: ["M3 11l9-7 9 7", "M5 10v10h14V10", "M10 20v-6h4v6"],
};
