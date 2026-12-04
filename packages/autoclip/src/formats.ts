/**
 * Formats: numbered looks, one per Instagram page. A page always posts in its
 * own format, so the same clip can go out on many pages without reading as the
 * same video. The edit, the words and their timing stay the same; a format
 * fixes the layout, the caption fonts (always from the style bank), the colour
 * grade, the accent, the title (every format has one: which wording, which treatment), the keyword
 * colour, how many of the clip's graphics it keeps, a progress bar, and which
 * of the clip's tracks plays. Claude writes the parts only it can judge once
 * per clip in captions.json (`titles` by angle, `bgmAlts`); the format picks.
 */
import { z } from "zod";
import { ACCENTS, Graphic, type Accent } from "./bank.ts";
import { STYLES, type Style } from "../remotion/styles.ts";
import { PAGES, type PageLook } from "./pages.ts";

export const FRAMES = ["tall", "letterbox", "card", "crop", "blur", "photo", "square", "framed", "wide", "classic", "inset"] as const;
export type Frame = (typeof FRAMES)[number];
export const ENERGIES = ["low", "mid", "high"] as const;
/** Colour treatments for the whole picture. */
export const GRADES = ["none", "mono", "warm", "cool", "moody", "sepia"] as const;
export type Grade = (typeof GRADES)[number];
/**
 * The hooks a clip's titles are written in; each format shows one, so pages differ in what they say, not only in look.
 * Titles are scroll-stoppers, never a line the speaker says: a curiosity question, a contrarian claim, a number,
 * a call-out to the viewer, a warning.
 */
export const ANGLES = ["question", "claim", "number", "callout", "warning"] as const;
export type Angle = (typeof ANGLES)[number];
/** How a title is drawn: white text, a white box, or a pill in the accent colour. */
export const TITLE_STYLES = ["plain", "box", "pill"] as const;
export type TitleStyle = (typeof TITLE_STYLES)[number];

type Density = "none" | "light" | "full";
export type FormatDef = {
  name: string; frame: Frame; style: Style; grade: Grade; accent: Accent;
  /** Every format shows a title: which wording of the clip's gist, and how it is drawn. */
  title: Angle; titleStyle: TitleStyle;
  /** Keywords in the accent colour instead of the style's own. */
  punchAccent: boolean;
  /** How many of the clip's graphics it keeps: none, the first, or all. */
  density: Density;
  /** A thin accent line across the top of the picture that fills as the reel plays. */
  progress: boolean;
  /** Which of the clip's tracks: 0 its `bgm`, 1 and 2 its `bgmAlts`. */
  music: 0 | 1 | 2;
  /** The page formats' (31–57) own caption and title treatment. */
  look?: PageLook;
};

const F = (name: string, frame: Frame, style: Style, grade: Grade, accent: Accent, title: Angle, titleStyle: TitleStyle, punchAccent: boolean, density: Density, progress: boolean, music: 0 | 1 | 2): FormatDef =>
  ({ name, frame, style, grade, accent, title, titleStyle, punchAccent, density, progress, music });

/**
 * The formats. No two share fonts, layout and grade, and neighbours differ in
 * title angle and track, so pages posting one clip stay distinct. 1–30 are
 * built from the style bank; 31–57 rebuild reference pages (src/pages.ts).
 */
