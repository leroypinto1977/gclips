/**
 * The HyperFrames preview: each reel as an editable HyperFrames project. Remotion
 * renders only the picture (framing, push-ins, zooms, voice); the captions, hook,
 * story graphics and music are HTML layers over it, so the user can watch and
 * tweak them in the HyperFrames preview, then `export` renders the result.
 */
import { copyFile, mkdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { basename, dirname, extname, join } from "node:path";
import { getInfo as anton } from "@remotion/google-fonts/Anton";
import { getInfo as archivoBlack } from "@remotion/google-fonts/ArchivoBlack";
import { getInfo as bebas } from "@remotion/google-fonts/BebasNeue";
import { getInfo as fraunces } from "@remotion/google-fonts/Fraunces";
import { getInfo as lobster } from "@remotion/google-fonts/Lobster";
import { getInfo as montserrat } from "@remotion/google-fonts/Montserrat";
import { getInfo as saint } from "@remotion/google-fonts/MrsSaintDelafield";
import { getInfo as playfair } from "@remotion/google-fonts/PlayfairDisplay";
import { getInfo as unbounded } from "@remotion/google-fonts/Unbounded";
import { getInfo as jakarta } from "@remotion/google-fonts/PlusJakartaSans";
import { getInfo as kalam } from "@remotion/google-fonts/Kalam";
import { getInfo as baloo } from "@remotion/google-fonts/Baloo2";
import { getInfo as pinyon } from "@remotion/google-fonts/PinyonScript";
import { getInfo as oswald } from "@remotion/google-fonts/Oswald";
import { getInfo as inter } from "@remotion/google-fonts/Inter";
import { getInfo as alexBrush } from "@remotion/google-fonts/AlexBrush";
import { getInfo as bodoni } from "@remotion/google-fonts/BodoniModa";
import { getInfo as outfit } from "@remotion/google-fonts/Outfit";
import { getInfo as tinos } from "@remotion/google-fonts/Tinos";
import { getInfo as bricolage } from "@remotion/google-fonts/BricolageGrotesque";
import { getInfo as robotoCondensed } from "@remotion/google-fonts/RobotoCondensed";
import { getInfo as italianno } from "@remotion/google-fonts/Italianno";
import { getInfo as msMadi } from "@remotion/google-fonts/MsMadi";
import { getInfo as patrickHand } from "@remotion/google-fonts/PatrickHand";
import { getInfo as poppins } from "@remotion/google-fonts/Poppins";
import type { Candidate } from "./types.ts";
import { bundleReel, clipMusic, finalName, reelProps, renderReel, stem, warnStandIns } from "./compose.ts";
import { SHADOW, TITLE_Y, WIDTH, canvas, captionTop, place } from "./look.ts";
import { titleTiers } from "./pages.ts";
import { formatDir, type Grade } from "./formats.ts";
import { joinLines, segmentAt, type Line } from "./motion.ts";
import { mixUnder } from "./bgm.ts";
import { ACCENTS, bankCss, esc, n, renderGraphic, sfxTags, varietyWarnings, type Ctx, type Sfx, type Sound } from "./bank.ts";
import { exists, run } from "./shared.ts";
import { STYLES, type Style, type Tier } from "../remotion/styles.ts";

/** Pinned, so a preview built today renders the same tomorrow. */
export const HYPERFRAMES = "hyperframes@0.9.56";
/** The npx beside this Node: an old `npx` package on PATH inside npm scripts does not understand `--yes`. */
const NPX = join(dirname(process.execPath), "npx");

type FontInfo = { fontFamily: string; fonts: Record<string, Record<string, Record<string, string>>> };
const GOOGLE: Record<string, () => FontInfo> = Object.fromEntries([anton, archivoBlack, bebas, fraunces, lobster, montserrat, saint, playfair, unbounded, jakarta, kalam, baloo, pinyon, oswald, inter, alexBrush, bodoni, outfit, tinos, bricolage, robotoCondensed, italianno, msMadi, patrickHand, poppins].map((g) => [g().fontFamily, g as () => FontInfo]));
const GAP = 0.26;
/** Where the team's own font files live: their fonts folder first, then the Mac's. */
const FONT_DIRS = [process.env.AUTOCLIP_FONTS ?? join(homedir(), "gclips", "fonts"), join(homedir(), "Library", "Fonts"), "/Library/Fonts"];
const SF_WEIGHTS: Record<number, string> = { 100: "Thin", 200: "Ultralight", 300: "Light", 400: "Regular", 500: "Medium", 600: "Semibold", 700: "Bold", 800: "Heavy", 900: "Black" };
/** A team font's file for this weight and style, by the names its files go by; undefined when not on this Mac. */
async function teamFontFile(name: string, weight: number, italic: boolean): Promise<string | undefined> {
  const w = SF_WEIGHTS[Math.round(weight / 100) * 100] ?? "Regular";
  const names = /^SF Pro/.test(name) ? [`SF-Pro-Display-${w}${italic ? "Italic" : ""}.otf`]
    : /^Europa Grotesk SH/.test(name) ? ["europa-grotesk-sh-bold.otf"]
    : name === "Roundhand" ? [weight >= 600 ? "Roundhand-Bold.ttf" : "Roundhand-Regular.ttf", "Roundhand Bold.ttf", "Roundhand Regular.ttf"]
    : [".otf", ".ttf"].flatMap((ext) => [name + ext, name.replace(/ /g, "-") + ext]);
  for (const d of FONT_DIRS) for (const f of names) if (await exists(join(d, f))) return join(d, f);
  return undefined;
}

/** The style's fonts as @font-face rules, each file copied into the project: Google fonts downloaded, the team's own from its fonts folder. */
async function fontFaces(tiers: Tier[], dir: string): Promise<string> {
  const rules = new Set<string>();
  for (const tier of tiers) {
    const style = tier.italic ? "italic" : "normal";
    for (const name of tier.family.split(",").map((f) => f.trim().replace(/^"|"$/g, ""))) {
      if (/^(serif|sans-serif|Times)$/.test(name)) continue;
      const info = GOOGLE[name]?.();
      if (!info) {
        const file = await teamFontFile(name, tier.weight, !!tier.italic);
        if (file) {
          const copy = `${name.replace(/\W/g, "")}-${basename(file).replace(/[^\w.-]/g, "")}`;
          await copyFile(file, join(dir, "assets", "fonts", copy));
          rules.add(`@font-face { font-family: "${name}"; font-style: ${style}; font-weight: ${tier.weight}; src: url("assets/fonts/${copy}"); }`);
        } else rules.add(`@font-face { font-family: "${name}"; font-style: ${style}; font-weight: ${tier.weight}; src: local("${name}"); }`);
        continue;
      }
      const weights = info.fonts[style] ?? info.fonts.normal;
      const weight = String(tier.weight) in weights ? String(tier.weight) : Object.keys(weights).sort((a, b) => Math.abs(+a - tier.weight) - Math.abs(+b - tier.weight))[0];
      const file = `${name.replace(/\W/g, "")}-${style}-${weight}.woff2`;
      const path = join(dir, "assets", "fonts", file);
      if (!(await exists(path))) {
        const res = await fetch(weights[weight].latin);
        if (!res.ok) throw new Error(`cannot download the ${name} font: HTTP ${res.status}`);
        await writeFile(path, Buffer.from(await res.arrayBuffer()));
      }
      rules.add(`@font-face { font-family: "${name}"; font-style: ${style}; font-weight: ${tier.weight}; src: url("assets/fonts/${file}"); }`);
    }
  }
  return [...rules].join("\n      ");
}

/** A tier's type. `row`: also its squeeze, which only a whole row can take (a squeezed word would leave gaps). */
const tierCss = (t: Tier, row = true) =>
  `font-family: ${t.family.replace(/"/g, "'")}; font-weight: ${t.weight}; font-style: ${t.italic ? "italic" : "normal"}; font-size: ${t.size}px; line-height: 1.04; text-transform: ${t.upper ? "uppercase" : t.titleCase ? "capitalize" : "none"}; letter-spacing: ${t.tracking ?? (t.upper ? 0.01 : 0)}em;` +
  (t.gradient ? "" : ` color: ${t.color}; text-shadow: ${t.shadow ?? SHADOW};`) +
  (t.stroke ? ` -webkit-text-stroke: ${t.stroke === true ? 2 : t.stroke * 2}px rgba(0,0,0,0.85); paint-order: stroke fill;` : "") +
  (row && t.squeeze ? ` transform: scaleX(${t.squeeze});` : "");
/** A gradient fill goes on each word, not the row, or animating the word breaks the clip. */
const fillCss = (cls: string, t: Tier) =>
  t.gradient ? `.${cls} .w { background-image: ${t.gradient}; -webkit-background-clip: text; background-clip: text; color: transparent; filter: drop-shadow(0 4px 10px rgba(0,0,0,0.5)); }` : "";

/** The whole-picture colour treatments a format can set. */
const GRADE_CSS: Record<Exclude<Grade, "none">, string> = {
  mono: "grayscale(1) contrast(1.12)",
  warm: "sepia(0.3) saturate(1.25) brightness(1.03)",
  cool: "saturate(0.8) hue-rotate(-8deg) contrast(1.06) brightness(0.96)",
  moody: "contrast(1.25) brightness(0.82) saturate(0.8)",
  sepia: "grayscale(1) sepia(0.6) hue-rotate(-14deg) saturate(1.15) contrast(1.08) brightness(0.95)",
};
type Props = Awaited<ReturnType<typeof reelProps>>["props"];

/**
 * When a phrase stops showing: held up to 0.7 s across a pause so captions do not blink, and never past the
 * next phrase's start, so two captions are never on screen at once (word timings can run into the next phrase).
 */
/** How long a reel's title shows before the captions start. */
const TITLE_SECS = 2;
const until = (lines: Line[], i: number) => Math.min(lines[i + 1]?.start ?? Infinity, lines[i].end + 0.7);

/** One reel's HyperFrames project: index.html over the picture render, with fonts and music in assets/. */
async function writeProject(props: Props, dir: string, picture: string, music: { file: string; start: number }) {
  const { duration, lines, graphics, hook, frame, segments, title, look } = props;
  const { w: W, h: H } = canvas(frame);
  // A landscape design sits whole in the middle of a 9:16 reel canvas at its own width: every clip is
  // shifted down into the middle (clips must stay direct children of the root, so none is wrapped),
  // leaving the band above it for a band title. Export scales the result to 1080×1920.
  const RH = W > H ? Math.round((W * 16) / 9 / 2) * 2 : H;
  const shift = (RH - H) / 2;
  const maxW = W === 1080 ? WIDTH : W - 240;
  const cap = look?.captions === "none" ? undefined : (look?.captions ?? {});
  const reveal = cap?.reveal ?? "word";
  const pageTitle = title && look?.title ? look.title : undefined;
  const accent = ACCENTS[props.accent];
  const style: { lead: Tier; punch: Tier; hook: Tier; align: "center" | "left" } = STYLES[props.style];
  // A format can set the keywords in its accent colour instead of the style's own.
  const s0 = props.punchAccent ? { ...style, punch: { ...style.punch, color: accent, gradient: undefined } } : style;
  // A format can set its captions in its own font pairing.
  const s = { ...s0, lead: cap?.lead ?? s0.lead, punch: cap?.punch ?? s0.punch };
  await mkdir(join(dir, "assets", "fonts"), { recursive: true });
  await copyFile(picture, join(dir, "assets", "picture.mp4"));
  const musicFile = `music${extname(music.file)}`;
  await copyFile(music.file, join(dir, "assets", musicFile));
  const faces = await fontFaces([s.lead, s.punch, s.hook, { family: '"Montserrat"', weight: 700, size: 34, upper: false, color: "" }, { family: '"Montserrat"', weight: 900, size: 104, upper: false, color: "" }, ...(pageTitle ? [pageTitle.lead, pageTitle.punch ?? pageTitle.lead] : []), ...(cap?.plain ? [cap.plain] : [])], dir);
  const left = s.align === "left";
  const tweens: string[] = [];
  /** Full-frame layers over the picture, under the text: the flashback grade and the glow. */
  const overlays: string[] = [];
  /** Soft sound effects under the motion graphics, each on its own track so they can overlap. */
  const sounds: Sound[] = [];
  const sound = (name: Sfx, at: number, volume: number) => sounds.push({ name, at, volume });

  // A page format can join phrases into subtitle lines, or show no captions at all.
  // Each word keeps the end of the phrase it was said in, for the highlight reveal.
  const said = new Map(lines.flatMap((l) => l.words.map((w) => [w, l.end] as const)));
  // The title has the opening seconds to itself; captions take over once it has gone.
  const titleAt = hook ? 2.5 : 0;
  // A held title (a title bar) stays up the whole reel, so the captions need not wait for it.
  const capsFrom = title && !pageTitle?.hold ? titleAt + TITLE_SECS : 0;
  const all = !cap ? [] : cap.join ? joinLines(lines, cap.join) : lines;
  const shown = all.filter((_, i) => until(all, i) > capsFrom + 0.3).map((l) => (l.start < capsFrom ? { ...l, start: capsFrom } : l));
  const inline = cap?.inline ?? !!cap?.join;
  const typeOn = (id: string, len: number, at: number) =>
    tweens.push(`tl.fromTo("#${id}", { clipPath: "inset(-20% 100% -20% 0)" }, { clipPath: "inset(-20% 0% -20% 0)", duration: ${n(Math.max(0.08, len * 0.035))}, ease: "none" }, ${n(at)});`);
  const captions = shown.map((l, i) => {
    const kw = l.words.some((w) => w.punch);
    const at = kw && cap?.punchAt;
    const top = at ? at.y : (cap?.y ?? captionTop(frame, segmentAt(segments, l.start + 0.01), props.box));
    const tint = cap?.cycle?.[i % cap.cycle.length];
    const plain = !kw && cap?.plain;
    const words = l.words.map((w) => ({ ...w, punch: cap?.phrase ? kw : w.punch, off: said.get(w) ?? l.end }));
    const word = (w: (typeof words)[number], id: string, cls: string, color?: string) => {
      const tier = w.punch ? s.punch : plain || s.lead;
      const into = w.punch && cap?.punchIn;
      if (into === "type") typeOn(id, w.w.length, w.start);
      else if (into === "track") tweens.push(`tl.fromTo("#${id}", { opacity: 0, letterSpacing: "0.28em" }, { opacity: 1, letterSpacing: "0em", duration: 0.55, ease: "power2.out" }, ${n(w.start)});`);
      else if (into === "brighten") tweens.push(`tl.fromTo("#${id}", { filter: "brightness(0.45)" }, { filter: "brightness(1)", duration: 0.4, ease: "power2.out" }, ${n(w.start)});`);
      else if (into === "wipe") {} // the keyword row wipes in as a whole, below
      else if (reveal === "type") typeOn(id, w.w.length, w.start);
      else if (reveal === "blur") {
        // Lead words cut in with the line; a keyword is hidden until it is said, then blurs in from grey.
        if (w.punch) tweens.push(
          `tl.set("#${id}", { opacity: 0 }, 0);`,
          `tl.fromTo("#${id}", { opacity: 0.25, y: 14, filter: "blur(10px)", color: "#a9a9a9" }, { opacity: 1, y: 0, filter: "blur(0px)", color: "${color ?? tier.color}", duration: 0.2, ease: "power2.out", immediateRender: false }, ${n(w.start)});`,
        );
      }
      else if (reveal === "grey") tweens.push(`tl.fromTo("#${id}", { opacity: 0, y: 6, color: "#808080" }, { opacity: 1, y: 0, color: "${color ?? tier.color}", duration: 0.25, ease: "power2.out" }, ${n(w.start)});`);
      else if (reveal === "highlight") tweens.push(
        // The phrase grows in font size, not scale, so the row makes room for it.
        `tl.to("#${id}", { color: "${tint ?? tier.color}", fontSize: size("#${id}", 1.17), duration: 0.12, ease: "power2.out" }, ${n(w.start)});`,
        `tl.to("#${id}", { color: "${tier.color}", fontSize: size("#${id}", 1), duration: 0.12, ease: "power2.in" }, ${n(Math.max(w.start + 0.15, w.off))});`,
      );
      else if (reveal === "karaoke") tweens.push(`tl.fromTo("#${id}", { opacity: 0.3 }, { opacity: 1, duration: 0.12, ease: "none" }, ${n(w.start)});`);
      else if (reveal === "word") tweens.push(
        w.punch
          // Keywords settle in from slightly larger, with no bounce: calm, not punchy.
          ? `tl.fromTo("#${id}", { opacity: 0, scale: 1.06${tier.gradient ? "" : `, filter: "blur(5px)"`} }, { opacity: 1, scale: 1${tier.gradient ? "" : `, filter: "blur(0px)"`}, duration: 0.32, ease: "power3.out" }, ${n(w.start)});`
          : `tl.fromTo("#${id}", { opacity: 0, y: 8, filter: "blur(4px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.2, ease: "power2.out" }, ${n(w.start)});`,
      );
      return `<span id="${id}" class="w${cls}"${color ? ` style="color: ${color}"` : ""}>${esc(w.w)}</span>`;
    };
    let html: string;
    if (inline) {
      // Each word in its own tier, over one row or `rows` even rows.
      const sq = (plain || s.lead).squeeze;
      const per = Math.ceil(words.length / (cap?.rows ?? 1));
      const rows = Array.from({ length: Math.ceil(words.length / per) }, (_, r) => words.slice(r * per, r * per + per));
      html = rows.map((row, r) => `<div class="row"${sq ? ` data-sq="${sq}" style="transform: scaleX(${sq})"` : ""}>${row.map((w, k) => word(w, `cap-${i}-${r}-${k}`, w.punch ? " tp" : plain ? " tn" : " tl", !w.punch ? cap?.rowColors?.[r % cap.rowColors.length] : undefined)).join("")}</div>`).join("");
    } else {
      const rows: (typeof words)[] = [];
      for (const w of words) rows.at(-1)?.[0].punch === w.punch ? rows.at(-1)!.push(w) : rows.push([w]);
      html = rows.map((row, r) => {
        const tier = row[0].punch ? s.punch : plain || s.lead;
        const cls = row[0].punch ? "punch" : plain ? "plain" : "lead";
        if (row[0].punch && cap?.punchIn === "wipe") tweens.push(`tl.fromTo("#cap-${i}-r${r}", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 0.35, ease: "power2.out" }, ${n(row[0].start)});`);
        return `<div id="cap-${i}-r${r}" class="row ${cls}"${tier.squeeze ? ` data-sq="${tier.squeeze}"` : ""}${row[0].punch && tint && reveal !== "highlight" ? ` style="color: ${tint}"` : ""}>${row.map((w, k) => word(w, `cap-${i}-${r}-${k}`, "")).join("")}</div>`;
      }).join("");
    }
    if (reveal === "line") tweens.push(`tl.fromTo("#cap-${i}", { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.15, ease: "power2.out" }, ${n(l.start)});`);
    const x = at ? at.x : cap?.x;
    const pos = x === undefined ? "" : left ? ` padding-left: ${x}px;` : ` left: ${x - W / 2}px;`;
    // A block centred off the middle fits within twice its distance to the nearer edge, so it never runs off the canvas.
    const max = x === undefined ? maxW : Math.min(maxW, left ? W - x - 60 : 2 * Math.min(x, W - x) - 80);
    return `<div id="cap-${i}" class="clip caption${cap?.band ? " band" : ""}" data-start="${n(l.start)}" data-duration="${n(Math.min(until(shown, i), duration) - l.start)}" data-track-index="3"${max < maxW ? ` data-max="${max}"` : ""} style="top: ${top}px;${pos}">${html}</div>`;
  });

  // The title's words in runs: its `*marked*` closing run apart from the rest.
  const runs: { punch: boolean; words: string[] }[] = [];
  for (const x of !title ? [] : pageTitle && !pageTitle.punch ? [{ w: title.replace(/\*/g, ""), punch: false }] : titleTiers(title)) {
    if (runs.at(-1)?.punch === x.punch) runs.at(-1)!.words.push(x.w);
    else runs.push({ punch: x.punch, words: [x.w] });
  }
  // A page format's title: two tiers, stacked or in one run, wherever its reference page puts it.
  let titleHtml = "";
  if (pageTitle) {
    const tag = pageTitle.stack ? "div" : "span";
    titleHtml = runs.map((r) => `<${tag} class="${r.punch ? "tp" : "tl"}">${esc(r.words.join(" "))}</${tag}>`).join(pageTitle.stack ? "" : " ");
    const len = pageTitle.hold ? duration : Math.min(TITLE_SECS, duration);
    tweens.push(`tl.fromTo("#ptitle .tb", { opacity: 0, y: -12 }, { opacity: 1, y: 0, duration: 0.5, ease: "power3.out" }, 0.1);`);
    if (!pageTitle.hold) tweens.push(`tl.to("#ptitle .tb", { opacity: 0, duration: 0.4, ease: "power2.in" }, ${n(len - 0.45)});`);
    titleHtml = `<div id="ptitle" class="clip${pageTitle.band ? " band" : ""}" data-start="0" data-duration="${n(len)}" data-track-index="6"><div class="tb">${titleHtml}</div></div>`;
  }
  const pt = pageTitle;
  const pageCss = [
    inline ? `.caption .row { font-size: ${s.lead.size}px; } .row .tl { ${tierCss(s.lead, false)} } .row .tp { ${tierCss(s.punch, false)} }${cap?.plain ? ` .row .tn { ${tierCss(cap.plain, false)} }` : ""}` : "",
    cap?.plain ? `.plain { ${tierCss(cap.plain)} }` : "",
    cap?.box ? `.caption .row { background: ${cap.box}; padding: 8px 14px 6px; border-radius: 6px; }` : "",
    cap?.punchBox ? `.caption .punch { background: ${cap.punchBox}; padding: 4px 18px 2px; ${cap.punchBoxSize ? `width: ${cap.punchBoxSize[0]}px; height: ${cap.punchBoxSize[1]}px; align-items: center; justify-content: center;` : ""} }` : "",
    pt ? `#ptitle { position: absolute; left: 0; width: ${W}px; top: ${pt.y}px; transform: translateY(-50%); display: flex; justify-content: ${pt.align === "right" ? "flex-end" : pt.align === "left" ? "flex-start" : "center"}; padding: 0 ${pt.align === "center" ? 60 : (pt.margin ?? 90)}px; }
      #ptitle .tb { ${tierCss(pt.lead, false)} max-width: ${pt.maxW ?? W - 160}px; text-align: ${pt.align}; line-height: ${pt.lh ?? 1.08}; text-wrap: balance; ${pt.box ? `background: ${pt.box}; padding: 10px 15px;` : ""} }
      ${pt.fit ? "#ptitle .tb, #ptitle .tl, #ptitle .tp { white-space: nowrap; }" : ""}
      #ptitle .tl { ${tierCss(pt.lead, false)} ${pt.box ? "text-shadow: none;" : ""} ${pt.lh ? `line-height: ${pt.lh};` : ""} }
      #ptitle .tp { ${tierCss(pt.punch ?? pt.lead, false)} ${pt.box ? "text-shadow: none;" : ""} ${pt.lh ? `line-height: ${pt.lh};` : ""} }
      #ptitle div { display: block; }` : "",
  ].join("\n      ");

  // Motion graphics from the bank, each placed around the speaker in the shot it starts in.
  const ctx: Ctx = { dir, picture, frame, segments, duration, accent, tweens, overlays, sounds };
  const gfx: string[] = [];
  for (const [i, g] of graphics.entries()) gfx.push(await renderGraphic(ctx, g, i));

  // Camera changes are clean cuts: the trials' blur whip and whoosh on every cut drew attention to them.

  if (hook) {
    tweens.push(
      `tl.fromTo("#hook .card", { opacity: 0, y: -80, scale: 0.85 }, { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: "back.out(1.5)" }, 0);`,
      `tl.to("#hook .card", { opacity: 0, y: -40, duration: 0.4, ease: "power2.in" }, 2.1);`,
    );
  }
  // The title opens the reel (after the hook card, if there is one) for TITLE_SECS, then fades for the captions.
  if (title && !pageTitle) tweens.push(
    `tl.fromTo("#title .t", { opacity: 0, y: -16 }, { opacity: 1, y: 0, duration: 0.5, ease: "power3.out" }, ${n(titleAt + 0.1)});`,
    `tl.to("#title .t", { opacity: 0, duration: 0.4, ease: "power2.in" }, ${n(capsFrom - 0.45)});`,
  );
  if (props.progress) tweens.push(`tl.fromTo("#progress .fillbar", { scaleX: 0 }, { scaleX: 1, duration: ${n(duration)}, ease: "none" }, 0);`);
  const progressY = frame === "crop" ? 270 : place(frame, segments[0]).box.top;

  const html = `<!doctype html>
<html lang="en" data-resolution="portrait">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${W}, height=${RH}" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      ${faces}
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { width: ${W}px; height: ${RH}px; overflow: hidden; background: ${props.bg}; }
      ${shift ? `#root > .clip:not(.band) { translate: 0 ${shift}px; }` : ""}
      #root { position: relative; width: 100%; height: 100%; }
      #picture { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; object-fit: contain; }
      .caption { position: absolute; left: 0; width: ${W}px; display: flex; flex-direction: column; gap: 6px; align-items: ${left ? "flex-start" : "center"}; padding-left: ${left ? 64 : 0}px; overflow: visible; }
      .row { display: flex; flex-wrap: nowrap; max-width: ${maxW}px; align-items: baseline; gap: 0.08em ${GAP}em; justify-content: ${left ? "flex-start" : "center"}; }
      .row .w { display: inline-block; white-space: nowrap; }
      .lead { ${tierCss(s.lead)} }
      .punch { ${tierCss(s.punch)} }
      ${fillCss("lead", s.lead)} ${fillCss("punch", s.punch)}
      ${bankCss(ctx.accent)}
      ${pageCss}
      .grade { position: absolute; inset: 0; pointer-events: none; }
      #title { position: absolute; left: 0; width: ${W}px; top: ${TITLE_Y[frame]}px; transform: translateY(-50%); display: flex; justify-content: center; }
      #title .t { ${tierCss({ ...s.hook, size: Math.min(64, Math.round(s.hook.size * 0.8)), gradient: undefined })} max-width: 900px; text-align: center; line-height: 1.12; text-wrap: balance; }
      #title .plain { color: #fff; text-shadow: ${SHADOW}; }
      #title .plain .tp { color: ${accent}; }
      #title .box { color: #141414; text-shadow: none; background: #fff; padding: 16px 30px; border-radius: 18px; box-shadow: 0 14px 40px rgba(0,0,0,0.35); }
      #title .pill { color: #111; text-shadow: none; background: ${accent}; padding: 12px 34px; border-radius: 999px; box-shadow: 0 10px 30px rgba(0,0,0,0.3); }
      #progress { position: absolute; left: 0; width: ${W}px; height: 6px; background: rgba(255,255,255,0.15); }
      #progress .fillbar { height: 100%; background: ${accent}; transform-origin: left center; box-shadow: 0 0 10px ${accent}; }
      #warm { position: absolute; left: 0; top: 0; opacity: 0; pointer-events: none; }
      #warm .card { ${tierCss({ ...s.hook, gradient: undefined })} }
      #hook { position: absolute; left: 0; top: 192px; width: ${W}px; display: flex; justify-content: center; }
      #hook .card { ${tierCss({ ...s.hook, gradient: undefined })} text-shadow: none; text-align: center; line-height: 1.12; background: #fff; border-radius: 24px; padding: 22px 34px; max-width: 900px; box-shadow: 0 18px 50px rgba(0,0,0,0.35); }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${n(duration)}" data-width="${W}" data-height="${RH}">
      <video id="picture" class="clip" data-start="0" data-duration="${n(duration)}" data-track-index="0" src="assets/picture.mp4" playsinline data-has-audio="true"></video>
      ${props.grade !== "none" ? `<div id="grade" class="clip grade" data-start="0" data-duration="${n(duration)}" data-track-index="5" style="backdrop-filter: ${GRADE_CSS[props.grade]}; -webkit-backdrop-filter: ${GRADE_CSS[props.grade]}"></div>` : ""}
      ${overlays.join("\n      ")}
      ${props.progress ? `<div id="progress" class="clip" data-start="0" data-duration="${n(duration)}" data-track-index="10" style="top: ${progressY}px"><div class="fillbar"></div></div>` : ""}
      ${await sfxTags(sounds, dir, duration)}
      <audio id="music" class="clip" data-start="0" data-duration="${n(duration)}" data-track-index="1" data-media-start="${n(music.start)}" data-volume="0.3" data-fade-in="0.6" data-fade-out="1.5" src="assets/${musicFile}"></audio>
      ${hook ? `<div id="hook" class="clip" data-start="0" data-duration="2.5" data-track-index="4"><div class="card">${esc(hook)}</div></div>` : ""}
      ${titleHtml}
      ${title && !pageTitle ? `<div id="title" class="clip" data-start="${n(titleAt)}" data-duration="${n(Math.min(TITLE_SECS, duration - titleAt))}" data-track-index="6"><div class="t ${props.titleStyle}"><span>${runs.map((r) => r.punch ? `<span class="tp">${esc(r.words.join(" "))}</span>` : esc(r.words.join(" "))).join(" ")}</span></div></div>` : ""}
      ${gfx.join("\n      ")}
      ${captions.join("\n      ")}
      <div id="warm" aria-hidden="true"><span class="lead">Aa</span><span class="punch">Aa</span>${cap?.plain ? '<span class="plain">Aa</span>' : ""}<span class="card">Aa</span></div>
    </div>
    <script>
      // Shrink a caption row only as far as it needs to fit; below 60% it wraps instead of becoming fine print.
      // Measured from the text itself: rows are hidden until their moment, and a hidden row has no width.
      // The fonts are already loaded: #warm uses each one from the first frame, so fonts.ready waits for them all.
      const pen = document.createElement("canvas").getContext("2d");
      function fit() {
        for (const row of document.querySelectorAll(".row")) {
          const words = [...row.querySelectorAll(".w")];
          let width = 0;
          for (const [i, w] of words.entries()) {
            // Each word in its own type: subtitle rows mix tiers in one row.
            const cs = getComputedStyle(w);
            const size = parseFloat(cs.fontSize);
            pen.font = cs.fontStyle + " " + cs.fontWeight + " " + size + "px " + cs.fontFamily;
            const text = cs.textTransform === "uppercase" ? w.textContent.toUpperCase() : w.textContent;
            width += pen.measureText(text).width + (parseFloat(cs.letterSpacing) || 0) * text.length + (i ? ${GAP} * size : 0);
          }
          const max = +(row.closest(".caption")?.dataset.max || ${maxW});
          row.style.maxWidth = max + "px";
          const k = Math.min(1, max / (width * parseFloat(row.dataset.sq || "1")));
          const scale = k < 0.6 ? 0.6 : k;
          if (k < 0.6) row.style.flexWrap = "wrap";
          if (scale < 1) for (const w of words) w.style.fontSize = parseFloat(getComputedStyle(w).fontSize) * scale + "px";
        }
        ${pt?.fit ? `// A fitted title keeps to one line: a stacked title shrinks each tier on its own, a run shrinks as a whole.
        const max = ${pt.maxW ?? W - 160}, tiers = [...document.querySelectorAll("#ptitle .tl, #ptitle .tp")];
        const shrink = (els, width) => { if (width > max) for (const el of els) el.style.fontSize = parseFloat(getComputedStyle(el).fontSize) * max / width + "px"; };
        if (${pt.stack}) for (const el of tiers) shrink([el], el.scrollWidth);
        else shrink(tiers, document.querySelector("#ptitle .tb").scrollWidth);` : ""}
      }
      const tl = gsap.timeline({ paused: true });
      // A word's fitted font size times k, read once when the tweens are built.
      const size = (sel, k) => parseFloat(getComputedStyle(document.querySelector(sel)).fontSize) * k + "px";
      const short = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
      function count(sel, to, prefix, suffix, at, duration = 1.2, compact = false) {
        const el = document.querySelector(sel);
        const v = { n: 0 };
        tl.fromTo(v, { n: 0 }, { n: to, duration, ease: "power3.out", onUpdate: () => { el.textContent = prefix + (compact && v.n >= 1000 ? short.format(v.n) : Math.round(v.n).toLocaleString("en-US")) + suffix; } }, at);
      }
      document.fonts.ready.then(() => {
        fit();
        ${tweens.join("\n        ")}
        window.__timelines["main"] = tl;
        tl.seek(0);
      });
    </script>
  </body>
</html>
`;
  await writeFile(join(dir, "index.html"), html);
  await writeFile(join(dir, "hyperframes.json"), JSON.stringify({ $schema: "https://hyperframes.heygen.com/schema/hyperframes.json", paths: { blocks: "compositions", components: "compositions/components", assets: "assets" }, media: { autoProxy: true } }, null, 2));
}

/**
 * A HyperFrames project per reel in `previewDir`, or, with `formats`, one per
 * reel per format in `previewDir/F03-headline/<reel>/`. Returns their folders.
 */
export async function buildPreviews(candidates: Candidate[], reelsDir: string, previewDir: string, log: (line: string) => void, formats: number[] = []): Promise<string[]> {
  const serveUrl = await bundleReel(reelsDir, log);
  // The bundle copies every cut in the reels folder (a gigabyte or more): never leave it behind in the temp folder.
  try {
    return await previews(candidates, serveUrl, previewDir, log, formats);
  } finally {
    await rm(serveUrl, { recursive: true, force: true });
  }
}

async function previews(candidates: Candidate[], serveUrl: string, previewDir: string, log: (line: string) => void, formats: number[]): Promise<string[]> {
  const dirs: string[] = [];
  const used: Parameters<typeof varietyWarnings>[0] = [];
  const styles = new Set<Style>();
  const jobs = formats.length ? formats.flatMap((f) => candidates.map((c) => ({ c, f }))) : candidates.map((c) => ({ c, f: undefined }));
  for (const { c, f } of jobs) {
    const dir = f ? join(previewDir, formatDir(f), finalName(c)) : join(previewDir, finalName(c));
    const { props, bgm, energy } = await reelProps(c, f);
    styles.add(props.style);
    if (!f) used.push({ name: `#${c.rank}`, kinds: props.graphics.map((g) => g.kind), accent: props.accent });
    // One picture render per layout, shared by every format that uses it.
    const picture = f ? `${stem(c)}.picture-${props.frame}.mp4` : `${stem(c)}.picture.mp4`;
    await renderReel(c, serveUrl, props, picture, log);
    // A format's track first, then the clip's own if that one cannot be fetched.
    const music = await clipMusic(c, bgm, energy, props.duration, log);
    await writeProject(props, dir, picture, music);
    log(`preview #${c.rank}${f ? ` in ${formatDir(f)}` : ""}: ${dir}`);
    dirs.push(dir);
  }
  await warnStandIns([...styles], log);
  for (const w of varietyWarnings(used)) log(`variety: ${w}`);
  return dirs;
}

