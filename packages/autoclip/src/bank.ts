/**
 * The motion graphics bank: subtle templates that sit around the speaker, each
 * made for one kind of story beat (a reveal, a number, a list, a contrast, a
 * memory, a feeling), with its own motion and sound. Claude picks per beat and
 * varies them across the reels of a video (see MOTION_BANK.md in the skill).
 * Every template is HTML + GSAP on a HyperFrames timeline.
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { GRAPHIC_Y, SHADOW, head, place, type Frame } from "./look.ts";
import { segmentAt } from "./motion.ts";
import { matte } from "./reframe.ts";
import { exists, run } from "./shared.ts";
import type { Segment } from "./types.ts";

export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const n = (x: number) => Number(x.toFixed(3));
export const compact = (v: number) => (v < 1000 ? Math.round(v).toLocaleString("en-US") : new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(v));

/** One accent colour per reel; varied across a video's reels so they do not all look alike. */
export const ACCENTS = { lime: "#D7FF3A", amber: "#FFB23E", cyan: "#3EE0FF", coral: "#FF6B5A", violet: "#B48CFF", white: "#FFFFFF" } as const;
export type Accent = keyof typeof ACCENTS;

/** Single-stroke icons (24×24) for stickers, so they can draw themselves on. */
export const ICONS: Record<string, string[]> = {
  heart: ["M12 21s-7-4.5-9.5-9A5.5 5.5 0 0 1 12 6a5.5 5.5 0 0 1 9.5 6C19 16.5 12 21 12 21z"],
  clock: ["M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z", "M12 7v5l3 2"],
  coin: ["M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z", "M14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.5 0-2.5.8-2.5 2s1 1.6 2.5 2 2.5.8 2.5 2-1 2-2.5 2c-1 0-2-.5-2.5-1.5", "M12 6.5v1.5", "M12 16v1.5"],
  phone: ["M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z", "M11 18h2"],
  fire: ["M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-3 2-4 2-7 2 1 3 3 3 5 0-3-1-6 0-9z"],
  bolt: ["M13 2L4 14h7l-1 8 9-12h-7z"],
  eye: ["M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z", "M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6z"],
  crown: ["M3 18h18", "M3 18L2 7l6 4 4-7 4 7 6-4-1 11"],
  shield: ["M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"],
  trend: ["M3 17l6-6 4 4 8-8", "M15 7h6v6"],
  warning: ["M12 3l9.5 17h-19z", "M12 10v4.5", "M12 17.5v.5"],
  home: ["M3 11l9-7 9 7", "M5 10v10h14V10", "M10 20v-6h4v6"],
};

const chunkRef = z.number().int().min(0);
const label = z.string().max(28).default("");
/** What Claude writes in captions.json `graphics`: one entry per beat, from the bank. */
export const Graphic = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("ring"), i: chunkRef }),
  z.object({ kind: z.literal("halo"), i: chunkRef }),
  z.object({ kind: z.literal("burst"), i: chunkRef }),
  z.object({ kind: z.literal("focus"), i: chunkRef, label }),
  z.object({ kind: z.literal("outline"), i: chunkRef }),
  z.object({ kind: z.literal("punch"), i: chunkRef }),
  z.object({ kind: z.literal("dial"), i: chunkRef }),
  z.object({ kind: z.literal("pulse"), i: chunkRef }),
  z.object({ kind: z.literal("sticker"), i: chunkRef, icon: z.enum(Object.keys(ICONS) as [string, ...string[]]) }),
  z.object({ kind: z.literal("pointer"), i: chunkRef, label: z.string().min(1).max(16) }),
  z.object({ kind: z.literal("badge"), i: chunkRef, label: z.string().min(1).max(28) }),
  z.object({ kind: z.literal("counter"), i: chunkRef, to: z.number(), prefix: z.string().default(""), suffix: z.string().default(""), label }),
  z.object({ kind: z.literal("list"), items: z.array(z.object({ i: chunkRef, label: z.string().min(1).max(14) })).min(2).max(5) }),
  z.object({ kind: z.literal("versus"), i: chunkRef, j: chunkRef.optional(), left: z.string().min(1).max(12), right: z.string().min(1).max(12) }),
  z.object({ kind: z.literal("flashback"), i: chunkRef, j: chunkRef.optional(), label }),
  z.object({
    kind: z.literal("compare"), i: chunkRef, j: chunkRef, prefix: z.string().default(""), suffix: z.string().default(""),
    before: z.object({ label, value: z.number().nonnegative() }), after: z.object({ label, value: z.number().nonnegative() }),
  }),
]);
export type GraphicSpec = z.infer<typeof Graphic>;
export type Kind = GraphicSpec["kind"];
/** A graphic placed in reel time: `start`/`end`, plus `at` (a second moment) or `ats` (one per list item). */
export type Timed = GraphicSpec & { start: number; end: number; at: number; ats: number[] };

/** Reel times for a graphic from the chunks it points at. */
export function timed(g: GraphicSpec, chunk: (i: number) => { start: number; end: number }): Timed {
  if (g.kind === "list") {
    const ats = g.items.map((x) => chunk(x.i).start);
    return { ...g, start: ats[0], end: chunk(g.items.at(-1)!.i).end + 1, at: ats[0], ats };
  }
  const k = chunk(g.i);
  const j = "j" in g && g.j !== undefined ? chunk(g.j) : undefined;
  if (g.kind === "compare") return { ...g, start: k.start, end: Math.max(j!.end + 1.2, j!.start + 2.5), at: j!.start, ats: [] };
  if (g.kind === "flashback") return { ...g, start: k.start, end: (j ?? k).end + 0.3, at: k.start, ats: [] };
  if (g.kind === "versus") return { ...g, start: k.start, end: Math.max((j ?? k).end + 0.8, k.start + 2.6), at: j?.start ?? k.start + 0.6, ats: [] };
  return { ...g, start: k.start, end: Math.max(k.end + 0.6, k.start + 2.2), at: k.start, ats: [] };
}

