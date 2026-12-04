/**
 * Formats 31–57: page looks rebuilt from 27 reference reels the team picked
 * (FORMATS.md lists each one's source). Each keeps its reference's layout,
 * caption type, title treatment and grade; pages whose reference had no title
 * get one in their own fonts, since every reel carries a title. Not copied: the pages' logos,
 * handles and end cards, their B-roll cut-aways (the edit has none to give),
 * and name tags (a clip names no speaker).
 */
import type { Tier } from "../remotion/styles.ts";
import { FONTS as f, PAIR as F, PALETTE as C } from "../remotion/styles.ts";
import type { FormatDef } from "./formats.ts";
import type { Box } from "./look.ts";

/** How a format's captions show beyond their style: where, how they appear, and on what. */
export type CaptionLook = {
  /** Top of the caption block in canvas pixels; the frame's own spot when absent. */
  y?: number;
  /** Centre x of the block (with a left-aligned style, its left edge); the canvas centre when absent. */
  x?: number;
  /**
   * word: each word as it is said; line: the whole line fades in; cut: the whole line, no animation;
   * type: each word typed on left to right as it is said; grey: each word fades in from grey;
   * karaoke: the line shows dim and lights up word by word; highlight: the line shows white and the
   * phrase being said takes the block's colour (`cycle`) and grows; blur: the line cuts in, and each keyword stays hidden
   * until it is said, then blurs in from grey (opacity .25 → 1, blur 10 → 0, grey → its colour, 14 px rise, 0.2 s).
   */
  reveal?: "word" | "line" | "cut" | "type" | "grey" | "karaoke" | "highlight" | "blur";
  /** Join a chunk's short phrases into subtitle lines of up to this many words. */
  join?: number;
  /** All words on one row, keywords in their tier inline (the default when `join` is set). */
  inline?: boolean;
  /** Split an inline block over this many rows. */
  rows?: number;
  /** Colours for the non-keyword words of each row, in turn. */
  rowColors?: string[];
  /** A line with any keyword is set wholly in the keyword tier: emphasis phrases, not single words. */
  phrase?: boolean;
  /** The caption fonts, in place of the style's: the primary font for the words, the secondary for keywords. */
  lead?: Tier;
  punch?: Tier;
  /** The tier for lines with no keyword, when the page sets those apart (a third font). */
  plain?: Tier;
  /** How keywords come in, over the line's own reveal. track: letters close up from wide spacing. */
  punchIn?: "type" | "wipe" | "brighten" | "track";
  /** Lines with a keyword sit here instead (centre x, top y), beside the speaker. */
  punchAt?: { x: number; y: number };
  /** On a landscape design: in the reel's band below the picture, `y` in reel-canvas pixels. */
  band?: boolean;
  /** A box behind each caption row (a CSS colour). */
  box?: string;
  /** A box behind the keyword row (a CSS colour), optionally a fixed [width, height]. */
  punchBox?: string;
  punchBoxSize?: [number, number];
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
  align: "center" | "right" | "left";
  /** The title stays up for the whole reel (a title bar), and the captions start at once. */
  hold?: boolean;
  /** A box behind the title (a CSS colour). */
  box?: string;
  /** Wrap within this width, lines balanced; with `fit`, shrink each tier to one line within it. */
  maxW?: number;
  fit?: boolean;
  /** Line height of a wrapped title. */
  lh?: number;
  /** Right margin of a right-aligned title; left margin of a left-aligned one. */
  margin?: number;
  /** On a landscape design: in the reel's band above the picture, `y` in reel-canvas pixels (the design's width by 16:9 of it). */
  band?: boolean;
};

export type PageLook = { captions: CaptionLook | "none"; title?: TitleLook; bg?: string; box?: Box };

const t = (family: string, weight: number, size: number, color: string, more: Partial<Tier> = {}): Tier => ({ family: family.includes('"') ? family : `"${family}"`, weight, size, upper: false, color, ...more });
const caps = { upper: true };
const flat = { shadow: "none" };
/** A two-tier title stacked at the top of a full-frame picture, clear of faces and of the captions below. */
const top = (lead: Tier, punch: Tier, y = 300): TitleLook => ({ lead, punch, stack: true, y, align: "center", maxW: 960, fit: true });
/** The same in the band above a landscape design, once it sits in the reel. */
const above = (lead: Tier, punch: Tier, y: number, maxW: number): TitleLook => ({ lead, punch, stack: true, y, align: "center", maxW, fit: true, band: true });
const P = (name: string, frame: FormatDef["frame"], style: FormatDef["style"], grade: FormatDef["grade"], title: FormatDef["title"], music: FormatDef["music"], look: PageLook): FormatDef =>
  ({ name, frame, style, grade, accent: "white", title, titleStyle: "plain", punchAccent: false, density: "none", progress: false, music, look });