/**
 * Render each previewed project as the user left it into `finalDir`. The music
 * layer is hidden for the render so the voice comes out clean, then the music
 * the project names (its file and start, as edited) is mixed back under it with
 * the same ducking as a full render.
 * ponytail: music volume and fades edited in the preview are not carried over; the mix sets its own levels.
 */
export async function exportPreviews(dirs: string[], finalDir: string, log: (line: string) => void): Promise<string[]> {
  await mkdir(finalDir, { recursive: true });
  const files: string[] = [];
  for (const dir of dirs) {
    const index = join(dir, "index.html");
    const html = await readFile(index, "utf8");
    const tag = html.match(/<audio\b[^>]*\bid="music"[^>]*>/)?.[0];
    const attr = (name: string) => tag?.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1];
    const duration = Number(html.match(/id="root"[^>]*data-duration="([\d.]+)"/)?.[1]);
    const voice = join(dir, "voice.mp4");
    // A format's reels keep their format folder: final/F03-headline/<reel>.mp4.
    const folder = basename(dirname(dir));
    const out = /^F\d\d-/.test(folder) ? join(finalDir, folder, `${basename(dir)}.mp4`) : join(finalDir, `${basename(dir)}.mp4`);
    await mkdir(dirname(out), { recursive: true });
    // Already exported since the project last changed: a re-run after a failure picks up where it stopped.
    if (await stat(out).then((o) => stat(index).then((i) => o.mtimeMs > i.mtimeMs), () => false)) {
      log(`already exported ${basename(dir)}`);
      files.push(out);
      continue;
    }
    log(`exporting ${basename(dir)}`);
    if (tag) await writeFile(index, html.replace(tag, tag.replace("<audio", '<audio data-hidden="true"')));
    try {
      await run(NPX, ["--yes", HYPERFRAMES, "render", dir, "--quality", "delivery", "-o", voice]);
    } finally {
      await writeFile(index, html);
    }
    // A landscape page design is drawn on a 9:16 canvas at its own width; the reel is 1080×1920.
    const [w, h] = (html.match(/data-width="(\d+)" data-height="(\d+)"/) ?? []).slice(1).map(Number);
    if (w !== 1080 || h !== 1920) await toReel(voice);
    if (tag && attr("data-hidden") !== "true" && attr("src")) {
      await mixUnder(voice, join(dir, attr("src")!), Number(attr("data-media-start") ?? 0), duration, out);
    } else await copyFile(voice, out);
    await rm(voice);
    files.push(out);
  }
  return files;
}

/** Scale a 9:16 render drawn larger than a reel down to 1080×1920, in place. */
export async function toReel(file: string): Promise<void> {
  const tmp = file.replace(/\.mp4$/, ".reel.mp4");
  await run("ffmpeg", ["-v", "error", "-y", "-i", file, "-vf", "scale=1080:1920:flags=lanczos",
    "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-pix_fmt", "yuv420p", "-c:a", "copy", "-movflags", "+faststart", tmp]);
  await rename(tmp, file);
}