/**
 * The sound kit, synthesised with ffmpeg so there is nothing to license or
 * download. Kept quiet; they sit under the voice.
 */
const SFX = {
  whoosh: "aevalsrc=exprs='(random(0)*2-1)*pow(sin(PI*t/0.3),2)':d=0.3:s=44100,highpass=f=400,lowpass=f=3000",
  swish: "aevalsrc=exprs='(random(0)*2-1)*pow(sin(PI*t/0.55),2)':d=0.55:s=44100,highpass=f=300,lowpass=f=2200",
  chime: "aevalsrc=exprs='0.35*(sin(2*PI*1568*t)+0.6*sin(2*PI*2352*t))*exp(-6*t)*min(1,t*80)':d=0.9:s=44100",
  shimmer: "aevalsrc=exprs='0.22*(sin(2*PI*2093*t)+sin(2*PI*2637*t)+sin(2*PI*3136*t))*exp(-3*t)*min(1,t*10)*(0.6+0.4*sin(2*PI*9*t))':d=1.2:s=44100",
  pop: "aevalsrc=exprs='0.8*sin(2*PI*t*(1100-700*min(t*14,1)))*exp(-30*t)*min(1,t*400)':d=0.22:s=44100",
  tick: "aevalsrc=exprs='0.7*sin(2*PI*3200*t)*exp(-90*t)':d=0.06:s=44100",
  thump: "aevalsrc=exprs='0.95*sin(2*PI*(48*t+3*(1-exp(-20*t))))*exp(-6*t)*min(1,t*300)':d=0.7:s=44100,lowpass=f=240",
  shutter: "aevalsrc=exprs='(random(0)*2-1)*(exp(-120*t)+0.8*exp(-120*max(0,t-0.07))*gt(t,0.07))':d=0.18:s=44100,highpass=f=1500",
  scribble: "aevalsrc=exprs='(random(0)*2-1)*0.5*(0.5+0.5*sin(2*PI*18*t))*sqrt(sin(PI*t/0.5))':d=0.5:s=44100,highpass=f=1500,lowpass=f=5000",
  heartbeat: "aevalsrc=exprs='0.9*sin(2*PI*55*t)*(exp(-18*t)+0.8*exp(-18*max(0,t-0.22))*gt(t,0.22))':d=0.7:s=44100",
  rewind: "aevalsrc=exprs='0.4*sin(2*PI*(700*t-500*t*t))*exp(-3*t)*min(1,t*60)':d=0.5:s=44100,lowpass=f=2000",
  rise: "aevalsrc=exprs='0.35*sin(2*PI*(200*t+450*t*t))*min(1,t*8)*exp(-6*max(0,t-0.55))':d=0.75:s=44100",
};
export type Sfx = keyof typeof SFX;
export type Sound = { name: Sfx; at: number; volume: number };

/** The sounds as audio clips, writing each one used into the project's assets. */
export async function sfxTags(sounds: Sound[], dir: string, duration: number): Promise<string> {
  const tags: string[] = [];
  for (const [k, { name, at, volume }] of sounds.filter((x) => x.at < duration - 0.1).entries()) {
    const file = join(dir, "assets", `sfx-${name}.wav`);
    if (!(await exists(file))) await run("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", SFX[name], "-ac", "1", file]);
    const len = Number(SFX[name].match(/:d=([\d.]+)/)![1]);
    tags.push(`<audio id="sfx-${k}" class="clip" data-start="${n(at)}" data-duration="${n(Math.min(len, duration - at))}" data-track-index="${100 + k}" data-volume="${volume}" src="assets/sfx-${name}.wav"></audio>`);
  }
  return tags.join("\n      ");
}

/** What a template needs from the reel it is drawn into. */
export type Ctx = {
  dir: string; picture: string; frame: Frame; segments: Segment[]; duration: number; accent: string;
  tweens: string[]; overlays: string[]; sounds: Sound[];
};

