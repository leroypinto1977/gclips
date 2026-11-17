import { execFile } from "node:child_process";
import { homedir } from "node:os";
import { join } from "node:path";
import type { Layout, Segment, Shot } from "./types.ts";
import { exists, fetchOnce, run } from "./shared.ts";

/** [cx, cy, w, h, score], all fractions of the frame. */
export type Face = [number, number, number, number, number];
export type Sample = { t: number; faces: Face[] };
/** A stretch of silence, [start, end] in seconds. */
export type Pause = [number, number];

/** Breathing room kept inside the pause either side, so the first word is not clipped. */
export const PAD = 0.25;
/** How far a cut point may move to find a pause. Whisper's sentence times are often this far off. */
const REACH = 1.0;
/** Width of a full-height 9:16 crop as a fraction of a 16:9 frame (≈0.316). */
export const CROP_W = (9 / 16) / (16 / 9);

// ── pure: where to cut, how to frame ─────────────────────────────────────────

function nearest(t: number, pauses: Pause[]): Pause | undefined {
  const dist = ([s, e]: Pause) => (t < s ? s - t : t > e ? t - e : 0);
  return pauses.filter((p) => dist(p) <= REACH).sort((a, b) => dist(a) - dist(b))[0];
}

/** Clip start: just before speech resumes at the end of the nearest pause. */
export function snapIn(t: number, pauses: Pause[]): number {
  const p = nearest(t, pauses);
  return p ? Math.max(p[0], p[1] - PAD) : t - PAD;
}

/** Clip end: just after speech stops at the start of the nearest pause. */
export function snapOut(t: number, pauses: Pause[]): number {
  const p = nearest(t, pauses);
  return p ? Math.min(p[1], p[0] + PAD) : t + PAD;
}

/**
 * What to cut for a dropped sentence that Whisper places at [a, b]. Unlike a
 * clip's edges, each end only snaps to a pause that touches the sentence
 * itself: speakers often run straight from a filler into the next line with
 * no pause, and snapping outward there would eat the next line's first words.
 * Leaving a stray "okay" in is better than cutting into what the speaker meant.
 */
export function skipRange(a: number, b: number, pauses: Pause[]): [number, number] {
  const touching = pauses.filter(([s, e]) => e >= a - 0.3 && s <= b + 0.3);
  const before = touching.filter(([s]) => s <= b).sort((x, y) => Math.abs(x[0] - a) - Math.abs(y[0] - a))[0];
  const after = touching.filter(([, e]) => e >= a).sort((x, y) => Math.abs(x[1] - b) - Math.abs(y[1] - b))[0];
  const from = before ? before[0] + SKIP_PAD : a;
  const to = after ? after[1] - SKIP_PAD : b;
  return to > from ? [from, to] : [a, b];
}

/** silencedetect's log for a window starting at `from` → pauses in source time. A silence open at either edge runs to that edge. */
export function parsePauses(log: string, from: number, len: number): Pause[] {
  const out: Pause[] = [];
  let start = 0;
  let open = false;
  for (const m of log.matchAll(/silence_(start|end): ([\d.]+)/g)) {
    if (m[1] === "start") {
      start = Number(m[2]);
      open = true;
    } else {
      out.push([from + (open ? start : 0), from + Number(m[2])]);
      open = false;
    }
  }
  if (open) out.push([from + start, from + len]);
  return out;
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};

/** The faces that matter in a sample (at least 60% the width of the biggest) and the span they cover. */
function dominant(s: Sample): { n: number; left: number; right: number; bottom: number } | undefined {
  if (!s.faces.length) return undefined;
  const big = Math.max(...s.faces.map((f) => f[2]));
  const fs = s.faces.filter((f) => f[2] >= 0.6 * big);
  return {
    n: fs.length,
    left: Math.min(...fs.map((f) => f[0] - f[2] / 2)),
    right: Math.max(...fs.map((f) => f[0] + f[2] / 2)),
    bottom: Math.max(...fs.map((f) => f[1] + f[3] / 2)),
  };
}

/**
 * One layout for a whole shot, from the faces sampled inside it. A still crop
 * when the faces fit one crop width, the whole frame over a blur when they do
 * not, a centre crop when nobody was found. Cameras here are locked off, so the
 * crop never pans within a shot.
 */
export function layout(samples: Sample[]): Layout {
  const spans = samples.map(dominant).filter((d) => d !== undefined);
  if (!spans.length) return { kind: "crop", x: 0.5 };
  const n = median(spans.map((d) => d.n));
  const same = spans.filter((d) => d.n === n);
  const width = median(same.map((d) => d.right - d.left));
  // How far down the frame the faces reach (chin), so captions can sit below them.
  const y = Math.round(median(same.map((d) => d.bottom)) * 1000) / 1000;
  if (width > CROP_W * 0.85) return { kind: "fit", y };
  const x = median(same.map((d) => (d.left + d.right) / 2));
  return { kind: "crop", x: Math.min(1 - CROP_W / 2, Math.max(CROP_W / 2, x)), y };
}

