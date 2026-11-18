/**
 * Formats 31–56: page looks rebuilt from 26 reference reels the team picked
 * (FORMATS.md lists each one's source). Each keeps its reference's layout,
 * caption type, title treatment and grade. Not copied: the pages' logos,
 * handles and end cards, their B-roll cut-aways (the edit has none to give),
 * and name tags (a clip names no speaker).
 */
import type { Tier } from "../remotion/styles.ts";
import { FONTS as f } from "../remotion/styles.ts";
import type { FormatDef } from "./formats.ts";

/** How a format's captions show beyond their style: where, how they appear, and on what. */
export type CaptionLook = {
  /** Top of the caption block in canvas pixels; the frame's own spot when absent. */
  y?: number;
  /** word: each word as it is said; line: the whole line at once, as subtitles; karaoke: the line shows dim and lights up word by word. */
  reveal?: "word" | "line" | "karaoke";
  /** Join a chunk's short phrases into subtitle lines of up to this many words, on one row. */
  join?: number;
  /** Each phrase on one row, keywords in their tier inline, as the reference pages set a single line (implied by `join`). */
  inline?: boolean;
  /** A box behind each caption row (a CSS colour). */
  box?: string;
  /** A box behind the keyword tier (a CSS colour). */
  punchBox?: string;
  /** Keyword colours taken in turn, one per line. */
  cycle?: string[];
};

/** A title in two tiers: `*words*` in it take the punch tier; with no marks, the last two words do. */
export type TitleLook = {
  lead: Tier;
  /** Absent: one tier for the whole title. */
  punch?: Tier;
  /** Tiers on their own lines (small over big), or in one run. */
  stack: boolean;
  /** Centre of the title block in canvas pixels. */
  y: number;
  align: "center" | "right";
  /** A box behind the title (a CSS colour). */
  box?: string;
  /** Seconds it stays; the whole reel when absent (a lower-third that leaves). */
  until?: number;
};

export type PageLook = { captions: CaptionLook | "none"; title?: TitleLook; bg?: string };

const t = (family: string, weight: number, size: number, color: string, more: Partial<Tier> = {}): Tier => ({ family: `"${family}"`, weight, size, upper: false, color, ...more });
const caps = { upper: true };
const P = (name: string, frame: FormatDef["frame"], style: FormatDef["style"], grade: FormatDef["grade"], title: FormatDef["title"], music: FormatDef["music"], look: PageLook): FormatDef =>
  ({ name, frame, style, grade, accent: "white", title, titleStyle: "plain", punchAccent: false, density: "none", progress: false, music, look });