export const FORMATS: Record<number, FormatDef> = {
  1: F("clean", "tall", "minimal", "none", "lime", "claim", "plain", false, "light", false, 0),
  2: F("pulse", "crop", "kinetic", "moody", "amber", "warning", "pill", true, "full", true, 1),
  3: F("headline", "tall", "kinetic", "none", "coral", "question", "box", false, "light", false, 2),
  4: F("paper", "card", "clausten", "warm", "white", "warning", "plain", false, "light", false, 0),
  5: F("cinema", "letterbox", "noteworthy", "moody", "amber", "claim", "plain", false, "none", false, 1),
  6: F("noir", "crop", "gunterz", "mono", "amber", "number", "box", false, "light", false, 2),
  7: F("soft", "tall", "kindavenue", "warm", "coral", "callout", "plain", false, "light", false, 0),
  8: F("fire", "tall", "bebas", "moody", "amber", "question", "plain", false, "full", true, 1),
  9: F("signature", "card", "autography", "cool", "white", "claim", "pill", false, "light", false, 2),
  10: F("spotlight", "crop", "minimal", "moody", "cyan", "warning", "pill", true, "full", false, 0),
  11: F("editorial", "letterbox", "clausten", "cool", "cyan", "question", "plain", false, "light", false, 1),
  12: F("bold", "crop", "kinetic", "cool", "violet", "number", "pill", true, "light", false, 2),
  13: F("monocard", "card", "minimal", "mono", "white", "warning", "box", false, "none", false, 0),
  14: F("blurfit", "blur", "bebas", "none", "coral", "question", "plain", false, "light", false, 1),
  15: F("teal", "tall", "noteworthy", "cool", "cyan", "number", "box", false, "light", true, 2),
  16: F("gold", "tall", "gunterz", "warm", "amber", "claim", "plain", false, "full", false, 0),
  17: F("night", "blur", "kinetic", "moody", "violet", "warning", "box", true, "light", true, 1),
  18: F("quiet", "letterbox", "minimal", "none", "white", "callout", "plain", false, "none", false, 2),
  19: F("ember", "card", "bebas", "warm", "coral", "number", "pill", false, "light", false, 0),
  20: F("frost", "crop", "clausten", "cool", "white", "callout", "box", false, "light", false, 1),
  21: F("ink", "tall", "autography", "mono", "white", "warning", "plain", false, "none", false, 2),
  22: F("neon", "crop", "gunterz", "moody", "lime", "question", "plain", true, "full", true, 0),
  23: F("velvet", "card", "kindavenue", "moody", "violet", "callout", "plain", false, "light", false, 1),
  24: F("daylight", "blur", "noteworthy", "warm", "amber", "claim", "box", false, "light", false, 2),
  25: F("press", "letterbox", "kinetic", "mono", "white", "question", "box", false, "light", false, 0),
  26: F("cream", "tall", "clausten", "none", "amber", "callout", "box", false, "light", true, 1),
  27: F("script", "crop", "autography", "warm", "coral", "question", "pill", false, "light", false, 2),
  28: F("halo", "blur", "kindavenue", "cool", "cyan", "warning", "plain", false, "full", false, 0),
  29: F("storm", "letterbox", "gunterz", "cool", "cyan", "number", "plain", false, "full", false, 1),
  30: F("clay", "card", "noteworthy", "moody", "amber", "claim", "pill", true, "light", true, 2),
  ...PAGES,
};

/** The folder a format's reels go in: F03-headline. */
export const formatDir = (n: number) => `F${String(n).padStart(2, "0")}-${FORMATS[n].name}`;

/** "1,2,3-5,8" → [1, 2, 3, 4, 5, 8]; "all" → every format. */
export function parseFormats(list: string): number[] {
  if (list.trim() === "all") return Object.keys(FORMATS).map(Number);
  const out = list.split(",").flatMap((part) => {
    const [a, b] = part.trim().split("-").map(Number);
    return b ? Array.from({ length: b - a + 1 }, (_, k) => a + k) : [a];
  });
  const bad = out.filter((n) => !FORMATS[n]);
  if (bad.length) throw new Error(`no format ${bad.join(", ")}; formats are 1–${Object.keys(FORMATS).length}`);
  return [...new Set(out)];
}

const chunkRef = z.number().int().min(0);
const Title = z.string().max(60);
/** A title sums up the reel in five to eight words (asterisks do not count). */
const words = (s: string) => s.replace(/\*/g, "").split(/\s+/).filter(Boolean).length;
const Gist = Title.refine((s) => words(s) >= 5 && words(s) <= 8, { message: "a title is a 5–8 word line that sums up the reel" });

