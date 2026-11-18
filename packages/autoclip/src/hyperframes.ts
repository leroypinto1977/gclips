/**
 * The HyperFrames preview: each reel as an editable HyperFrames project. Remotion
 * renders only the picture (framing, push-ins, zooms, voice); the captions, hook,
 * story graphics and music are HTML layers over it, so the user can watch and
 * tweak them in the HyperFrames preview, then `export` renders the result.
 */
import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises";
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
import type { Candidate } from "./types.ts";
import { bundleReel, clipMusic, finalName, reelProps, renderReel, stem, warnStandIns } from "./compose.ts";
import { SHADOW, TITLE_Y, WIDTH, captionTop, place } from "./look.ts";
import { formatDir, type Grade } from "./formats.ts";
import { segmentAt, type Line } from "./motion.ts";
import { mixUnder } from "./bgm.ts";
import { ACCENTS, bankCss, esc, n, renderGraphic, sfxTags, varietyWarnings, type Ctx, type Sfx, type Sound } from "./bank.ts";
import { exists, run } from "./shared.ts";
import { STYLES, type Style, type Tier } from "../remotion/styles.ts";

/** Pinned, so a preview built today renders the same tomorrow. */
export const HYPERFRAMES = "hyperframes@0.9.56";
/** The npx beside this Node: an old `npx` package on PATH inside npm scripts does not understand `--yes`. */
const NPX = join(dirname(process.execPath), "npx");

