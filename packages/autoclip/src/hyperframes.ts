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
import { GRAPHIC_Y, SHADOW, WIDTH, captionTop, head, place } from "./look.ts";
import { segmentAt, type Line } from "./motion.ts";
import { mixUnder } from "./bgm.ts";
import { matte } from "./reframe.ts";
import { exists, run } from "./shared.ts";
import { STYLES, type Tier } from "../remotion/styles.ts";

/** Pinned, so a preview built today renders the same tomorrow. */
export const HYPERFRAMES = "hyperframes@0.9.56";
/** The npx beside this Node: an old `npx` package on PATH inside npm scripts does not understand `--yes`. */
const NPX = join(dirname(process.execPath), "npx");

type FontInfo = { fontFamily: string; fonts: Record<string, Record<string, Record<string, string>>> };
const GOOGLE: Record<string, () => FontInfo> = Object.fromEntries([anton, archivoBlack, bebas, fraunces, lobster, montserrat, saint, playfair, unbounded].map((g) => [g().fontFamily, g as () => FontInfo]));
const GAP = 0.26;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const n = (x: number) => Number(x.toFixed(3));
/** The colour of the motion graphics around the speaker: the ring, bars and highlights. */
const ACCENT = "#D7FF3A";
const compact = (v: number) => (v < 1000 ? Math.round(v).toLocaleString("en-US") : new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(v));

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

/** When a phrase stops showing: when the next starts, or held up to 0.7 s across a pause so captions do not blink. */
const until = (lines: Line[], i: number) => Math.max(lines[i].end, Math.min(lines[i + 1]?.start ?? Infinity, lines[i].end + 0.7));

/**
 * The sound kit, synthesised with ffmpeg so there is nothing to license or
 * download: soft swells of filtered noise for movement, a chime, a pop and two
 * tone sweeps. Kept quiet; they sit under the voice.
 */
const SFX = {
  whoosh: "aevalsrc=exprs='(random(0)*2-1)*pow(sin(PI*t/0.3),2)':d=0.3:s=44100,highpass=f=400,lowpass=f=3000",
  swish: "aevalsrc=exprs='(random(0)*2-1)*pow(sin(PI*t/0.55),2)':d=0.55:s=44100,highpass=f=300,lowpass=f=2200",
  chime: "aevalsrc=exprs='0.35*(sin(2*PI*1568*t)+0.6*sin(2*PI*2352*t))*exp(-6*t)*min(1,t*80)':d=0.9:s=44100",
  pop: "aevalsrc=exprs='0.8*sin(2*PI*t*(1100-700*min(t*14,1)))*exp(-30*t)*min(1,t*400)':d=0.22:s=44100",
  rewind: "aevalsrc=exprs='0.4*sin(2*PI*(700*t-500*t*t))*exp(-3*t)*min(1,t*60)':d=0.5:s=44100,lowpass=f=2000",
  rise: "aevalsrc=exprs='0.35*sin(2*PI*(200*t+450*t*t))*min(1,t*8)*exp(-6*max(0,t-0.55))':d=0.75:s=44100",
};
type Sfx = keyof typeof SFX;

/** The sounds as audio clips, writing each one used into the project's assets. */
async function sfxTags(sounds: { name: Sfx; at: number; volume: number }[], dir: string, duration: number): Promise<string> {
  const tags: string[] = [];
  for (const [k, { name, at, volume }] of sounds.filter((x) => x.at < duration - 0.1).entries()) {
    const file = join(dir, "assets", `sfx-${name}.wav`);
    if (!(await exists(file))) await run("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", SFX[name], "-ac", "1", file]);
    const len = Number(SFX[name].match(/:d=([\d.]+)/)![1]);
    tags.push(`<audio id="sfx-${k}" class="clip" data-start="${n(at)}" data-duration="${n(Math.min(len, duration - at))}" data-track-index="${20 + k}" data-volume="${volume}" src="assets/sfx-${name}.wav"></audio>`);
  }
  return tags.join("\n      ");
}