/**
 * Split a clip into shots at the camera changes ffmpeg found, plus any it missed:
 * the dominant faces change count or jump sideways between samples, and the
 * next sample agrees. Samples with no faces are skipped, not treated as a change.
 * ponytail: a missed cut is placed between two samples, so up to 0.25 s off at 2 fps.
 */
export function shots(cuts: number[], samples: Sample[], duration: number): Shot[] {
  const bounds = [...cuts];
  const seen = samples.filter((s) => s.faces.length);
  const sig = (s: Sample) => dominant(s)!;
  const differs = (a: Sample, b: Sample) => {
    const [x, y] = [sig(a), sig(b)];
    return x.n !== y.n || Math.abs((x.left + x.right) / 2 - (y.left + y.right) / 2) > 0.15;
  };
  for (let i = 1; i < seen.length - 1; i++) {
    const [a, b, c] = [seen[i - 1], seen[i], seen[i + 1]];
    if (differs(a, b) && !differs(b, c) && !bounds.some((t) => t > a.t - 0.2 && t < b.t + 0.2)) bounds.push((a.t + b.t) / 2);
  }
  const edges = [0, ...bounds.filter((t) => t > 0.3 && t < duration - 0.3).sort((a, b) => a - b), duration];
  const out: Shot[] = [];
  for (let i = 0; i < edges.length - 1; i++) {
    const [start, end] = [edges[i], edges[i + 1]];
    const inner = samples.filter((s) => s.t >= start + 0.2 && s.t <= end - 0.2);
    out.push({ start, end, ...layout(inner.length ? inner : samples.filter((s) => s.t >= start && s.t <= end)) });
  }
  return out;
}

/** Silences this long or longer are cut out of a clip; shorter ones are the speaker's rhythm. Cutting every breath made the first trials stutter. */
const DEAD_AIR = 0.55;
/** Of each cut silence, this much is kept either side so words are not clipped and speech still breathes. */
const BREATH = 0.15;
/** A dropped sentence is cut tight: it is a deliberate edit, not a pause. */
const SKIP_PAD = 0.08;
/** Pieces shorter than this read as stutter; the pause before them is kept instead. */
const MIN_PIECE = 0.8;

/** `ranges` with `cut` taken out of them. */
function subtract(ranges: [number, number][], [a, b]: [number, number]): [number, number][] {
  return ranges.flatMap(([s, e]): [number, number][] => {
    if (b <= s || a >= e) return [[s, e]];
    return ([[s, Math.max(s, a)], [Math.min(e, b), e]] as [number, number][]).filter(([x, y]) => y - x > 1e-6);
  });
}

/**
 * What stays of a clip [0, len]: everything but dead air (silences of 0.3 s or
 * more, less a breath either side) and the stretches the pick dropped.
 * Slivers under 0.15 s are discarded; they read as glitches, not speech.
 */
export function keepRanges(len: number, quiet: Pause[], skip: [number, number][] = []): [number, number][] {
  let keep: [number, number][] = [[0, len]];
  for (const [a, b] of quiet) if (b - a >= DEAD_AIR) keep = subtract(keep, [a + BREATH, b - BREATH]);
  // Put back any pause whose cut would leave a sliver of speech on its own: a stutter, not a tighter clip.
  for (let i = 0; i < keep.length - 1; ) {
    const [a, b] = [keep[i], keep[i + 1]];
    if (a[1] - a[0] < MIN_PIECE || b[1] - b[0] < MIN_PIECE) keep.splice(i, 2, [a[0], b[1]]);
    else i++;
  }
  for (const s of skip) keep = subtract(keep, s);
  return keep.filter(([s, e]) => e - s >= 0.15);
}

/**
 * The edit's timeline: each kept range split at camera cuts. `start`/`end` are
 * reel time, `src` is where the segment begins in the clip's source window.
 * `step` alternates 0/1 across jump cuts inside one shot, so the composition
 * can punch in on every other piece and the cut reads as deliberate.
 */
export function buildSegments(keep: [number, number][], shotList: Shot[]): Segment[] {
  const out: Segment[] = [];
  let t = 0;
  for (const [a, b] of keep) {
    const cuts = [a, ...shotList.map((s) => s.start).filter((x) => x > a && x < b), b];
    for (let i = 0; i < cuts.length - 1; i++) {
      const [s, e] = [cuts[i], cuts[i + 1]];
      const shot = Math.max(0, shotList.findIndex((x) => s >= x.start - 1e-6 && s < x.end));
      const prev = out[out.length - 1];
      const step: 0 | 1 = prev && prev.shot === shot ? (prev.step === 0 ? 1 : 0) : 0;
      const { start: _s, end: _e, ...look } = shotList[shot] ?? { start: 0, end: 0, kind: "crop", x: 0.5 };
      out.push({ start: t, end: t + (e - s), src: s, shot, step, ...look });
      t += e - s;
    }
  }
  return out;
}