const box = (left: number, top: number, width: number, height: number, radius = 0): Box => ({ left, top, width, height, radius });
const times = '"Tinos", "Times New Roman"';
const band = box(16, 579, 1048, 762, 27);
const shade = { shadow: "0 2px 8px rgba(0,0,0,0.55)" };

export const PAGES: Record<number, FormatDef> = {
  // figuringout.co: photo band on black, condensed white title above, small yellow caps on the picture.
  31: P("prediction", "photo", "prediction", "none", "claim", 0, { box: band, captions: { y: 1234, inline: true, reveal: "cut" }, title: { lead: t(f.anton, 400, 61, "#FFFFFF", { ...caps, ...flat }), stack: false, y: 500, align: "center", maxW: 760, lh: 1.2 } }),
  32: P("townhall", "wide", "townhall", "none", "callout", 1, {
    captions: { y: 735, inline: true, reveal: "cut", phrase: true, punchIn: "track" },
    // The reference's white lower-third, moved to the band above the picture.
    title: { lead: t(f.montserrat, 800, 84, "#111111", caps), stack: false, y: 960, align: "center", box: "#FFFFFF", maxW: 1700, lh: 1.15, band: true },
  }),
  33: P("glow", "tall", "neon", "none", "question", 2, {
    captions: { y: 1325, reveal: "grey", punchIn: "brighten" },
    title: top(t(f.bricolage, 600, 50, "#FFFFFF", { titleCase: true, tracking: -0.01, shadow: "0 2px 6px rgba(0,0,0,0.45)" }), t(f.bricolage, 600, 92, "#F9FC0E", { titleCase: true, tracking: -0.02, shadow: "0 0 18px rgba(249,252,14,0.45), 0 0 40px rgba(249,252,14,0.18)" }), 200),
  }),
  34: P("coach", "wide", "coach", "none", "claim", 0, {
    captions: { y: 700, inline: true, reveal: "cut" },
    title: above(t(f.bebas, 400, 112, "#FFFFFF", { ...caps, shadow: "3px 3px 2px rgba(0,0,0,0.55)" }), t(f.bebas, 400, 176, "#FFFFFF", { ...caps, shadow: "3px 3px 2px rgba(0,0,0,0.55)" }), 900, 1720),
  }),
  35: P("verdict", "letterbox", "verdict", "none", "warning", 1, {
    box: box(0, 700, 1080, 608),
    captions: { y: 1078, reveal: "cut", punchBox: "#DF0000", punchIn: "wipe" },
    title: { lead: t(f.anton, 400, 77, "#CF0000", { ...caps, ...flat }), stack: false, y: 596, align: "center" },
  }),
  36: P("golden", "photo", "golden", "none", "question", 2, {
    box: band,
    captions: { y: 1236, inline: true, reveal: "cut", phrase: true, punchAt: { x: 400, y: 940 }, punchIn: "type" },
    title: { lead: t(f.bebas, 400, 75, "#DBEC02", { ...caps, ...flat }), stack: false, y: 537, align: "center", maxW: 980, fit: true },
  }),
  37: P("needs", "photo", "needs", "none", "number", 0, {
    box: box(0, 600, 1080, 825),
    captions: { y: 1290, inline: true, reveal: "cut" },
    title: { lead: t(f.robotoCondensed, 900, 70, "#FFFFFF", { ...caps, ...flat }), stack: false, y: 531, align: "center", maxW: 680, lh: 0.86 },
  }),
  38: P("duo", "wide", "duo", "none", "warning", 1, {
    captions: { y: 560, inline: true, reveal: "cut" },
    title: above(t(f.bebas, 400, 124, "#FFFFFF", { ...caps, shadow: "0 3px 6px rgba(0,0,0,0.5)" }), t(f.playfair, 700, 118, "#FDEB00", { shadow: "0 0 16px rgba(255,170,0,0.5)" }), 900, 1720),
  }),
  39: P("fomo", "crop", "fomo", "none", "claim", 2, {
    captions: { y: 1110, inline: true, reveal: "cut" },
    title: { lead: t(F.europa, 700, 46, "#141414", caps), punch: t(F.autography, 400, 104, C.red), stack: false, y: 1395, align: "center", box: C.cream, maxW: 963, fit: true },
  }),
  // Subtitles in the reel's band below the picture, where nothing covers them.
  40: P("studio", "wide", "studio", "none", "callout", 0, {
    captions: { y: 2330, join: 3, reveal: "cut", band: true },
    title: above(t(F.sf, 700, 84, C.cream, { ...caps, ...shade }), t(F.palisade, 400, 160, C.yellow, shade), 900, 1720),
  }),
  41: P("film", "classic", "film", "warm", "question", 1, {
    title: above(t(times, 400, 84, "#FFFDF7", { italic: true, ...flat }), t(`"Krisha", "${f.anton}"`, 400, 124, "#FBF30A", { ...caps, ...flat }), 540, 1300),
    captions: { x: 500, y: 465, join: 5, inline: false, reveal: "type", plain: t('"Noteworthy Light", "Noteworthy", "Kalam"', 300, 50, "#F0F031", { squeeze: 0.82, ...flat }) },
  }),
  42: P("whisper", "crop", "whisper", "none", "claim", 2, {
    captions: { y: 1320, join: 4, reveal: "word" },
    title: top(t(F.inter, 800, 54, C.cream, { tracking: -0.03, ...shade }), t(F.priestacy, 400, 124, C.tan, shade)),
  }),
  43: P("letters", "crop", "letters", "none", "warning", 0, {
    captions: { y: 1010, join: 5, reveal: "line" },
    title: top(t(times, 400, 56, "#FBFBFA", { tracking: 0.035, shadow: "0 1px 4px rgba(0,0,0,0.5)" }), t(f.pinyon, 400, 112, "#FFFFFF", { shadow: "0 1px 4px rgba(0,0,0,0.5)" })),
  }),
  44: P("reflect", "wide", "coach", "sepia", "question", 1, {
    captions: { x: 1300, y: 790, join: 4, reveal: "word", lead: t(F.clausten, 400, 104, C.cream, shade), punch: t(F.autography, 400, 200, C.yellow, shade) },
    title: { lead: t(F.clausten, 400, 96, C.cream, shade), punch: t(F.autography, 400, 220, C.yellow, shade), stack: true, y: 840, align: "right", margin: 120 },
  }),
  // Two colours only: cream, and yellow for the keywords and the phrase being said.
  45: P("books", "crop", "books", "none", "number", 2, {
    title: top(t(F.europa, 700, 54, C.cream, { ...caps, stroke: 4, shadow: "0 4px 6px rgba(0,0,0,0.6)" }), t(F.roundhand, 700, 96, C.yellow, { shadow: "0 4px 6px rgba(0,0,0,0.6)" })),
    captions: { y: 1332, join: 4, rows: 2, reveal: "highlight", cycle: [C.yellow] },
  }),
  46: P("revenge", "crop", "revenge", "none", "callout", 0, {
    captions: { y: 1130, join: 4, rows: 2, rowColors: [C.orange, C.cream], reveal: "word" },
    title: top(t(F.poppins, 600, 56, C.cream, shade), t(F.palisade, 400, 104, C.orange, shade)),
  }),
  47: P("verse", "framed", "cinema", "none", "claim", 1, {
    box: box(0, 376, 1080, 1340),
    captions: { y: 1760, join: 4, reveal: "word", lead: t(F.poppins, 600, 46, C.cream, caps), punch: t(F.autography, 400, 120, C.tan) },
    title: { lead: t(F.poppins, 600, 46, C.cream, caps), punch: t(F.autography, 400, 150, C.tan), stack: false, y: 310, align: "center", maxW: 1000, lh: 1.05 },
  }),
  48: P("signs", "square", "cinema", "mono", "number", 2, {
    box: box(0, 513, 1080, 1080),
    captions: { y: 1650, join: 4, reveal: "word", lead: t(F.inter, 600, 50, C.cream, flat), punch: t(F.palisade, 400, 110, C.orange, flat) },
    title: { lead: t(F.inter, 600, 52, C.cream, flat), punch: t(F.palisade, 400, 150, C.orange, flat), stack: true, y: 400, align: "center", maxW: 1000, fit: true },
  }),
  49: P("evolve", "framed", "cinema", "moody", "question", 0, {
    box: box(0, 366, 1080, 1287),
    captions: { y: 1320, join: 4, reveal: "word", lead: t(F.inter, 900, 50, C.cream, { ...caps, tracking: -0.04, ...shade }), punch: t(F.roundhand, 700, 96, C.yellow, shade) },
    title: { lead: t(F.inter, 900, 52, C.cream, { ...caps, tracking: -0.04, ...shade }), punch: t(F.roundhand, 700, 120, C.yellow, shade), stack: true, y: 1352, align: "center", maxW: 1000, fit: true },
  }),
  50: P("grow", "crop", "cinema", "mono", "warning", 1, {
    captions: { y: 1340, join: 4, reveal: "word", lead: t(F.europa, 700, 56, C.cream, { ...caps, ...shade }), punch: t(F.priestacy, 400, 120, C.orange, shade) },
    title: { lead: t(F.priestacy, 400, 140, C.cream, flat), punch: t(F.europa, 700, 120, C.orange, { ...caps, ...flat }), stack: true, y: 1430, align: "center", maxW: 1000, fit: true, lh: 1.3 },
  }),
  51: P("screen", "crop", "screen", "none", "question", 2, {
    captions: { y: 1100, reveal: "cut" },
    title: top(t(f.inter, 800, 58, "#EFE6E0", { tracking: -0.05, shadow: "0 2px 6px rgba(0,0,0,0.45)" }), t(f.playfairItalic, 500, 100, "#EFE6E0", { italic: true, shadow: "0 2px 6px rgba(0,0,0,0.45)" })),
  }),
  // Centred, in the reel's band below the picture, clear of the speaker's face.
  52: P("values", "classic", "values", "none", "warning", 0, {
    captions: { y: 1880, reveal: "type", band: true },
    title: above(t(F.sf, 700, 76, C.cream, shade), t(F.autography, 400, 150, C.orange, shade), 540, 1300),
  }),
  53: P("notes", "crop", "notes", "none", "claim", 1, {
    captions: { y: 1226, join: 6, reveal: "line" },
    title: top(t(F.clausten, 400, 56, C.cream, shade), t(F.priestacy, 400, 112, C.yellow, shade)),
  }),
  54: P("diary", "crop", "diary", "none", "question", 2, {
    captions: { y: 1323, join: 5, reveal: "cut" },
    title: top(t(F.clausten, 400, 58, C.cream, shade), t(F.roundhand, 700, 100, C.burnt, shade)),
  }),
  55: P("drive", "inset", "drive", "none", "callout", 0, {
    bg: "#010C05",
    box: box(62, 152, 1803, 879, 45),
    captions: { y: 963, reveal: "cut", phrase: true, box: "#010C05" },
    // Above the card as on the reference, in the reel's band so it reads at phone size.
    title: { lead: t(times, 400, 100, "#FFFFFF", { ...caps, ...flat }), punch: t(times, 400, 100, "#F5212A", { ...caps, ...flat }), stack: false, y: 980, align: "center", maxW: 1700, lh: 1.12, band: true },
  }),
  56: P("mastermind", "crop", "mastermind", "none", "number", 1, {
    title: top(t(F.sf, 600, 48, C.cream, shade), t(F.priestacy, 400, 112, C.tan, shade)),
    captions: { y: 1168, reveal: "word", punchBox: C.red, punchBoxSize: [680, 124], punchIn: "wipe" },
  }),
  // The GOAT ad layout (the goat-ad-editor skill, measured from the team's own ad B3846): a black canvas, a bold
  // title bar held for the whole reel with its closing words in red, the picture in a 1080×832 window below it,
  // and every caption centred in the black under the window: small SF Pro Light lines that cut in, keywords in big
  // SF Pro Bold that blur in from grey as they are said. Nothing is ever drawn on the picture.
  57: P("goatad", "framed", "goatad", "none", "question", 0, {
    box: box(0, 547, 1080, 832),
    captions: { y: 1388, reveal: "blur" },
    title: { lead: t(F.sf, 700, 51, "#FFFFFF", { tracking: -0.01, ...flat }), punch: t(F.sf, 700, 51, "#C30102", { tracking: -0.01, ...flat }), stack: false, y: 506, align: "left", margin: 67, maxW: 946, fit: true, hold: true },
  }),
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
