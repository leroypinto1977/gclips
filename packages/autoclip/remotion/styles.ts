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
  /** A dark outline around each letter. */
  stroke?: boolean;
};
export type StyleDef = { lead: Tier; punch: Tier; align: "center" | "left"; top: string; hook: Tier };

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
  // The page formats' caption looks (formats 31–56, src/pages.ts), each after one reference page.
  ...pageStyles(),
} satisfies Record<string, StyleDef>;

export type Style = keyof typeof STYLES;

function pageStyles() {
  const t = (family: string, weight: number, size: number, color: string, more: Partial<Tier> = {}): Tier => ({ family: `"${family}"`, weight, size, upper: false, color, ...more });
  const caps = { upper: true };
  const S = (lead: Tier, punch: Tier = lead, align: "center" | "left" = "center"): StyleDef => ({ lead, punch, align, top: "60%", hook: { ...lead, color: "#141414", size: Math.min(lead.size, 60) } });
  const glow = "0 0 22px rgba(230,255,59,0.55), 0 2px 6px rgba(0,0,0,0.6)";
  return {
    prediction: S(t(f.montserrat, 800, 46, "#E8F23A", caps)),
    townhall: S(t(f.montserrat, 500, 54, "#FFFFFF", caps), t(f.playfair, 700, 58, "#F3D33B", { ...caps, tracking: 0.25 })),
    neon: S(t(f.jakarta, 700, 46, "#FFFFFF", { titleCase: true }), t(f.jakarta, 800, 104, "#E6FF3B", { titleCase: true, shadow: glow })),
    coach: S(t(f.anton, 400, 68, "#FFFFFF", caps), t(f.anton, 400, 84, "#FFFFFF", caps)),
    verdict: S(t(f.playfair, 700, 62, "#F2E64A", { ...caps, squeeze: 0.7 }), t(f.playfair, 700, 78, "#F2E64A", { ...caps, squeeze: 0.7 })),
    golden: S(t(f.montserrat, 800, 44, "#FFFFFF", caps), t(f.playfair, 700, 52, "#FFFFFF", caps)),
    needs: S(t(f.montserrat, 800, 46, "#F5C12A", caps)),
    duo: S(t(f.playfair, 700, 56, "#F2D64B", { ...caps, squeeze: 0.72 }), t(f.anton, 400, 96, "#FFFFFF", caps)),
    fomo: S(t(f.playfair, 600, 46, "#E8C46A", { ...caps, squeeze: 0.75 }), t(f.playfair, 700, 54, "#E8C46A", { ...caps, squeeze: 0.75 })),
    studio: S(t(f.playfair, 700, 46, "#F3E04D", { ...caps, squeeze: 0.72, stroke: true })),
    film: S(t(f.playfairItalic, 500, 50, "#FFFFFF", { italic: true }), t(f.anton, 400, 120, "#E3241B", caps)),
    whisper: S(t(f.montserrat, 800, 40, "#FFFFFF"), t(f.saint, 400, 104, "#FFFFFF")),
    letters: S(t(f.playfair, 500, 44, "#FFFFFF", { tracking: 0.05 }), t(f.saint, 400, 92, "#FFFFFF")),
    books: S(t(f.montserrat, 800, 58, "#FFFFFF", { ...caps, stroke: true }), t(f.montserrat, 800, 58, "#FFD21F", { ...caps, stroke: true })),
    revenge: S(t(f.baloo, 800, 66, "#F7A21B"), t(f.baloo, 800, 66, "#FFF3DA")),
    cinema: S(t(f.montserrat, 800, 46, "#FFFFFF"), t(f.playfairItalic, 500, 84, "#FFFFFF", { italic: true })),
    values: S(t(f.montserrat, 800, 38, "#F0F23C", caps), t(f.anton, 400, 150, "#F0F23C", caps)),
    notes: S(t(f.kalam, 700, 46, "#E3F04A"), t(f.montserrat, 800, 44, "#E3F04A", { italic: true })),
    diary: S(t(f.kalam, 400, 44, "#E6F25A"), t(f.kalam, 700, 48, "#E6F25A")),
    drive: S(t(f.inter, 500, 40, "#FFFFFF", { shadow: "none" }), t(f.inter, 700, 40, "#FFFFFF", { shadow: "none" })),
    mastermind: S(t(f.montserrat, 700, 38, "#FFFFFF"), t(f.montserrat, 800, 58, "#FFFFFF", { ...caps, shadow: "none" })),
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