/** The CSS every template draws with, in the reel's accent. */
export const bankCss = (a: string) => `
      .stage { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; pointer-events: none; -webkit-mask-size: 100% 100%; mask-size: 100% 100%; }
      .stage svg { position: absolute; left: 0; top: 0; overflow: visible; }
      .graphic { position: absolute; }
      .centred { transform: translate(-50%, -50%); }
      .standing { transform: translate(-50%, -100%); }
      .g { filter: drop-shadow(0 6px 18px rgba(0,0,0,0.5)); }
      .glow { filter: drop-shadow(0 0 10px ${a}99); }
      .line { fill: none; stroke: ${a}; stroke-width: 5; stroke-linecap: round; stroke-linejoin: round; }
      .thin { fill: none; stroke: rgba(255,255,255,0.75); stroke-width: 2.5; stroke-linecap: round; }
      .white { fill: none; stroke: #fff; stroke-width: 6; stroke-linecap: round; stroke-linejoin: round; }
      .mono { position: absolute; inset: 0; backdrop-filter: grayscale(1) contrast(1.2) brightness(0.97); background: radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,0.6) 100%); }
      .grain { background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='f'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.16 0'/></filter><rect width='240' height='240' filter='url(%23f)'/></svg>"), radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,0.6) 100%); }
      .warm { position: absolute; inset: 0; background: radial-gradient(ellipse at 30% 25%, ${a}55 0%, transparent 60%); mix-blend-mode: screen; }
      .disc { position: absolute; border-radius: 50%; background: radial-gradient(circle, ${a} 0%, ${a}CC 30%, ${a}44 52%, transparent 70%); filter: blur(14px); }
      .ripple { position: absolute; border-radius: 50%; border: 3px solid ${a}; }
      .kicker { font-family: Montserrat, sans-serif; font-weight: 700; font-size: 26px; line-height: 1.1; color: rgba(255,255,255,0.88); text-shadow: ${SHADOW}; }
      .tag { font-family: Montserrat, sans-serif; font-weight: 800; font-size: 34px; color: #fff; text-shadow: ${SHADOW}; white-space: nowrap; letter-spacing: 0.02em; }
      .accent { color: ${a}; }
      .num { font-family: Montserrat, sans-serif; font-weight: 900; font-size: 88px; line-height: 1; color: ${a}; text-shadow: 0 0 24px ${a}88, ${SHADOW}; white-space: nowrap; }
      .bars { display: flex; align-items: flex-end; gap: 12px; }
      .col { width: 130px; display: flex; flex-direction: column; align-items: center; gap: 6px; text-align: center; }
      .val { font-family: Montserrat, sans-serif; font-weight: 900; font-size: 44px; line-height: 1; color: #fff; text-shadow: ${SHADOW}; white-space: nowrap; }
      .after .val { color: ${a}; text-shadow: 0 0 24px ${a}88, ${SHADOW}; }
      .bar { width: 96px; border-radius: 18px 18px 6px 6px; background: linear-gradient(180deg, #B8B8B8, #6E6E6E); }
      .after .bar { background: linear-gradient(180deg, ${a}, ${a}AA); box-shadow: 0 0 26px ${a}AA; }
      .pill { display: flex; align-items: center; gap: 16px; padding: 12px 28px 12px 12px; border-radius: 999px; background: rgba(18,18,18,0.82); border: 1px solid rgba(255,255,255,0.14); margin-bottom: 14px; }
      .dot { width: 60px; height: 60px; border-radius: 50%; background: ${a}; color: #111; font: 900 34px Montserrat, sans-serif; display: flex; align-items: center; justify-content: center; }
      .badge .name { font-family: Montserrat, sans-serif; font-weight: 700; font-size: 42px; color: #fff; white-space: nowrap; }
      .chip { width: 184px; height: 184px; border-radius: 50%; background: rgba(18,18,18,0.78); border: 2px solid ${a}66; display: flex; align-items: center; justify-content: center; }
      .rec { display: flex; align-items: center; gap: 12px; font: 800 32px Montserrat, sans-serif; color: #fff; letter-spacing: 0.12em; text-shadow: ${SHADOW}; }
      .rec i { width: 20px; height: 20px; border-radius: 50%; background: #FF3B30; display: inline-block; }
      .hand { font-family: Montserrat, sans-serif; font-style: italic; font-weight: 800; font-size: 56px; color: ${a}; text-shadow: ${SHADOW}; white-space: nowrap; }`;

const shotOf = (c: Ctx, t: number) => segmentAt(c.segments, t + 0.01);
/** When the camera next changes after t: graphics tied to the head end there. */
const shotEnd = (c: Ctx, t: number) => c.segments.find((s) => s.start > t && s.shot !== shotOf(c, t)?.shot)?.start ?? Infinity;
/** The side of the frame with more room beside the head, and a centre x for something placed there. */
const beside = (h: { cx: number; r: number }, pad: number) => (h.cx < 540 ? Math.min(1080 - pad, (h.cx + h.r + 1080) / 2) : Math.max(pad, (h.cx - h.r) / 2));
const layer = (id: string, start: number, len: number, track: number, cls: string, style: string, body: string) =>
  `<div id="${id}" class="clip ${cls}" data-start="${n(start)}" data-duration="${n(len)}" data-track-index="${track}" style="${style}">${body}</div>`;
const svg = (body: string, cls = "") => `<svg class="${cls}" width="1080" height="1920" viewBox="0 0 1080 1920">${body}</svg>`;
/** A mask that is clear wherever the person is across [start, start+len], so the layer passes behind them. */
async function behind(c: Ctx, id: string, start: number, len: number): Promise<string> {
  const mask = `assets/${id}-mask.png`;
  await matte(c.picture, [0.15, 0.4, 0.65, 0.9].map((f) => start + f * len), join(c.dir, mask), () => {});
  return `-webkit-mask-image: url(${mask}); mask-image: url(${mask});`;
}

