/**
 * The caption styles: two after the team's clipping reels (minimal, kinetic)
 * and six house font combinations from their earlier references. Each pairs a
 * small lead-in tier with a big punch tier. Families list the real font first
 * (used when installed on the machine) and a free stand-in after it.
 */
import { loadFont as anton } from "@remotion/google-fonts/Anton";
import { loadFont as archivoBlack } from "@remotion/google-fonts/ArchivoBlack";
import { loadFont as bebas } from "@remotion/google-fonts/BebasNeue";
import { loadFont as fraunces } from "@remotion/google-fonts/Fraunces";
import { loadFont as lobster } from "@remotion/google-fonts/Lobster";
import { loadFont as montserrat } from "@remotion/google-fonts/Montserrat";
import { loadFont as saint } from "@remotion/google-fonts/MrsSaintDelafield";
import { loadFont as playfair } from "@remotion/google-fonts/PlayfairDisplay";
import { loadFont as unbounded } from "@remotion/google-fonts/Unbounded";
import { loadFont as jakarta } from "@remotion/google-fonts/PlusJakartaSans";
import { loadFont as kalam } from "@remotion/google-fonts/Kalam";
import { loadFont as baloo } from "@remotion/google-fonts/Baloo2";
import { loadFont as pinyon } from "@remotion/google-fonts/PinyonScript";
import { loadFont as oswald } from "@remotion/google-fonts/Oswald";
import { loadFont as inter } from "@remotion/google-fonts/Inter";
import { loadFont as alexBrush } from "@remotion/google-fonts/AlexBrush";
import { loadFont as bodoni } from "@remotion/google-fonts/BodoniModa";
import { loadFont as outfit } from "@remotion/google-fonts/Outfit";
import { loadFont as tinos } from "@remotion/google-fonts/Tinos";
import { loadFont as bricolage } from "@remotion/google-fonts/BricolageGrotesque";
import { loadFont as robotoCondensed } from "@remotion/google-fonts/RobotoCondensed";
import { loadFont as italianno } from "@remotion/google-fonts/Italianno";
import { loadFont as msMadi } from "@remotion/google-fonts/MsMadi";
import { loadFont as patrickHand } from "@remotion/google-fonts/PatrickHand";
import { loadFont as poppins } from "@remotion/google-fonts/Poppins";

const latin = { subsets: ["latin"] as ["latin"] };
/** Font family names, shared with the page formats' titles (src/pages.ts). */
export const FONTS = {
  anton: anton("normal", { weights: ["400"], ...latin }).fontFamily,
  archivo: archivoBlack("normal", { weights: ["400"], ...latin }).fontFamily,
  bebas: bebas("normal", { weights: ["400"], ...latin }).fontFamily,
  fraunces: fraunces("normal", { weights: ["400", "600"], ...latin }).fontFamily,
  lobster: lobster("normal", { weights: ["400"], ...latin }).fontFamily,
  saint: saint("normal", { weights: ["400"], ...latin }).fontFamily,
  playfair: playfair("normal", { weights: ["500", "700"], ...latin }).fontFamily,
  playfairItalic: playfair("italic", { weights: ["500", "700"], ...latin }).fontFamily,
  montserrat: montserrat("normal", { weights: ["500", "800", "900"], ...latin }).fontFamily,
  unbounded: unbounded("normal", { weights: ["800", "900"], ...latin }).fontFamily,
  jakarta: jakarta("normal", { weights: ["700", "800"], ...latin }).fontFamily,
  kalam: kalam("normal", { weights: ["400", "700"], ...latin }).fontFamily,
  baloo: baloo("normal", { weights: ["800"], ...latin }).fontFamily,
  pinyon: pinyon("normal", { weights: ["400"], ...latin }).fontFamily,
  oswald: oswald("normal", { weights: ["700"], ...latin }).fontFamily,
  inter: inter("normal", { weights: ["500", "700"], ...latin }).fontFamily,
  alexBrush: alexBrush("normal", { weights: ["400"], ...latin }).fontFamily,
  bodoni: bodoni("normal", { weights: ["900"], ...latin }).fontFamily,
  outfit: outfit("normal", { weights: ["500"], ...latin }).fontFamily,
  tinos: tinos("normal", { weights: ["400", "700"], ...latin }).fontFamily,
  bricolage: bricolage("normal", { weights: ["500", "600"], ...latin }).fontFamily,
  robotoCondensed: robotoCondensed("normal", { weights: ["900"], ...latin }).fontFamily,
  italianno: italianno("normal", { weights: ["400"], ...latin }).fontFamily,
  msMadi: msMadi("normal", { weights: ["400"], ...latin }).fontFamily,
  patrickHand: patrickHand("normal", { weights: ["400"], ...latin }).fontFamily,
  poppins: poppins("normal", { weights: ["700"], ...latin }).fontFamily,
  poppinsItalic: poppins("italic", { weights: ["700"], ...latin }).fontFamily,
};
const f = FONTS;