type FontInfo = { fontFamily: string; fonts: Record<string, Record<string, Record<string, string>>> };
const GOOGLE: Record<string, () => FontInfo> = Object.fromEntries([anton, archivoBlack, bebas, fraunces, lobster, montserrat, saint, playfair, unbounded].map((g) => [g().fontFamily, g as () => FontInfo]));
const GAP = 0.26;
/** The style's fonts as @font-face rules: Google stand-ins downloaded into the project, the team's own fonts by local name. */
async function fontFaces(tiers: Tier[], dir: string): Promise<string> {
  const rules = new Set<string>();
  for (const tier of tiers) {
    const style = tier.italic ? "italic" : "normal";
    for (const name of tier.family.split(",").map((f) => f.trim().replace(/^"|"$/g, ""))) {
      if (/^(serif|sans-serif|Times)$/.test(name)) continue;
      const info = GOOGLE[name]?.();
      if (!info) {
        rules.add(`@font-face { font-family: "${name}"; font-style: ${style}; font-weight: ${tier.weight}; src: local("${name}"); }`);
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

const tierCss = (t: Tier) =>
  `font-family: ${t.family.replace(/"/g, "'")}; font-weight: ${t.weight}; font-style: ${t.italic ? "italic" : "normal"}; font-size: ${t.size}px; line-height: 1.04; text-transform: ${t.upper ? "uppercase" : "none"}; letter-spacing: ${t.upper ? "0.01em" : "0"};` +
  (t.gradient ? "" : ` color: ${t.color}; text-shadow: ${SHADOW};`);
/** A gradient fill goes on each word, not the row, or animating the word breaks the clip. */
const fillCss = (cls: string, t: Tier) =>
  t.gradient ? `.${cls} .w { background-image: ${t.gradient}; -webkit-background-clip: text; background-clip: text; color: transparent; filter: drop-shadow(0 4px 10px rgba(0,0,0,0.5)); }` : "";

/** The whole-picture colour treatments a format can set. */
const GRADE_CSS: Record<Exclude<Grade, "none">, string> = {
  mono: "grayscale(1) contrast(1.12)",
  warm: "sepia(0.3) saturate(1.25) brightness(1.03)",
  cool: "saturate(0.8) hue-rotate(-8deg) contrast(1.06) brightness(0.96)",
  moody: "contrast(1.25) brightness(0.82) saturate(0.8)",
};
type Props = Awaited<ReturnType<typeof reelProps>>["props"];

/** When a phrase stops showing: when the next starts, or held up to 0.7 s across a pause so captions do not blink. */
const until = (lines: Line[], i: number) => Math.max(lines[i].end, Math.min(lines[i + 1]?.start ?? Infinity, lines[i].end + 0.7));

/** One reel's HyperFrames project: index.html over the picture render, with fonts and music in assets/. */
async function writeProject(props: Props, dir: string, picture: string, music: { file: string; start: number }) {
  const { duration, lines, graphics, hook, frame, segments, title } = props;
  const accent = ACCENTS[props.accent];
  const style: { lead: Tier; punch: Tier; hook: Tier; align: "center" | "left" } = STYLES[props.style];
  // A format can set the keywords in its accent colour instead of the style's own.
  const s = props.punchAccent ? { ...style, punch: { ...style.punch, color: accent, gradient: undefined } } : style;
  await mkdir(join(dir, "assets", "fonts"), { recursive: true });
  await copyFile(picture, join(dir, "assets", "picture.mp4"));
  const musicFile = `music${extname(music.file)}`;
  await copyFile(music.file, join(dir, "assets", musicFile));
  const faces = await fontFaces([s.lead, s.punch, s.hook, { family: '"Montserrat"', weight: 700, size: 34, upper: false, color: "" }, { family: '"Montserrat"', weight: 900, size: 104, upper: false, color: "" }], dir);
  const left = s.align === "left";
  const tweens: string[] = [];
  /** Full-frame layers over the picture, under the text: the flashback grade and the glow. */
  const overlays: string[] = [];
  /** Soft sound effects under the motion graphics, each on its own track so they can overlap. */
  const sounds: Sound[] = [];
  const sound = (name: Sfx, at: number, volume: number) => sounds.push({ name, at, volume });

  const captions = lines.map((l, i) => {
    const top = captionTop(frame, segmentAt(segments, l.start + 0.01));
    const rows: Line["words"][] = [];
    for (const w of l.words) rows.at(-1)?.[0].punch === w.punch ? rows.at(-1)!.push(w) : rows.push([w]);
    const html = rows.map((row, r) => {
      const tier = row[0].punch ? s.punch : s.lead;
      const words = row.map((w, k) => {
        const id = `cap-${i}-${r}-${k}`;
        tweens.push(
          w.punch
            ? `tl.fromTo("#${id}", { opacity: 0, scale: 1.18${tier.gradient ? "" : `, filter: "blur(10px)"`} }, { opacity: 1, scale: 1${tier.gradient ? "" : `, filter: "blur(0px)"`}, duration: 0.4, ease: "back.out(1.7)" }, ${n(w.start)});`
            : `tl.fromTo("#${id}", { opacity: 0, y: 18, filter: "blur(6px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.22, ease: "power3.out" }, ${n(w.start)});`,
        );
        return `<span id="${id}" class="w">${esc(w.w)}</span>`;
      }).join("");
      return `<div class="row ${row[0].punch ? "punch" : "lead"}">${words}</div>`;
    }).join("");
    return `<div id="cap-${i}" class="clip caption" data-start="${n(l.start)}" data-duration="${n(Math.min(until(lines, i), duration) - l.start)}" data-track-index="3" style="top: ${top}px">${html}</div>`;
  });

  // Motion graphics from the bank, each placed around the speaker in the shot it starts in.
  const ctx: Ctx = { dir, picture, frame, segments, duration, accent, tweens, overlays, sounds };
  const gfx: string[] = [];
  for (const [i, g] of graphics.entries()) gfx.push(await renderGraphic(ctx, g, i));

  // A short whip of blur across each camera change, so cuts between angles feel like one move.
  segments.forEach((seg, k) => {
    if (k && segments[k - 1].shot !== seg.shot) {
      sound("whoosh", Math.max(0, seg.start - 0.15), 0.16);
      tweens.push(
        `tl.to("#picture", { filter: "blur(18px)", duration: 0.08, ease: "power2.in" }, ${n(Math.max(0, seg.start - 0.08))});`,
        `tl.to("#picture", { filter: "blur(0px)", duration: 0.16, ease: "power2.out" }, ${n(seg.start)});`,
      );
    }
  });

  if (hook) {
    tweens.push(
      `tl.fromTo("#hook .card", { opacity: 0, y: -80, scale: 0.85 }, { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: "back.out(1.5)" }, 0);`,
      `tl.to("#hook .card", { opacity: 0, y: -40, duration: 0.4, ease: "power2.in" }, 2.1);`,
    );
  }
  // A format's title stays above the picture for the whole reel (after the hook card, if there is one).
  const titleAt = hook ? 2.5 : 0;
  if (title) tweens.push(`tl.fromTo("#title .t", { opacity: 0, y: -16 }, { opacity: 1, y: 0, duration: 0.5, ease: "power3.out" }, ${n(titleAt + 0.1)});`);
  if (props.progress) tweens.push(`tl.fromTo("#progress .fillbar", { scaleX: 0 }, { scaleX: 1, duration: ${n(duration)}, ease: "none" }, 0);`);
  const progressY = frame === "crop" ? 270 : place(frame, segments[0]).box.top;

  const html = `<!doctype html>
<html lang="en" data-resolution="portrait">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1080, height=1920" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      ${faces}
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { width: 1080px; height: 1920px; overflow: hidden; background: #000; }
      #root { position: relative; width: 100%; height: 100%; }
      #picture { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; object-fit: contain; }
      .caption { position: absolute; left: 0; width: 1080px; display: flex; flex-direction: column; gap: 6px; align-items: ${left ? "flex-start" : "center"}; padding-left: ${left ? 64 : 0}px; overflow: visible; }
      .row { display: flex; flex-wrap: nowrap; max-width: ${WIDTH}px; gap: 0.08em ${GAP}em; justify-content: ${left ? "flex-start" : "center"}; }
      .row .w { display: inline-block; white-space: nowrap; }
      .lead { ${tierCss(s.lead)} }
      .punch { ${tierCss(s.punch)} }
      ${fillCss("lead", s.lead)} ${fillCss("punch", s.punch)}
      ${bankCss(ctx.accent)}
      .grade { position: absolute; inset: 0; pointer-events: none; }
      #title { position: absolute; left: 0; width: 1080px; top: ${TITLE_Y[frame]}px; transform: translateY(-50%); display: flex; justify-content: center; }
      #title .t { ${tierCss({ ...s.hook, size: Math.min(64, Math.round(s.hook.size * 0.8)), gradient: undefined })} max-width: 900px; text-align: center; line-height: 1.12; }
      #title .plain { color: #fff; text-shadow: ${SHADOW}; }
      #title .box { color: #141414; text-shadow: none; background: #fff; padding: 16px 30px; border-radius: 18px; box-shadow: 0 14px 40px rgba(0,0,0,0.35); }
      #title .pill { color: #111; text-shadow: none; background: ${accent}; padding: 12px 34px; border-radius: 999px; box-shadow: 0 10px 30px rgba(0,0,0,0.3); }
      #progress { position: absolute; left: 0; width: 1080px; height: 6px; background: rgba(255,255,255,0.15); }
      #progress .fillbar { height: 100%; background: ${accent}; transform-origin: left center; box-shadow: 0 0 10px ${accent}; }
      #warm { position: absolute; left: 0; top: 0; opacity: 0; pointer-events: none; }
      #warm .card { ${tierCss({ ...s.hook, gradient: undefined })} }
      #hook { position: absolute; left: 0; top: 192px; width: 1080px; display: flex; justify-content: center; }
      #hook .card { ${tierCss({ ...s.hook, gradient: undefined })} text-shadow: none; text-align: center; line-height: 1.12; background: #fff; border-radius: 24px; padding: 22px 34px; max-width: 900px; box-shadow: 0 18px 50px rgba(0,0,0,0.35); }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${n(duration)}" data-width="1080" data-height="1920">
      <video id="picture" class="clip" data-start="0" data-duration="${n(duration)}" data-track-index="0" src="assets/picture.mp4" playsinline data-has-audio="true"></video>
      ${props.grade !== "none" ? `<div id="grade" class="clip grade" data-start="0" data-duration="${n(duration)}" data-track-index="5" style="backdrop-filter: ${GRADE_CSS[props.grade]}; -webkit-backdrop-filter: ${GRADE_CSS[props.grade]}"></div>` : ""}
      ${overlays.join("\n      ")}
      ${props.progress ? `<div id="progress" class="clip" data-start="0" data-duration="${n(duration)}" data-track-index="10" style="top: ${progressY}px"><div class="fillbar"></div></div>` : ""}
      ${await sfxTags(sounds, dir, duration)}
      <audio id="music" class="clip" data-start="0" data-duration="${n(duration)}" data-track-index="1" data-media-start="${n(music.start)}" data-volume="0.3" data-fade-in="0.6" data-fade-out="1.5" src="assets/${musicFile}"></audio>
      ${hook ? `<div id="hook" class="clip" data-start="0" data-duration="2.5" data-track-index="4"><div class="card">${esc(hook)}</div></div>` : ""}
      ${title ? `<div id="title" class="clip" data-start="${n(titleAt)}" data-duration="${n(duration - titleAt)}" data-track-index="6"><div class="t ${props.titleStyle}">${esc(title)}</div></div>` : ""}
      ${gfx.join("\n      ")}
      ${captions.join("\n      ")}
      <div id="warm" aria-hidden="true"><span class="lead">Aa</span><span class="punch">Aa</span><span class="card">Aa</span></div>
    </div>
    <script>
      // Shrink a caption row only as far as it needs to fit; below 60% it wraps instead of becoming fine print.
      // Measured from the text itself: rows are hidden until their moment, and a hidden row has no width.
      // The fonts are already loaded: #warm uses each one from the first frame, so fonts.ready waits for them all.
      const pen = document.createElement("canvas").getContext("2d");
      function fit() {
        for (const row of document.querySelectorAll(".row")) {
          const cs = getComputedStyle(row);
          const size = parseFloat(cs.fontSize);
          pen.font = cs.fontStyle + " " + cs.fontWeight + " " + size + "px " + cs.fontFamily;
          const words = [...row.querySelectorAll(".w")].map((w) => (cs.textTransform === "uppercase" ? w.textContent.toUpperCase() : w.textContent));
          const spacing = parseFloat(cs.letterSpacing) || 0;
          const width = words.reduce((a, w) => a + pen.measureText(w).width + spacing * w.length, 0) + ${GAP} * size * (words.length - 1);
          const k = Math.min(1, ${WIDTH} / width);
          if (k < 0.6) { row.style.fontSize = size * 0.6 + "px"; row.style.flexWrap = "wrap"; }
          else row.style.fontSize = size * k + "px";
        }
      }
      const tl = gsap.timeline({ paused: true });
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
    const music = await clipMusic(c, f ? [bgm, (await reelProps(c)).bgm] : bgm, energy, props.duration, log);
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
    log(`exporting ${basename(dir)}`);
    if (tag) await writeFile(index, html.replace(tag, tag.replace("<audio", '<audio data-hidden="true"')));
    try {
      await run(NPX, ["--yes", HYPERFRAMES, "render", dir, "--quality", "delivery", "-o", voice]);
    } finally {
      await writeFile(index, html);
    }
    if (tag && attr("data-hidden") !== "true" && attr("src")) {
      await mixUnder(voice, join(dir, attr("src")!), Number(attr("data-media-start") ?? 0), duration, out);
    } else await copyFile(voice, out);
    await rm(voice);
    files.push(out);
  }
  return files;
}