/**
 * The ffmpeg graph that joins the segments into one 16:9 edit: picture from
 * input 0, sound from input 1, both already seeked to the clip's start. Every
 * piece of sound fades over 10 ms at each end so cuts never click.
 */
export function editGraph(segs: Segment[], width = 2560, height = 1440): string {
  const n = segs.length;
  const split = `[0:v]split=${n}${segs.map((_, i) => `[sv${i}]`).join("")};[1:a]asplit=${n}${segs.map((_, i) => `[sa${i}]`).join("")}`;
  const parts = segs.map((s, i) => {
    const [a, b] = [s.src.toFixed(3), (s.src + s.end - s.start).toFixed(3)];
    const fadeOut = Math.max(0, s.end - s.start - 0.01).toFixed(3);
    return `[sv${i}]trim=start=${a}:end=${b},setpts=PTS-STARTPTS[v${i}];[sa${i}]atrim=start=${a}:end=${b},asetpts=PTS-STARTPTS,afade=t=in:d=0.01,afade=t=out:st=${fadeOut}:d=0.01[a${i}]`;
  });
  const join = `${segs.map((_, i) => `[v${i}][a${i}]`).join("")}concat=n=${n}:v=1:a=1[vc][a];[vc]scale=${width}:${height}:flags=lanczos,setsar=1[v]`;
  return [split, ...parts, join].join(";");
}

// ── io: measure the source ───────────────────────────────────────────────────

/** Silences of at least `min` seconds in [from, from + len] of the transcriber's wav, in source time. */
export async function silences(audioFile: string, from: number, len: number, min = 0.12): Promise<Pause[]> {
  const log = await stderr(["-ss", from.toFixed(3), "-t", len.toFixed(3), "-i", audioFile, "-af", `silencedetect=noise=-35dB:d=${min}`, "-f", "null", "-"]);
  return parsePauses(log, from, len);
}

/** Silences within REACH of `t`: the candidates a cut point can snap to. */
export function pauses(audioFile: string, t: number): Promise<Pause[]> {
  const from = Math.max(0, t - REACH - 0.3);
  return silences(audioFile, from, 2 * (REACH + 0.3));
}

/** Camera changes inside [ss, to], in seconds from ss. */
export async function sceneCuts(video: string, ss: number, to: number): Promise<number[]> {
  const log = await stderr(["-ss", ss.toFixed(3), "-to", to.toFixed(3), "-i", video, "-vf", "scale=320:-2,scdet=threshold=10", "-an", "-f", "null", "-"]);
  return [...log.matchAll(/lavfi\.scd\.time: ([\d.]+)/g)].map((m) => Number(m[1]));
}

const YUNET = "face_detection_yunet_2023mar.onnx";
const YUNET_URL = `https://github.com/opencv/opencv_zoo/raw/main/models/face_detection_yunet/${YUNET}`;

const CACHE = join(homedir(), ".cache", "autoclip");

/** OpenCV in a private venv, set up on first use. */
async function python(log: (line: string) => void): Promise<string> {
  const py = join(CACHE, "venv", "bin", "python");
  if (!(await exists(py))) {
    log(`setting up OpenCV once (in ${join(CACHE, "venv")})`);
    await run("python3", ["-m", "venv", join(CACHE, "venv")]);
    await run(join(CACHE, "venv", "bin", "pip"), ["install", "-q", "opencv-python-headless"]);
  }
  return py;
}

/** Faces in [ss, to] at two samples a second, via OpenCV's YuNet in a private venv. No key, CPU only. */
export async function faces(video: string, ss: number, to: number, log: (line: string) => void): Promise<Sample[]> {
  const py = await python(log);
  const model = await fetchOnce(YUNET_URL, join(CACHE, YUNET), log, "face model (~230 KB)");
  return JSON.parse(await run(py, [join(import.meta.dirname, "faces.py"), video, ss.toFixed(3), to.toFixed(3), "2", model])) as Sample[];
}

const MODNET_URL = "https://huggingface.co/Xenova/modnet/resolve/main/onnx/model.onnx";

/** A mask of `video` that is clear wherever the person is at any of `times` (MODNet portrait matting), for drawing behind them. */
export async function matte(video: string, times: number[], out: string, log: (line: string) => void): Promise<void> {
  const py = await python(log);
  const model = await fetchOnce(MODNET_URL, join(CACHE, "modnet.onnx"), log, "person cut-out model (~25 MB)");
  await run(py, [join(import.meta.dirname, "matte.py"), video, model, out, ...times.map((t) => t.toFixed(3))]);
}

/** ffmpeg writes filter reports to stderr and exits 0; return that text. */
function stderr(args: string[]): Promise<string> {
  return new Promise((resolve, reject) =>
    execFile("ffmpeg", ["-hide_banner", "-nostats", ...args], { maxBuffer: 64 * 1024 * 1024 }, (err, _out, errText) =>
      err ? reject(new Error(`ffmpeg failed: ${errText.trim().split("\n").slice(-3).join(" ")}`)) : resolve(errText),
    ),
  );
}