export const PAGES: Record<number, FormatDef> = {
  // figuringout.co: photo band on black, condensed white title above, small yellow caps on the picture.
  31: P("prediction", "photo", "prediction", "none", "claim", 0, { captions: { y: 1262, inline: true }, title: { lead: t(f.anton, 400, 58, "#FFFFFF", caps), stack: false, y: 488, align: "center" } }),
  32: P("townhall", "wide", "townhall", "none", "callout", 1, { captions: { y: 735, inline: true }, title: { lead: t(f.montserrat, 800, 26, "#111111", caps), stack: false, y: 880, align: "center", box: "#FFFFFF", until: 6 } }),
  33: P("glow", "crop", "neon", "none", "none", 2, { captions: { reveal: "karaoke" } }),
  34: P("coach", "wide", "coach", "none", "none", 0, { captions: { y: 730, inline: true } }),
  35: P("verdict", "letterbox", "verdict", "none", "warning", 1, { captions: { y: 1105, inline: true }, title: { lead: t(f.anton, 400, 60, "#D42A20", caps), stack: false, y: 592, align: "center" } }),
  36: P("golden", "photo", "golden", "none", "question", 2, { captions: { y: 1262, inline: true }, title: { lead: t(f.anton, 400, 56, "#E4F542", caps), stack: false, y: 540, align: "center" } }),
  37: P("needs", "photo", "needs", "none", "number", 0, { captions: { y: 1290, inline: true }, title: { lead: t(f.archivo, 400, 50, "#FFFFFF", caps), stack: false, y: 520, align: "center" } }),
  38: P("duo", "wide", "duo", "none", "none", 1, { captions: { y: 640 } }),
  39: P("fomo", "crop", "fomo", "none", "claim", 2, {
    captions: { y: 1270, inline: true },
    title: { lead: t(f.montserrat, 800, 34, "#111111", caps), punch: t(f.montserrat, 800, 34, "#D7261E", caps), stack: false, y: 1400, align: "center", box: "#FFFFFF" },
  }),
  40: P("studio", "wide", "studio", "none", "none", 0, { captions: { y: 625, inline: true } }),
  // Kennet Alphy's own pages and fan pages.
  41: P("film", "classic", "film", "warm", "none", 1, { captions: { y: 640 } }),
  42: P("whisper", "crop", "whisper", "none", "none", 2, { captions: { y: 1320, join: 4 } }),
  43: P("letters", "crop", "letters", "none", "none", 0, { captions: { y: 1085, join: 5, reveal: "line" } }),
  44: P("reflect", "wide", "coach", "sepia", "question", 1, {
    captions: "none",
    title: { lead: t(f.alexBrush, 400, 100, "#EFE2C4"), punch: t(f.oswald, 700, 104, "#C8792C", caps), stack: true, y: 850, align: "right" },
  }),
  45: P("books", "crop", "books", "none", "none", 2, { captions: { y: 1330, cycle: ["#33E05A", "#FF7A6E", "#FF8A1F", "#FFD21F"] } }),
  46: P("revenge", "crop", "revenge", "none", "none", 0, { captions: { y: 1100 } }),
  47: P("verse", "framed", "cinema", "none", "claim", 1, {
    captions: "none",
    title: { lead: t(f.montserrat, 700, 36, "#FFFFFF", caps), punch: t(f.playfairItalic, 600, 38, "#FFFFFF", { ...caps, italic: true }), stack: false, y: 335, align: "center" },
  }),
  48: P("signs", "square", "cinema", "mono", "number", 2, {
    captions: "none",
    title: { lead: t(f.montserrat, 500, 44, "#FFFFFF"), punch: t(f.bodoni, 900, 96, "#D8231F", caps), stack: true, y: 410, align: "center" },
  }),
  49: P("evolve", "framed", "cinema", "moody", "question", 0, {
    captions: "none",
    title: { lead: t(f.montserrat, 900, 40, "#FFFFFF", caps), punch: t(f.pinyon, 400, 92, "#E7CF1E"), stack: true, y: 1330, align: "center" },
  }),
  50: P("grow", "crop", "cinema", "mono", "warning", 1, {
    captions: "none",
    title: { lead: t(f.alexBrush, 400, 96, "#F5C218"), punch: t(f.montserrat, 900, 104, "#F5C218", caps), stack: true, y: 1440, align: "center" },
  }),
  51: P("screen", "crop", "cinema", "none", "none", 2, { captions: {} }),
  52: P("values", "classic", "values", "none", "none", 0, { captions: { y: 560 } }),
  53: P("notes", "crop", "notes", "none", "none", 1, { captions: { y: 1235, join: 6, reveal: "line" } }),
  54: P("diary", "crop", "diary", "none", "none", 2, { captions: { y: 1335, join: 5, reveal: "line" } }),
  55: P("drive", "inset", "drive", "none", "callout", 0, {
    bg: "#0D1B14",
    captions: { y: 942, join: 7, reveal: "line", box: "rgba(0,0,0,0.88)" },
    title: { lead: t(f.playfair, 500, 58, "#FFFFFF", caps), punch: t(f.playfair, 500, 58, "#E0262B", caps), stack: false, y: 84, align: "center" },
  }),
  56: P("mastermind", "crop", "mastermind", "none", "none", 1, { captions: { y: 1240, punchBox: "#C8102E" } }),
};

/** A title's words split into its tiers: the `*marked*` run, or the last two words when nothing is marked. */
export function titleTiers(text: string): { w: string; punch: boolean }[] {
  if (text.includes("*")) {
    let on = false;
    return text.split(/\s+/).filter(Boolean).map((raw) => {
      if (raw.startsWith("*")) on = true;
      const out = { w: raw.replace(/\*/g, ""), punch: on };
      if (raw.slice(1).includes("*") || raw === "*") on = false;
      return out;
    }).filter((x) => x.w);
  }
  const words = text.split(/\s+/).filter(Boolean);
  return words.map((w, i) => ({ w, punch: i >= words.length - 2 }));
}