/** One graphic as HTML, pushing its tweens, overlays and sounds into the context. "" when the shot cannot carry it. */
export async function renderGraphic(c: Ctx, g: Timed, i: number): Promise<string> {
  const id = `gfx-${i}`;
  const T = (...s: string[]) => c.tweens.push(...s);
  const S = (name: Sfx, at: number, volume: number) => c.sounds.push({ name, at, volume });
  const start = g.start;
  const end = Math.min(g.end, c.duration);
  const h = head(c.frame, shotOf(c, start));
  const track = 30 + i;
  /** How long a head-bound graphic can run: its cap, its chunk, and the shot it starts in. */
  const span = (cap: number) => Math.min(cap, end - start, shotEnd(c, start) - start);
  const fadeOut = (sel: string, len: number) => T(`tl.to("${sel}", { opacity: 0, duration: 0.35, ease: "power2.in" }, ${n(start + len - 0.35)});`);

  switch (g.kind) {
    case "ring": {
      // An orbit ring with tick marks draws itself around the head and turns, passing behind hair and shoulders.
      const len = span(3);
      if (!h || len < 1.2) return "";
      const r = Math.round(h.r * 1.35);
      const ticks = Array.from({ length: 24 }, (_, k) => {
        const a = (k / 24) * Math.PI * 2;
        const out = r + (k % 3 ? 26 : 36);
        return `<line class="thin tk" x1="${n(h.cx + Math.cos(a) * (r + 16))}" y1="${n(h.cy + Math.sin(a) * (r + 16))}" x2="${n(h.cx + Math.cos(a) * out)}" y2="${n(h.cy + Math.sin(a) * out)}"/>`;
      }).join("");
      const o = `transformOrigin: "${n(h.cx)}px ${n(h.cy)}px"`;
      T(
        `tl.fromTo("#${id} g", { opacity: 0, scale: 0.88, rotation: -40, ${o} }, { opacity: 1, scale: 1, rotation: 0, duration: 0.6, ease: "power3.out" }, ${n(start)});`,
        `tl.to("#${id} g", { rotation: 25, duration: ${n(Math.max(0.1, len - 0.6))}, ease: "none" }, ${n(start + 0.6)});`,
        `tl.fromTo("#${id} .arc", { strokeDashoffset: 0.72 }, { strokeDashoffset: 0, duration: 0.7, ease: "power2.out" }, ${n(start)});`,
        `tl.fromTo("#${id} .tk", { opacity: 0 }, { opacity: 1, duration: 0.2, stagger: 0.015 }, ${n(start + 0.1)});`,
      );
      fadeOut(`#${id} g`, len);
      S("swish", start, 0.22);
      S("chime", start + 0.12, 0.16);
      return layer(id, start, len, track, "stage", await behind(c, id, start, len), svg(`<g><circle class="line arc" cx="${n(h.cx)}" cy="${n(h.cy)}" r="${r}" pathLength="1" stroke-dasharray="0.72 1" transform="rotate(-140 ${n(h.cx)} ${n(h.cy)})"/>${ticks}</g>`, "glow"));
    }
    case "halo": {
      // A soft disc of light blooms behind the head and breathes, with one ripple going out: a quiet, wise line.
      const len = span(3.5);
      if (!h || len < 1.2) return "";
      const R = h.r * 1.6;
      const box = `left: ${n(h.cx - R)}px; top: ${n(h.cy - R)}px; width: ${n(2 * R)}px; height: ${n(2 * R)}px`;
      T(
        `tl.fromTo("#${id} .disc", { opacity: 0, scale: 0.6 }, { opacity: 0.95, scale: 1, duration: 0.8, ease: "power2.out" }, ${n(start)});`,
        `tl.to("#${id} .disc", { scale: 1.07, duration: ${n(Math.max(0.2, len - 1.2))}, ease: "sine.inOut" }, ${n(start + 0.8)});`,
        `tl.fromTo("#${id} .ripple", { opacity: 0.9, scale: 0.75 }, { opacity: 0, scale: 1.5, duration: 1.3, ease: "power2.out" }, ${n(start + 0.15)});`,
      );
      fadeOut(`#${id} .disc`, len);
      S("shimmer", start, 0.16);
      return layer(id, start, len, track, "stage", await behind(c, id, start, len), `<div class="disc" style="${box}"></div><div class="ripple" style="${box}"></div>`);
    }
    case "burst": {
      // Speed lines shoot out from behind the head and away: a bold claim, a hype moment, a shock.
      const len = span(1.6);
      if (!h || len < 1) return "";
      const lines = Array.from({ length: 32 }, (_, k) => {
        const a = (k / 32) * Math.PI * 2 + 0.05;
        const [r1, r2] = [h.r * 1.2, h.r * (k % 2 ? 1.75 : 2.05)];
        return `<path class="${k % 3 ? "thin" : "line"}" d="M${n(h.cx + Math.cos(a) * r1)} ${n(h.cy + Math.sin(a) * r1)} L${n(h.cx + Math.cos(a) * r2)} ${n(h.cy + Math.sin(a) * r2)}" pathLength="1" stroke-dasharray="1"/>`;
      }).join("");
      T(
        `tl.fromTo("#${id} path", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.3, ease: "power3.out", stagger: 0.006 }, ${n(start)});`,
        `tl.to("#${id} path", { strokeDashoffset: -1, duration: 0.5, ease: "power2.in", stagger: 0.006 }, ${n(start + Math.min(0.7, len - 0.6))});`,
      );
      S("thump", start, 0.4);
      S("whoosh", start, 0.14);
      return layer(id, start, len, track, "stage", await behind(c, id, start, len), svg(lines, "glow"));
    }
    case "focus": {
      // Viewfinder corners snap in around the face, with a small REC tag: "listen to this".
      const len = span(2.6);
      if (!h || len < 1.2) return "";
      const B = h.r * 0.95;
      const [x0, y0, x1, y1] = [h.cx - B, h.cy - B, h.cx + B, h.cy + B * 1.05];
      const L = B * 0.32;
      const corners = [`M${x0} ${y0 + L}V${y0}H${x0 + L}`, `M${x1 - L} ${y0}H${x1}V${y0 + L}`, `M${x1} ${y1 - L}V${y1}H${x1 - L}`, `M${x0 + L} ${y1}H${x0}V${y1 - L}`].map((d) => `<path class="white" d="${d}"/>`).join("");
      const o = `transformOrigin: "${n(h.cx)}px ${n(h.cy)}px"`;
      T(
        `tl.fromTo("#${id} g", { opacity: 0, scale: 1.3, ${o} }, { opacity: 1, scale: 1, duration: 0.3, ease: "back.out(2)" }, ${n(start)});`,
        `tl.fromTo("#${id} .rec", { opacity: 0 }, { opacity: 1, duration: 0.2 }, ${n(start + 0.25)});`,
        `tl.to("#${id} .rec i", { opacity: 0.2, duration: 0.4, repeat: ${Math.max(1, Math.floor(len / 0.8))}, yoyo: true, ease: "none" }, ${n(start + 0.4)});`,
      );
      fadeOut(`#${id} g, #${id} .rec`, len);
      S("shutter", start, 0.3);
      return layer(id, start, len, track, "stage", "", svg(`<g>${corners}</g>`) + `<div class="rec" style="position: absolute; left: ${n(x0 + 22)}px; top: ${n(y0 + 18)}px"><i></i>${esc(g.label || "REC")}</div>`);
    }
    case "outline": {
      // A glowing line traces the speaker's silhouette, up one side, over the head and down the other: the spotlight is on them.
      const len = span(2);
      if (!h || len < 1.2) return "";
      const mask = join(c.dir, "assets", `${id}-outline.png`);
      await matte(c.picture, [start + 0.15], mask, () => {});
      const { d } = JSON.parse(await readFile(`${mask}.json`, "utf8")) as { d: string };
      if (!d) return "";
      T(
        `tl.fromTo("#${id} path", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.9, ease: "power2.inOut" }, ${n(start)});`,
        `tl.fromTo("#${id} path", { opacity: 1 }, { opacity: 0.6, duration: 0.5, repeat: 1, yoyo: true, ease: "sine.inOut" }, ${n(start + 0.9)});`,
      );
      fadeOut(`#${id} path`, len);
      S("swish", start, 0.2);
      S("shimmer", start + 0.6, 0.12);
      return layer(id, start, len, track, "stage", "", svg(`<path class="line" d="${d}" pathLength="1" stroke-dasharray="1"/>`, "glow"));
    }
    case "punch": {
      // The picture snaps in close and drains to black and white for the line, then lets go: a hard truth.
      const len = span(2.2);
      if (len < 0.8) return "";
      const origin = h ? `${n((h.cx / 1080) * 100)}% ${n((h.cy / 1920) * 100)}%` : "50% 40%";
      c.overlays.push(layer(`${id}-mono`, start, len, 8 + i, "mono", "opacity: 0", ""));
      T(
        `tl.to("#picture", { scale: 1.28, transformOrigin: "${origin}", duration: 0.16, ease: "power3.out" }, ${n(start)});`,
        `tl.to("#picture", { scale: 1, duration: 0.3, ease: "power2.inOut" }, ${n(start + len - 0.3)});`,
        `tl.fromTo("#${id}-mono", { opacity: 0 }, { opacity: 1, duration: 0.08 }, ${n(start)});`,
        `tl.to("#${id}-mono", { opacity: 0, duration: 0.3 }, ${n(start + len - 0.3)});`,
      );
      S("thump", start, 0.45);
      return "";
    }
    case "dial": {
      // A stopwatch beside the head drains as the line plays, its hand ticking round: time running out.
      const len = span(3.2);
      if (!h || len < 1.4) return "";
      const [x, y, R] = [beside(h, 130), h.cy - h.r * 0.45, 70];
      const ticks = Array.from({ length: 12 }, (_, k) => {
        const a = (k / 12) * Math.PI * 2;
        return `<line class="thin" x1="${n(Math.cos(a) * (R - 18))}" y1="${n(Math.sin(a) * (R - 18))}" x2="${n(Math.cos(a) * (R - 8))}" y2="${n(Math.sin(a) * (R - 8))}"/>`;
      }).join("");
      const watch = `<svg width="200" height="230" viewBox="-100 -130 200 230"><rect x="-14" y="${-R - 34}" width="28" height="18" rx="5" fill="${c.accent}"/>`
        + `<circle r="${R + 12}" fill="rgba(18,18,18,0.82)" stroke="rgba(255,255,255,0.18)" stroke-width="2"/><circle r="${R}" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="10"/>`
        + `<circle class="line arc" style="stroke-width: 10" r="${R}" pathLength="1" stroke-dasharray="1" transform="rotate(-90)"/>${ticks}<line class="white hand" x1="0" y1="0" x2="0" y2="${-R + 22}" style="stroke-width: 5"/><circle r="7" fill="#fff"/></svg>`;
      T(
        `tl.fromTo("#${id} .g", { opacity: 0, scale: 0.6, rotation: -15 }, { opacity: 1, scale: 1, rotation: 0, duration: 0.45, ease: "back.out(1.8)" }, ${n(start)});`,
        `tl.fromTo("#${id} .arc", { strokeDashoffset: 0 }, { strokeDashoffset: 0.9, duration: ${n(len - 0.4)}, ease: "none" }, ${n(start + 0.2)});`,
        `tl.fromTo("#${id} .hand", { rotation: 0, svgOrigin: "0 0" }, { rotation: ${Math.round((len - 0.4) / 0.5) * 30}, duration: ${n(len - 0.4)}, ease: "steps(${Math.max(1, Math.round((len - 0.4) / 0.5))})" }, ${n(start + 0.2)});`,
      );
      fadeOut(`#${id} .g`, len);
      for (let t = start + 0.3; t < start + len - 0.3; t += 0.5) S("tick", t, 0.14);
      return layer(id, start, len, track, "graphic centred", `left: ${n(x)}px; top: ${n(y)}px`, `<div class="g">${watch}</div>`);
    }
    case "pulse": {
      // A heartbeat line runs across behind the speaker, spiking on either side of the head: love, life, feeling.
      const len = span(2.6);
      if (!h || len < 1.4) return "";
      const y = h.cy - h.r * 0.1;
      const spike = (x: number) => `L${n(x - 60)} ${n(y)} L${n(x - 42)} ${n(y - 16)} L${n(x - 30)} ${n(y)} L${n(x - 14)} ${n(y)} L${n(x)} ${n(y - 130)} L${n(x + 16)} ${n(y + 64)} L${n(x + 30)} ${n(y)}`;
      const [x1, x2] = [Math.max(110, h.cx - h.r * 1.45), Math.min(970, h.cx + h.r * 1.45)];
      const draw = 1.4;
      T(
        `tl.fromTo("#${id} path", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: ${draw}, ease: "none" }, ${n(start)});`,
      );
      fadeOut(`#${id} path`, len);
      S("heartbeat", start + (draw * x1) / 1080 - 0.05, 0.35);
      S("heartbeat", start + (draw * x2) / 1080 - 0.05, 0.3);
      return layer(id, start, len, track, "stage", await behind(c, id, start, len), svg(`<path class="line" d="M0 ${n(y)} ${spike(x1)} ${spike(x2)} L1080 ${n(y)}" pathLength="1" stroke-dasharray="1"/>`, "glow"));
    }
    case "sticker": {
      // An icon pops in beside the head and draws itself, floating: the object or feeling just named.
      const len = end - start;
      const [x, y] = h ? [beside(h, 120), h.cy - h.r * 0.7] : [540, GRAPHIC_Y[c.frame]];
      T(
        `tl.fromTo("#${id} .chip", { scale: 0, rotation: -20 }, { scale: 1, rotation: 0, duration: 0.5, ease: "back.out(2.2)" }, ${n(start)});`,
        `tl.fromTo("#${id} path", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.6, ease: "power2.out" }, ${n(start + 0.15)});`,
        `tl.to("#${id} .g", { y: -10, duration: ${n(Math.max(0.2, len - 0.9))}, ease: "sine.inOut" }, ${n(start + 0.5)});`,
      );
      fadeOut(`#${id} .g`, len);
      S("pop", start + 0.02, 0.3);
      const icon = `<svg width="104" height="104" viewBox="0 0 24 24" fill="none" stroke="${c.accent}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${(ICONS[g.icon] ?? ICONS.heart).map((d) => `<path d="${d}" pathLength="1" stroke-dasharray="1"/>`).join("")}</svg>`;
      return layer(id, start, len, track, "graphic centred", `left: ${n(x)}px; top: ${n(y)}px`, `<div class="g"><div class="chip">${icon}</div></div>`);
    }
    case "pointer": {
      // A hand-drawn arrow sweeps in from the side to the speaker, with a short note: calling him out.
      const len = span(2.8);
      if (!h || len < 1.2) return "";
      const right = h.cx < 540;
      const sx = beside(h, 150);
      const sy = h.cy - h.r * 1.15;
      const a = Math.atan2(sy - h.cy, sx - h.cx);
      const [ex, ey] = [h.cx + Math.cos(a) * h.r * 0.95, h.cy + Math.sin(a) * h.r * 0.95];
      const [mx, my] = [(sx + ex) / 2 + (right ? 40 : -40), (sy + ey) / 2 - 60];
      const back = Math.atan2(ey - my, ex - mx) + Math.PI;
      const wing = (d: number) => `M${n(ex)} ${n(ey)} L${n(ex + Math.cos(back + d) * 46)} ${n(ey + Math.sin(back + d) * 46)}`;
      T(
        `tl.fromTo("#${id} .shaft", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.5, ease: "power2.inOut" }, ${n(start + 0.1)});`,
        `tl.fromTo("#${id} .wing", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.15 }, ${n(start + 0.55)});`,
        `tl.fromTo("#${id} .hand", { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.3, ease: "power3.out" }, ${n(start)});`,
      );
      fadeOut(`#${id} svg, #${id} .hand`, len);
      S("scribble", start + 0.1, 0.22);
      const paths = `<path class="line shaft" d="M${n(sx)} ${n(sy + 30)} Q${n(mx)} ${n(my)} ${n(ex)} ${n(ey)}" pathLength="1" stroke-dasharray="1"/><path class="line wing" d="${wing(0.5)}" pathLength="1" stroke-dasharray="1"/><path class="line wing" d="${wing(-0.5)}" pathLength="1" stroke-dasharray="1"/>`;
      return layer(id, start, len, track, "stage", "", svg(paths, "glow") + `<div class="hand" style="position: absolute; left: ${n(sx)}px; top: ${n(sy - 40)}px; transform: translate(-50%, -50%)">${esc(g.label)}</div>`);
    }
    case "badge": {
      // The speaker's name tag floats just above the head.
      const len = end - start;
      T(
        `tl.fromTo("#${id} .g", { opacity: 0, y: 24, scale: 0.85 }, { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: "back.out(1.4)" }, ${n(start)});`,
        `tl.fromTo("#${id} .name", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 0.45, ease: "power3.out" }, ${n(start + 0.15)});`,
        `tl.fromTo("#${id} .tick", { scale: 0 }, { scale: 1, duration: 0.35, ease: "back.out(2.5)" }, ${n(start + 0.5)});`,
      );
      fadeOut(`#${id} .g`, len);
      S("pop", start + 0.05, 0.3);
      const top = h ? Math.max(70, h.cy - h.r - 60) : GRAPHIC_Y[c.frame];
      return layer(id, start, len, track, "graphic centred", `left: ${n(h?.cx ?? 540)}px; top: ${n(top)}px`, `<div class="g pill badge" style="margin: 0"><svg viewBox="0 0 28 20" width="54" height="38"><rect width="28" height="20" rx="5" fill="#FF0033"/><path d="M11 6l7 4-7 4z" fill="#fff"/></svg><span class="name">${esc(g.label)}</span><svg class="tick" viewBox="0 0 24 24" width="36" height="36"><circle cx="12" cy="12" r="11" fill="#3EA6FF"/><path d="M7 12.5l3.2 3L17 9" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></div>`);
    }
    case "counter": {
      // The number counts up beside the head as it is said, with a small label under it.
      const len = end - start;
      // Above the head, where the whole number fits, and counted in full: 18,628 days, not 18.6K.
      const [x, y] = h ? [Math.min(820, Math.max(260, h.cx)), Math.max(150, h.cy - h.r * 1.45)] : [540, GRAPHIC_Y[c.frame]];
      T(
        `tl.fromTo("#${id} .g", { opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1, duration: 0.45, ease: "back.out(1.8)" }, ${n(start)});`,
        `count("#${id} .num", ${g.to}, ${JSON.stringify(g.prefix)}, ${JSON.stringify(g.suffix)}, ${n(start + 0.1)}, 1.2);`,
      );
      fadeOut(`#${id} .g`, len);
      S("rise", start, 0.16);
      S("pop", start + 1.3, 0.22);
      return layer(id, start, len, track, "graphic centred", `left: ${n(x)}px; top: ${n(y)}px`, `<div class="g" style="text-align: center"><div class="num">${esc(g.prefix + g.to.toLocaleString("en-US") + g.suffix)}</div>${g.label ? `<div class="kicker" style="margin-top: 8px">${esc(g.label)}</div>` : ""}</div>`);
    }
    case "list": {
      // Numbered tags stack beside the speaker as each item is said; earlier ones dim.
      const len = end - start;
      const right = !!h && h.cx < 540;
      const x = h ? beside(h, 190) : 200;
      const top = h ? h.cy - h.r * 0.7 : 600;
      g.ats.forEach((t, k) => {
        T(`tl.fromTo("#${id} .item-${k}", { opacity: 0, x: ${right ? 40 : -40} }, { opacity: 1, x: 0, duration: 0.35, ease: "power3.out" }, ${n(t)});`);
        if (k) T(`tl.to("#${id} .item-${k - 1}", { opacity: 0.55, duration: 0.3 }, ${n(t)});`);
        S("pop", t, 0.22);
      });
      fadeOut(`#${id} .g`, len);
      const items = g.items.map((it, k) => `<div class="pill item-${k}" style="opacity: 0"><span class="dot">${k + 1}</span><span class="tag" style="font-size: 42px">${esc(it.label)}</span></div>`).join("");
      return layer(id, start, len, track, "graphic", `left: ${n(x)}px; top: ${n(top)}px; transform: translateX(-50%)`, `<div class="g">${items}</div>`);
    }
    case "versus": {
      // Two words face off above the head, one each side, the second answering the first: a contrast.
      const len = end - start;
      const cx = h?.cx ?? 540;
      const y = h ? Math.max(120, h.cy - h.r * 1.35) : GRAPHIC_Y[c.frame];
      T(
        `tl.fromTo("#${id} .l", { opacity: 0, x: -60 }, { opacity: 1, x: 0, duration: 0.4, ease: "power3.out" }, ${n(start)});`,
        `tl.fromTo("#${id} .vs", { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.3, ease: "back.out(2.5)" }, ${n(g.at - 0.15)});`,
        `tl.fromTo("#${id} .r", { opacity: 0, x: 60 }, { opacity: 1, x: 0, duration: 0.4, ease: "power3.out" }, ${n(g.at)});`,
        `tl.fromTo("#${id} .u", { scaleX: 0 }, { scaleX: 1, duration: 0.35, ease: "power2.out" }, ${n(g.at + 0.2)});`,
      );
      fadeOut(`#${id} .g`, len);
      S("swish", start, 0.18);
      S("swish", g.at, 0.18);
      const word = (cls: string, text: string, accent: boolean) =>
        `<div class="${cls}" style="text-align: center; width: 440px"><div class="tag${accent ? " accent" : ""}" style="font-size: 60px; font-weight: 900; text-transform: uppercase">${esc(text)}</div>${accent ? `<div class="u" style="height: 6px; margin: 8px auto 0; width: 60%; border-radius: 3px; background: ${c.accent}; transform-origin: left center"></div>` : ""}</div>`;
      return layer(id, start, len, track, "graphic centred", `left: ${n(cx)}px; top: ${n(y)}px`, `<div class="g" style="display: flex; align-items: center; gap: 6px">${word("l", g.left, false)}<div class="vs kicker" style="font-size: 30px">vs</div>${word("r", g.right, true)}</div>`);
    }
    case "flashback": {
      // A memory: black and white with film grain and a vignette, a small rewind tag for the time it names.
      const len = end - start;
      // Grain only on the picture, so the black bands above and below stay black.
      const { box } = place(c.frame, shotOf(c, start));
      c.overlays.push(layer(`${id}-past`, start, len, 8 + i, "mono grain", `opacity: 0; inset: auto; left: ${box.left}px; top: ${box.top}px; width: ${box.width}px; height: ${box.height}px`, ""));
      T(
        `tl.fromTo("#${id}-past", { opacity: 0 }, { opacity: 1, duration: 0.35, ease: "power2.out" }, ${n(start)});`,
        `tl.fromTo("#${id}-past", { backgroundPosition: "0px 0px, 0 0" }, { backgroundPosition: "240px 160px, 0 0", duration: ${n(len)}, ease: "steps(${Math.max(4, Math.round(len * 12))})" }, ${n(start)});`,
        `tl.to("#${id}-past", { opacity: 0, duration: 0.3 }, ${n(start + len - 0.3)});`,
      );
      S("rewind", start, 0.22);
      if (!g.label) return "";
      const top = h ? Math.max(90, h.cy - h.r * 1.4) : GRAPHIC_Y[c.frame];
      T(`tl.fromTo("#${id} .g", { opacity: 0, x: -30 }, { opacity: 1, x: 0, duration: 0.35, ease: "power3.out" }, ${n(start + 0.15)});`);
      fadeOut(`#${id} .g`, len);
      return layer(id, start, len, track, "graphic", `left: 70px; top: ${n(top)}px`, `<div class="g rec"><span class="accent">◀◀</span>${esc(g.label)}</div>`);
    }
    case "compare": {
      // Two bars rise beside the speaker at chin height; the "then" plays as a black-and-white flashback.
      const max = Math.max(g.before.value, g.after.value, 1);
      const height = (v: number) => Math.max(50, Math.round((v / max) * 420));
      const cx = h ? beside(h, 160) : 180;
      const base = h ? h.cy + h.r * 0.95 : place(c.frame, shotOf(c, start)).box.top + 900;
      const col = (k: "before" | "after", at: number) => {
        const grow = k === "after" ? 1.1 : 0.7;
        T(
          `tl.fromTo("#${id} .${k}", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.35, ease: "power3.out" }, ${n(at)});`,
          `tl.fromTo("#${id} .${k} .bar", { height: 0 }, { height: ${height(g[k].value)}, duration: ${grow}, ease: "power3.out" }, ${n(at + 0.05)});`,
          `count("#${id} .${k} .val", ${g[k].value}, ${JSON.stringify(g.prefix)}, ${JSON.stringify(g.suffix)}, ${n(at + 0.05)}, ${grow}, true);`,
        );
        return `<div class="col ${k}"><div class="kicker">${esc(g[k].label)}</div><div class="val">${esc(g.prefix + compact(g[k].value) + g.suffix)}</div><div class="bar"></div></div>`;
      };
      c.overlays.push(
        layer(`${id}-past`, start, g.at + 0.4 - start, 8 + i, "mono", "opacity: 0", ""),
        layer(`${id}-now`, g.at, end - g.at, 16 + i, "warm", "opacity: 0", ""),
      );
      T(
        `tl.fromTo("#${id} .g", { opacity: 0 }, { opacity: 1, duration: 0.3 }, ${n(start)});`,
        `tl.fromTo("#${id}-past", { opacity: 0 }, { opacity: 1, duration: 0.45, ease: "power2.out" }, ${n(start)});`,
        `tl.to("#${id}-past", { opacity: 0, duration: 0.35, ease: "power2.in" }, ${n(g.at)});`,
        `tl.fromTo("#${id}-now", { opacity: 0 }, { opacity: 0.85, duration: 0.35, ease: "power2.out" }, ${n(g.at)});`,
        `tl.to("#${id}-now", { opacity: 0.35, duration: 0.9, ease: "power1.inOut" }, ${n(g.at + 0.35)});`,
        `tl.to("#${id}-now", { opacity: 0, duration: 0.35 }, ${n(end - 0.35)});`,
      );
      fadeOut(`#${id} .g`, end - start);
      S("rewind", start, 0.2);
      S("rise", g.at, 0.2);
      return layer(id, start, end - start, track, "graphic standing", `left: ${n(cx)}px; top: ${n(base)}px`, `<div class="g bars">${col("before", start)}${col("after", g.at)}</div>`);
    }
  }
}

/**
 * Warn when a video's reels lean on the same graphics, so a feed of them does
 * not look templated: no template in more than two reels, no two reels with the
 * same set, and no single accent for every reel.
 */
export function varietyWarnings(reels: { name: string; kinds: Kind[]; accent: Accent }[]): string[] {
  const out: string[] = [];
  const uses = new Map<Kind, string[]>();
  for (const r of reels) for (const k of new Set(r.kinds)) uses.set(k, [...(uses.get(k) ?? []), r.name]);
  for (const [k, names] of uses) if (names.length > 2) out.push(`"${k}" is used in ${names.length} reels (${names.join(", ")}); keep each template to two reels of a video`);
  const sets = new Map<string, string[]>();
  for (const r of reels) if (r.kinds.length) {
    const key = [...r.kinds].sort().join("+");
    sets.set(key, [...(sets.get(key) ?? []), r.name]);
  }
  for (const [key, names] of sets) if (names.length > 1) out.push(`${names.join(" and ")} use the same graphics (${key}); vary them`);
  if (reels.length > 2 && new Set(reels.map((r) => r.accent)).size === 1) out.push(`every reel uses the ${reels[0].accent} accent; vary it across the video`);
  return out;
}