export type Tier = {
  family: string;
  weight: number;
  size: number;
  upper: boolean;
  italic?: boolean;
  color: string;
  /** Text filled with a gradient instead of a flat colour. */
  gradient?: string;
  /** Squeezed to this share of its width, for a condensed cut the font lacks. */
  squeeze?: number;
  /** Capitalise Each Word. */
  titleCase?: boolean;
  /** Letter spacing in em. */
  tracking?: number;
  /** In place of the soft drop shadow ("none" for flat text). */
  shadow?: string;
  /** A dark outline around each letter (true: 2px; a number: that many px). */
  stroke?: boolean | number;
};
export type StyleDef = { lead: Tier; punch: Tier; align: "center" | "left"; top: string; hook: Tier };

/**
 * The team's font pairings (November 2026): a primary font for lead words, titles and statements, a
 * secondary script for keywords and emotional phrases; never two secondaries in one design. The real
 * files load from the team's fonts folder (hyperframes.ts), Poppins and Inter from Google Fonts.
 */
export const PAIR = {
  europa: '"Europa Grotesk SH"', sf: '"SF Pro"', clausten: '"Clausten"', poppins: '"Poppins"', inter: '"Inter"',
  autography: '"Autography"', palisade: '"Palisade"', priestacy: '"Priestacy"', roundhand: '"Roundhand"',
} as const;
/** The team's palette for text and boxes. */
export const PALETTE = { red: "#9B2D28", cream: "#FFFDF8", tan: "#C69F64", yellow: "#FFFF00", orange: "#FFA500", burnt: "#D97724" } as const;

export const STYLES = {
  // The clipping reels' quiet look: small lowercase sans, the word that matters large in an italic serif.
  minimal: {
    lead: { family: `"${f.montserrat}"`, weight: 500, size: 52, upper: false, color: "#FFFFFF" },
    punch: { family: `"${f.playfairItalic}"`, weight: 500, size: 104, upper: false, italic: true, color: "#FFFFFF" },
    align: "center", top: "58%",
    hook: { family: `"${f.montserrat}"`, weight: 800, size: 60, upper: false, color: "#141414" },
  },
  // The clipping reels' loud look: bold lowercase sans in bursts, key words huge.
  kinetic: {
    lead: { family: `"${f.montserrat}"`, weight: 800, size: 62, upper: false, color: "#FFFFFF" },
    punch: { family: `"${f.montserrat}"`, weight: 900, size: 132, upper: false, color: "#FFFFFF" },
    align: "center", top: "58%",
    hook: { family: `"${f.montserrat}"`, weight: 900, size: 64, upper: false, color: "#141414" },
  },
  // Clausten + Europa Grotesk SH Bold: cream serif lead-in over wide beige caps.
  clausten: {
    lead: { family: `Clausten, "${f.fraunces}"`, weight: 400, size: 72, upper: false, color: "#F4E8D5" },
    punch: { family: `"Europa Grotesk SH", "Europa Grotesk SH Bold", "${f.archivo}"`, weight: 700, size: 120, upper: true, color: "#EFD3AA" },
    align: "center", top: "60%",
    hook: { family: `Clausten, "${f.fraunces}"`, weight: 600, size: 76, upper: false, color: "#1B1712" },
  },
  // Kind Avenue: one elegant serif, the keyword large in peach.
  kindavenue: {
    lead: { family: `"Kind Avenue", "${f.playfair}"`, weight: 500, size: 76, upper: false, color: "#FFFFFF" },
    punch: { family: `"Kind Avenue", "${f.playfair}"`, weight: 700, size: 140, upper: false, color: "#F2A36B" },
    align: "center", top: "56%",
    hook: { family: `"Kind Avenue", "${f.playfair}"`, weight: 700, size: 78, upper: false, color: "#141414" },
  },
  // Bebas Neue + Script MT Bold: tall condensed caps, the emotional word in a fiery script.
  bebas: {
    lead: { family: `"${f.bebas}"`, weight: 400, size: 124, upper: true, color: "#FFFFFF" },
    punch: { family: `"Script MT Bold", "${f.lobster}"`, weight: 400, size: 150, upper: false, color: "#FF7A00", gradient: "linear-gradient(180deg, #FFC23A 0%, #FF6A00 55%, #C41A00 100%)" },
    align: "center", top: "58%",
    hook: { family: `"${f.bebas}"`, weight: 400, size: 96, upper: true, color: "#141414" },
  },
  // Noteworthy + Times Roman Italic + Krisha: italic serif lead-in, heavy condensed yellow caps, set left.
  noteworthy: {
    lead: { family: `"Times New Roman", Times, serif`, weight: 400, size: 72, upper: false, italic: true, color: "#FFFFFF" },
    punch: { family: `Krisha, "${f.anton}"`, weight: 400, size: 140, upper: true, color: "#EAF21E" },
    align: "left", top: "54%",
    hook: { family: `Noteworthy, "${f.fraunces}"`, weight: 700, size: 74, upper: false, color: "#141414" },
  },
  // Gunterz: heavy wide caps, all yellow, small over big.
  gunterz: {
    lead: { family: `Gunterz, "${f.unbounded}"`, weight: 800, size: 64, upper: true, color: "#F6D417" },
    punch: { family: `Gunterz, "${f.unbounded}"`, weight: 900, size: 116, upper: true, color: "#F6D417" },
    align: "center", top: "57%",
    hook: { family: `Gunterz, "${f.unbounded}"`, weight: 900, size: 62, upper: true, color: "#141414" },
  },
  // Autography + Europa Grotesk SH Bold: a signature-script lead-in over bold red caps.
  autography: {
    lead: { family: `Autography, "${f.saint}"`, weight: 400, size: 210, upper: false, color: "#FFFFFF" },
    punch: { family: `"Europa Grotesk SH", "Europa Grotesk SH Bold", "${f.archivo}"`, weight: 700, size: 116, upper: true, color: "#F23B3B" },
    align: "center", top: "58%",
    hook: { family: `"Europa Grotesk SH", "Europa Grotesk SH Bold", "${f.archivo}"`, weight: 700, size: 64, upper: true, color: "#141414" },
  },
  // The page formats' caption looks (formats 31–57, src/pages.ts), each after one reference page.
  ...pageStyles(),
} satisfies Record<string, StyleDef>;