/** One reel's HyperFrames project: index.html over the picture render, with fonts and music in assets/. */
async function writeProject(c: Candidate, dir: string, picture: string, music: { file: string; start: number }) {
  const { props } = await reelProps(c);
  const { duration, lines, graphics, hook, frame, segments } = props;
  const s: { lead: Tier; punch: Tier; hook: Tier; align: "center" | "left" } = STYLES[props.style];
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
  const sounds: { name: Sfx; at: number; volume: number }[] = [];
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

  // Every graphic sits around the speaker: placed from where his head is in the shot it starts in.
  const gfx: string[] = [];
  for (const [i, g] of graphics.entries()) gfx.push(await graphic(g, i));
  async function graphic(g: (typeof graphics)[number], i: number): Promise<string> {
    const id = `gfx-${i}`;
    const end = Math.min(g.end, duration);
    const h = head(frame, segmentAt(segments, g.start + 0.01));
    const clip = (left: number, top: number, body: string, cls: string, len = end - g.start, track = 2) =>
      `<div id="${id}" class="clip ${cls}" data-start="${n(g.start)}" data-duration="${n(len)}" data-track-index="${track}" style="left: ${n(left)}px; top: ${n(top)}px">${body}</div>`;

    if (g.kind === "ring") {
      // A ring with tick marks that draws itself around the head and turns slowly. Needs a head to circle.
      if (!h) return "";
      const len = Math.min(3, end - g.start);
      // Wide enough to clear the hair, so it shows around the head and only disappears behind the shoulders.
      const r = Math.round(h.r * 1.35);
      const size = 2 * r + 80;
      const ticks = Array.from({ length: 24 }, (_, k) => {
        const a = (k / 24) * Math.PI * 2;
        const [c, sn] = [Math.cos(a), Math.sin(a)];
        const out = r + (k % 3 ? 26 : 36);
        return `<line class="tk" x1="${n(size / 2 + c * (r + 16))}" y1="${n(size / 2 + sn * (r + 16))}" x2="${n(size / 2 + c * out)}" y2="${n(size / 2 + sn * out)}"/>`;
      }).join("");
      tweens.push(
        `tl.fromTo("#${id} svg", { opacity: 0, scale: 0.88, rotation: -40 }, { opacity: 1, scale: 1, rotation: 0, duration: 0.6, ease: "power3.out" }, ${n(g.start)});`,
        `tl.to("#${id} svg", { rotation: 25, duration: ${n(Math.max(0.1, len - 0.6))}, ease: "none" }, ${n(g.start + 0.6)});`,
        `tl.fromTo("#${id} .arc", { strokeDashoffset: 0.72 }, { strokeDashoffset: 0, duration: 0.7, ease: "power2.out" }, ${n(g.start)});`,
        `tl.fromTo("#${id} .tk", { opacity: 0 }, { opacity: 1, duration: 0.2, stagger: 0.015 }, ${n(g.start + 0.1)});`,
        `tl.to("#${id} svg", { opacity: 0, scale: 1.06, duration: 0.35, ease: "power2.in" }, ${n(g.start + len - 0.35)});`,
      );
      // Masked by the person's cut-out across the moment, so the ring passes behind their head and shoulders.
      const mask = `assets/ring-${i}.png`;
      await matte(picture, [0.15, 0.4, 0.65, 0.9].map((f) => g.start + f * len), join(dir, mask), () => {});
      sound("swish", g.start, 0.22);
      sound("chime", g.start + 0.12, 0.16);
      return `<div id="${id}" class="clip ring" data-start="${n(g.start)}" data-duration="${n(len)}" data-track-index="6" style="-webkit-mask-image: url(${mask}); mask-image: url(${mask})"><svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="left: ${n(h.cx - size / 2)}px; top: ${n(h.cy - size / 2)}px"><circle class="arc" cx="${size / 2}" cy="${size / 2}" r="${r}" pathLength="1" stroke-dasharray="0.72 1" transform="rotate(-140 ${size / 2} ${size / 2})"/>${ticks}</svg></div>`;
    }

    tweens.push(`tl.to("#${id} .g", { opacity: 0, duration: 0.35, ease: "power2.in" }, ${n(end - 0.35)});`);

    if (g.kind === "badge") {
      // The name tag floats just above the head.
      tweens.push(
        `tl.fromTo("#${id} .g", { opacity: 0, y: 24, scale: 0.85 }, { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: "back.out(1.4)" }, ${n(g.start)});`,
        `tl.fromTo("#${id} .name", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 0.45, ease: "power3.out" }, ${n(g.start + 0.15)});`,
        `tl.fromTo("#${id} .tick", { scale: 0 }, { scale: 1, duration: 0.35, ease: "back.out(2.5)" }, ${n(g.start + 0.5)});`,
      );
      const top = h ? Math.max(70, h.cy - h.r - 60) : GRAPHIC_Y[frame];
      sound("pop", g.start + 0.05, 0.3);
      return clip(h?.cx ?? 540, top, `<div class="g badge"><svg class="play" viewBox="0 0 28 20" width="54" height="38"><rect width="28" height="20" rx="5" fill="#FF0033"/><path d="M11 6l7 4-7 4z" fill="#fff"/></svg><span class="name">${esc(g.label)}</span><svg class="tick" viewBox="0 0 24 24" width="36" height="36"><circle cx="12" cy="12" r="11" fill="#3EA6FF"/><path d="M7 12.5l3.2 3L17 9" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></div>`, "graphic centred");
    }

    // compare: two bars rise beside the speaker, on the side with more room, standing level with his chin.
    const max = Math.max(g.before.value, g.after.value, 1);
    const height = (v: number) => Math.max(50, Math.round((v / max) * 420));
    const right = !!h && h.cx < 540;
    const cx = !h ? 180 : right ? Math.min(900, (h.cx + h.r + 1080) / 2) : Math.max(160, (h.cx - h.r) / 2);
    const base = h ? h.cy + h.r * 0.95 : place(frame, segmentAt(segments, g.start + 0.01)).box.top + 900;
    const col = (k: "before" | "after", at: number) => {
      const { label, value } = g[k];
      const grow = k === "after" ? 1.1 : 0.7;
      tweens.push(
        `tl.fromTo("#${id} .${k}", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.35, ease: "power3.out" }, ${n(at)});`,
        `tl.fromTo("#${id} .${k} .bar", { height: 0 }, { height: ${height(value)}, duration: ${grow}, ease: "power3.out" }, ${n(at + 0.05)});`,
        `count("#${id} .${k} .val", ${value}, ${JSON.stringify(g.prefix)}, ${JSON.stringify(g.suffix)}, ${n(at + 0.05)}, ${grow}, true);`,
      );
      return `<div class="col ${k}"><div class="kicker">${esc(label)}</div><div class="val">${esc(g.prefix + compact(value) + g.suffix)}</div><div class="bar"></div></div>`;
    };
    // The "before" plays as a black-and-white flashback; "now" brings the colour back with a warm glow.
    overlays.push(
      `<div id="${id}-past" class="clip flashback" data-start="${n(g.start)}" data-duration="${n(g.at + 0.4 - g.start)}" data-track-index="5" style="opacity: 0"></div>`,
      `<div id="${id}-now" class="clip glow" data-start="${n(g.at)}" data-duration="${n(end - g.at)}" data-track-index="7" style="opacity: 0"></div>`,
    );
    tweens.push(
      `tl.fromTo("#${id} .g", { opacity: 0 }, { opacity: 1, duration: 0.3 }, ${n(g.start)});`,
      `tl.fromTo("#${id}-past", { opacity: 0 }, { opacity: 1, duration: 0.45, ease: "power2.out" }, ${n(g.start)});`,
      `tl.to("#${id}-past", { opacity: 0, duration: 0.35, ease: "power2.in" }, ${n(g.at)});`,
      `tl.fromTo("#${id}-now", { opacity: 0 }, { opacity: 0.85, duration: 0.35, ease: "power2.out" }, ${n(g.at)});`,
      `tl.to("#${id}-now", { opacity: 0.35, duration: 0.9, ease: "power1.inOut" }, ${n(g.at + 0.35)});`,
      `tl.to("#${id}-now", { opacity: 0, duration: 0.35 }, ${n(end - 0.35)});`,
    );
    sound("rewind", g.start, 0.2);
    sound("rise", g.at, 0.2);
    return clip(cx, base, `<div class="g bars">${col("before", g.start)}${col("after", g.at)}</div>`, "graphic standing");
  }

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
      .graphic { position: absolute; }
      .centred { transform: translate(-50%, -50%); }
      .standing { transform: translate(-50%, -100%); }
      .g { filter: drop-shadow(0 6px 18px rgba(0,0,0,0.5)); }
      .ring { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; pointer-events: none; -webkit-mask-size: 100% 100%; mask-size: 100% 100%; }
      .ring svg { position: absolute; overflow: visible; filter: drop-shadow(0 0 10px ${ACCENT}99); }
      .ring .arc { fill: none; stroke: ${ACCENT}; stroke-width: 5; stroke-linecap: round; }
      .ring .tk { stroke: rgba(255,255,255,0.75); stroke-width: 2.5; stroke-linecap: round; }
      .flashback { position: absolute; inset: 0; backdrop-filter: grayscale(1) contrast(1.15) brightness(0.72); background: radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,0.6) 100%); }
      .glow { position: absolute; inset: 0; background: radial-gradient(ellipse at 30% 25%, ${ACCENT}55 0%, transparent 60%); mix-blend-mode: screen; }
      .bars { display: flex; align-items: flex-end; gap: 12px; }
      .col { width: 130px; display: flex; flex-direction: column; align-items: center; gap: 6px; text-align: center; }
      .kicker { font-family: Montserrat, sans-serif; font-weight: 700; font-size: 26px; line-height: 1.1; color: rgba(255,255,255,0.88); text-shadow: ${SHADOW}; }
      .val { font-family: Montserrat, sans-serif; font-weight: 900; font-size: 44px; line-height: 1; color: #fff; text-shadow: ${SHADOW}; white-space: nowrap; }
      .after .val { color: ${ACCENT}; text-shadow: 0 0 24px ${ACCENT}88, ${SHADOW}; }
      .bar { width: 96px; border-radius: 18px 18px 6px 6px; background: linear-gradient(180deg, #B8B8B8, #6E6E6E); }
      .after .bar { background: linear-gradient(180deg, ${ACCENT}, #8CC400); box-shadow: 0 0 26px ${ACCENT}AA; }
      .badge { display: flex; align-items: center; gap: 14px; padding: 12px 22px 12px 14px; border-radius: 999px; background: rgba(18,18,18,0.82); border: 1px solid rgba(255,255,255,0.14); }
      .badge .name { font-family: Montserrat, sans-serif; font-weight: 700; font-size: 42px; color: #fff; white-space: nowrap; }
      #hook { position: absolute; left: 0; top: 192px; width: 1080px; display: flex; justify-content: center; }
      #hook .card { ${tierCss({ ...s.hook, gradient: undefined })} text-shadow: none; text-align: center; line-height: 1.12; background: #fff; border-radius: 24px; padding: 22px 34px; max-width: 900px; box-shadow: 0 18px 50px rgba(0,0,0,0.35); }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${n(duration)}" data-width="1080" data-height="1920">
      <video id="picture" class="clip" data-start="0" data-duration="${n(duration)}" data-track-index="0" src="assets/picture.mp4" playsinline data-has-audio="true"></video>
      ${overlays.join("\n      ")}
      ${await sfxTags(sounds, dir, duration)}
      <audio id="music" class="clip" data-start="0" data-duration="${n(duration)}" data-track-index="1" data-media-start="${n(music.start)}" data-volume="0.3" data-fade-in="0.6" data-fade-out="1.5" src="assets/${musicFile}"></audio>
      ${hook ? `<div id="hook" class="clip" data-start="0" data-duration="2.5" data-track-index="4"><div class="card">${esc(hook)}</div></div>` : ""}
      ${gfx.join("\n      ")}
      ${captions.join("\n      ")}
    </div>
    <script>
      // Shrink a caption row only as far as it needs to fit; below 60% it wraps instead of becoming fine print.
      function fit() {
        document.querySelectorAll(".row").forEach((row) => {
          const size = parseFloat(getComputedStyle(row).fontSize);
          const k = Math.min(1, ${WIDTH} / row.scrollWidth);
          if (k < 0.6) { row.style.fontSize = size * 0.6 + "px"; row.style.flexWrap = "wrap"; }
          else row.style.fontSize = size * k + "px";
        });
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

/** A HyperFrames project per reel in `previewDir`; returns their folders. */
export async function buildPreviews(candidates: Candidate[], reelsDir: string, previewDir: string, log: (line: string) => void): Promise<string[]> {
  await warnStandIns(candidates, log);
  const serveUrl = await bundleReel(reelsDir, log);
  const dirs: string[] = [];
  for (const c of candidates) {
    const dir = join(previewDir, finalName(c));
    const { props, bgm, energy } = await reelProps(c);
    const picture = `${stem(c)}.picture.mp4`;
    await renderReel(c, serveUrl, props, picture, log);
    const music = await clipMusic(c, bgm, energy, props.duration, log);
    await writeProject(c, dir, picture, music);
    log(`preview #${c.rank}: ${dir}`);
    dirs.push(dir);
  }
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
    const out = join(finalDir, `${basename(dir)}.mp4`);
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