/** What Claude writes per clip after reading captions.md. */
export const Captions = z.object({
  frame: z.enum(FRAMES).default("tall"),
  style: z.enum(Object.keys(STYLES) as [Style, ...Style[]]),
  bgm: z.number().int().min(2),
  /** Two more tracks from the bank that fit the clip, so pages posting it do not share one sound. */
  bgmAlts: z.array(z.number().int().min(2)).max(2).default([]),
  /** How intense a stretch of the track to use: low for reflective clips, high for hype. */
  energy: z.enum(ENERGIES).default("mid"),
  /** Empty for the clipping look, where the first spoken line is the hook. */
  hook: z.string().max(80).default(""),
  /** `at`: the Tamil word number each " / " phrase starts on, so the phrase appears when it is said. */
  lines: z.array(z.object({ i: chunkRef, text: z.string(), at: z.array(z.number().int().min(0)).optional() })),
  /** Motion graphics from the bank (MOTION_BANK.md), only where the story calls for one. */
  graphics: z.array(Graphic).max(3).default([]),
  /** The motion graphics' colour, varied across a video's reels. */
  accent: z.enum(Object.keys(ACCENTS) as [Accent, ...Accent[]]).default("lime"),
  /** The clip's title, the gist of the reel in five to eight words, worded in each angle so pages posting it differ. */
  titles: z.object({ question: Gist, claim: Gist, number: Gist, callout: Gist, warning: Gist }).partial().default({}),
  /** Set by a format: the title shown above the picture for the whole reel, and how. */
  title: Title.default(""),
  titleStyle: z.enum(TITLE_STYLES).default("plain"),
  grade: z.enum(GRADES).default("none"),
  punchAccent: z.boolean().default(false),
  progress: z.boolean().default(false),
});
export type CaptionsData = z.infer<typeof Captions>;

/** If a clip has no title in the format's angle, the nearest one it has. */
const FALLBACK: Record<Angle, Angle[]> = {
  question: ["question", "claim", "warning"], claim: ["claim", "warning", "question"], number: ["number", "claim", "question"],
  callout: ["callout", "claim", "question"], warning: ["warning", "claim", "question"],
};

/** Graphics for the same kind of beat (a reveal, the payoff): a format turns one into its sibling, so pages share the beat but not the look. */
const REVEAL = ["ring", "halo", "outline", "focus"] as const;
type Reveal = (typeof REVEAL)[number];
const isReveal = (k: string): k is Reveal => (REVEAL as readonly string[]).includes(k);
function sibling(g: CaptionsData["graphics"][number], n: number): CaptionsData["graphics"][number] {
  if (!isReveal(g.kind) || !("i" in g)) return g;
  const kind = REVEAL[(REVEAL.indexOf(g.kind) + n) % REVEAL.length];
  return (kind === "focus" ? { kind, i: g.i, label: "" } : { kind, i: g.i }) as CaptionsData["graphics"][number];
}

/** The clip's captions dressed in format `n`. */
export function applyFormat(base: CaptionsData, n: number): CaptionsData {
  const f = FORMATS[n];
  const title = FALLBACK[f.title].map((a) => base.titles[a]).find(Boolean) ?? "";
  const tracks = [base.bgm, ...base.bgmAlts];
  const pick = tracks[Math.min(f.music, tracks.length - 1)];
  return {
    ...base,
    frame: f.frame, style: f.style, grade: f.grade, accent: f.accent,
    title, titleStyle: f.titleStyle, punchAccent: f.punchAccent, progress: f.progress,
    graphics: (f.density === "none" ? [] : f.density === "light" ? base.graphics.slice(0, 1) : base.graphics).map((g) => sibling(g, n)),
    // The format's track first; the clip's other tracks stay behind it in case a sheet link has died.
    bgm: pick, bgmAlts: tracks.filter((t) => t !== pick),
    hook: "",
  };
}