export type Style = keyof typeof STYLES;

function pageStyles() {
  // Measured from each reference page (scratch specs refs-a/b/c): sizes are CSS px on the format's own canvas.
  // A family list in quotes is used as given: a page's real font first, then the closest free one.
  const t = (family: string, weight: number, size: number, color: string, more: Partial<Tier> = {}): Tier => ({ family: family.includes('"') ? family : `"${family}"`, weight, size, upper: false, color, ...more });
  const caps = { upper: true };
  const S = (lead: Tier, punch: Tier = lead, align: "center" | "left" = "center"): StyleDef => ({ lead, punch, align, top: "60%", hook: { ...lead, color: "#141414", size: Math.min(lead.size, 60) } });
  const flat = { shadow: "none" };
  const drop = { shadow: "2px 3px 3px rgba(0,0,0,0.6)" };
  const soft = { shadow: "0 4px 8px rgba(0,0,0,0.6)" };
  const times = '"Tinos", "Times New Roman"';
  const jakarta = `"${f.jakarta}"`;
  const P = PAIR, C = PALETTE;
  const shade = { shadow: "0 2px 8px rgba(0,0,0,0.55)" };
  return {
    prediction: S(t(f.montserrat, 800, 51, "#E6ED00", { ...caps, ...drop })),
    townhall: S(t(f.outfit, 500, 75, "#FFFFFF", { ...caps, shadow: "0 2px 4px rgba(0,0,0,0.35)" }), t(times, 700, 104, "#F5EB00", { ...caps, ...flat })),
    neon: S(
      t(f.bricolage, 600, 52, "#FFFFFF", { titleCase: true, tracking: -0.01, shadow: "0 2px 6px rgba(0,0,0,0.45)" }),
      t(f.bricolage, 600, 150, "#F9FC0E", { titleCase: true, tracking: -0.02, shadow: "0 0 18px rgba(249,252,14,0.45), 0 0 40px rgba(249,252,14,0.18)" }),
    ),
    coach: S(t(f.bebas, 400, 97, "#FFFFFF", { ...caps, shadow: "3px 3px 2px rgba(0,0,0,0.55)" })),
    verdict: S(t(f.playfair, 700, 110, "#FCF600", { ...caps, squeeze: 0.5, shadow: "0 2px 4px rgba(0,0,0,0.4)" }), t(f.playfair, 700, 110, "#FFFFFF", { ...caps, squeeze: 0.5, ...flat })),
    golden: S(t(f.montserrat, 800, 47, "#FFFFFF", { ...caps, ...drop }), t(times, 700, 63, "#FFFFFF", { ...caps, shadow: "0 2px 4px rgba(0,0,0,0.5)" })),
    // 37: Poppins subtitles, keywords in Roundhand (the team's pairing).
    needs: S(t(P.poppins, 700, 50, C.orange, { ...caps, ...drop }), t(P.roundhand, 700, 86, C.yellow, drop)),
    duo: S(t(f.bebas, 400, 163, "#FFFFFF", { ...caps, shadow: "0 3px 6px rgba(0,0,0,0.5)" }), t(f.playfair, 700, 132, "#FDEB00", { shadow: "0 0 16px rgba(255,170,0,0.5)" })),
    // 39: Europa Grotesk caps, keywords in Autography.
    fomo: S(t(P.europa, 700, 54, C.orange, { ...caps, ...shade }), t(P.autography, 400, 140, C.yellow, shade)),
    // 40: SF Pro caps under the picture, keywords in Palisade (sizes on the 1920-wide canvas).
    studio: S(t(P.sf, 700, 78, C.cream, { ...caps, ...shade }), t(P.palisade, 400, 150, C.orange, shade)),
    film: S(t(times, 400, 83, "#FFFDF7", { italic: true, squeeze: 0.82, ...flat }), t(`"Krisha", "${f.anton}"`, 400, 126, "#FBF30A", { ...caps, squeeze: 0.72, ...flat })),
    // 42: Inter, keywords in Priestacy.
    whisper: S(t(P.inter, 800, 56, C.cream, { tracking: -0.03, ...shade }), t(P.priestacy, 400, 120, C.tan, shade)),
    letters: S(t(times, 400, 70, "#FBFBFA", { tracking: 0.035, shadow: "0 1px 3px rgba(0,0,0,0.3)" }), t(f.pinyon, 400, 133, "#FFFFFF", { shadow: "0 1px 3px rgba(0,0,0,0.3)" })),
    // 45: Europa Grotesk caps, outlined; keywords in Roundhand; two colours only (cream, yellow).
    books: S(t(P.europa, 700, 64, C.cream, { ...caps, stroke: 4, shadow: "0 4px 6px rgba(0,0,0,0.6)" }), t(P.roundhand, 700, 100, C.yellow, { shadow: "0 4px 6px rgba(0,0,0,0.6)" })),
    // 46: Poppins, smaller, keywords in Palisade.
    revenge: S(t(P.poppins, 600, 54, C.cream, soft), t(P.palisade, 400, 96, C.yellow, soft)),
    cinema: S(t(f.montserrat, 800, 46, "#FFFFFF"), t(f.playfairItalic, 500, 84, "#FFFFFF", { italic: true })),
    screen: S(t(f.inter, 800, 83, "#EFE6E0", { tracking: -0.05, shadow: "0 2px 6px rgba(0,0,0,0.25)" }), t(f.playfairItalic, 500, 128, "#EFE6E0", { italic: true, shadow: "0 2px 6px rgba(0,0,0,0.25)" })),
    // 52: SF Pro, centred, keywords in Autography.
    values: S(t(P.sf, 600, 64, C.cream, shade), t(P.autography, 400, 180, C.yellow, shade)),
    // 53: Clausten in yellow, keywords in Priestacy.
    notes: S(t(P.clausten, 400, 58, C.yellow, shade), t(P.priestacy, 400, 112, C.cream, shade)),
    // 54: Clausten, keywords in Roundhand.
    diary: S(t(P.clausten, 400, 58, C.cream, shade), t(P.roundhand, 700, 92, C.burnt, shade)),
    drive: S(t(jakarta, 400, 58, "#B0C4A8", flat), t(jakarta, 800, 80, "#B0C4A8", { ...caps, ...flat })),
    // 56: SF Pro word by word; keywords in Priestacy on the palette's red box.
    mastermind: S(t(P.sf, 600, 48, C.cream, shade), t(P.priestacy, 400, 104, C.cream, flat)),
    // 57: the GOAT ad framed layout (goat-ad-editor skill): SF Pro Light subtitles under the picture, keywords SF Pro Bold blurring in.
    goatad: S(t(P.sf, 300, 55, "#FFFFFF", { tracking: -0.01, ...flat }), t(P.sf, 700, 118, "#FFFFFF", { tracking: -0.035, ...flat })),
  };
}

/** The real font each style wants, for telling the user which ones are still stand-ins. */
export const WANTED: Partial<Record<Style, string[]>> = {
  minimal: [],
  kinetic: [],
  clausten: ["Clausten", "Europa Grotesk SH"],
  kindavenue: ["Kind Avenue"],
  bebas: ["Script MT Bold"],
  noteworthy: ["Krisha"],
  gunterz: ["Gunterz"],
  autography: ["Autography", "Europa Grotesk SH"],
};
