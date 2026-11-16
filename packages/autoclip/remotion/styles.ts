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

const latin = { subsets: ["latin"] as ["latin"] };
const f = {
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
};

export type Tier = {
  family: string;
  weight: number;
  size: number;
  upper: boolean;
  italic?: boolean;
  color: string;
  /** Text filled with a gradient instead of a flat colour. */
  gradient?: string;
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
} satisfies Record<string, StyleDef>;

export type Style = keyof typeof STYLES;

/** The real font each style wants, for telling the user which ones are still stand-ins. */
export const WANTED: Record<Style, string[]> = {
  minimal: [],
  kinetic: [],
  clausten: ["Clausten", "Europa Grotesk SH"],
  kindavenue: ["Kind Avenue"],
  bebas: ["Script MT Bold"],
  noteworthy: ["Krisha"],
  gunterz: ["Gunterz"],
  autography: ["Autography", "Europa Grotesk SH"],
};
