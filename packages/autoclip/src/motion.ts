/**
 * Pure timing for the finished Reel: caption lines, word highlights and zoom
 * cues. No Node imports, because the Remotion composition imports it too.
 */
import type { Segment, Shot } from "./types.ts";

export type Word = { w: string; start: number; end: number; punch: boolean };
export type Line = { start: number; end: number; words: Word[] };
/** "out": starts zoomed in and eases out (on camera cuts). "in": a punch-in on an emphasised word. */
export type Cue = { t: number; kind: "in" | "out"; hold: number; originY: number };
/**
 * One chunk of speech as Claude captions it. In `text`, `*words*` are the big
 * punch tier and " / " breaks a phrase; everything else is the small lead-in.
 */
export type Spoken = { start: number; end: number; text: string; starts?: number[] };

/** Longest phrase on screen when Claude gave no " / " break. */
const MAX_WORDS = 5;

/** Split marked-up text into phrases of words, each flagged punch or lead. */
export function parsePhrases(text: string): { w: string; punch: boolean }[][] {
  const phrases: { w: string; punch: boolean }[][] = [];
  let inPunch = false;
  for (const part of text.split(/\s+\/\s+/)) {
    const words: { w: string; punch: boolean }[] = [];
    for (const raw of part.split(/\s+/).filter(Boolean)) {
      const opens = raw.startsWith("*");
      // A closing mark anywhere after the first character ends the run after this word ("*500,000*-ku").
      const closes = raw.slice(1).includes("*") || (raw === "*" && inPunch);
      const w = raw.replace(/\*/g, "");
      if (opens) inPunch = true;
      if (w) words.push({ w, punch: inPunch });
      if (closes) inPunch = false;
    }
    for (let i = 0; i < words.length; i += MAX_WORDS) phrases.push(words.slice(i, i + MAX_WORDS));
  }
  return phrases.filter((p) => p.length);
}

/**
 * Each phrase becomes one line on screen. When `starts` gives the time each
 * phrase is actually said (from Whisper's word timings), the phrase appears
 * then and runs until the next one; otherwise the chunk's time is shared out
 * by length. Within a phrase, words share its time by length (1–3 words, so
 * the drift is a fraction of a second).
 */
export function buildLines(spoken: Spoken[]): Line[] {
  const out: Line[] = [];
  const weight = (w: string) => w.length + 2;
  for (const s of spoken) {
    const phrases = parsePhrases(s.text);
    const total = phrases.flat().reduce((a, x) => a + weight(x.w), 0);
    if (!total) continue;
    const timed = s.starts && s.starts.length === phrases.length && s.starts.every((t, i) => i === 0 || t > s.starts![i - 1]);
    const spans = phrases.map((p, i) => {
      if (timed) return [s.starts![i], s.starts![i + 1] ?? s.end] as const;
      const before = phrases.slice(0, i).flat().reduce((a, x) => a + weight(x.w), 0);
      const mine = p.reduce((a, x) => a + weight(x.w), 0);
      const per = (s.end - s.start) / total;
      return [s.start + before * per, s.start + (before + mine) * per] as const;
    });
    phrases.forEach((p, i) => {
      const [a, b] = spans[i];
      const per = (b - a) / p.reduce((x, w) => x + weight(w.w), 0);
      let t = a;
      const line: Line = { start: a, end: b, words: [] };
      for (const { w, punch } of p) {
        line.words.push({ w, start: t, end: t + weight(w) * per, punch });
        t += weight(w) * per;
      }
      out.push(line);
    });
  }
  return out;
}

/**
 * Zoom-outs on every camera cut, where the jump in scale hides inside the cut,
 * and punch-ins on the first punch word of a phrase, at least 3 s apart and clear of the next cut.
 * Origin sits on the face (a third down) for crops, mid-frame for wide shots.
 */
export function zoomCues(lines: Line[], shots: Shot[]): Cue[] {
  const origin = (t: number) => (shots.find((s) => t >= s.start && t < s.end)?.kind === "fit" ? 0.5 : 0.3);
  const cues: Cue[] = shots.map((s) => ({ t: s.start, kind: "out", hold: 0, originY: origin(s.start) }));
  let last = -Infinity;
  for (const line of lines) {
    for (const w of line.words) {
      if (!w.punch || w.start - last < 3) continue;
      const nextCut = shots.find((s) => s.start > w.start)?.start ?? Infinity;
      if (nextCut - w.start < 1.2 || shots.some((s) => Math.abs(s.start - w.start) < 0.8)) continue;
      const hold = Math.min(2.2, Math.max(0.8, line.end - w.start), nextCut - w.start - 0.4);
      cues.push({ t: w.start, kind: "in", hold, originY: origin(w.start) });
      last = w.start;
    }
  }
  return cues.sort((a, b) => a.t - b.t);
}

const easeOut = (x: number) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;
const easeInOut = (x: number) => {
  const c = Math.min(1, Math.max(0, x));
  return c < 0.5 ? 4 * c ** 3 : 1 - (-2 * c + 2) ** 3 / 2;
};

/** Kept small: big scale jumps read as stutter in the first trials. */
export const ZOOM = { out: 1.07, in: 1.06 };

/** Scale and vertical origin at time t: the latest cue decides. */
export function zoomAt(t: number, cues: Cue[]): { scale: number; originY: number } {
  let cue: Cue | undefined;
  for (const c of cues) if (c.t <= t) cue = c;
  if (!cue) return { scale: 1, originY: 0.3 };
  const dt = t - cue.t;
  if (cue.kind === "out") return { scale: ZOOM.out - (ZOOM.out - 1) * easeOut(dt / 0.8), originY: cue.originY };
  const up = (ZOOM.in - 1) * easeOut(dt / 0.25);
  const down = dt > cue.hold ? (ZOOM.in - 1) * easeInOut((dt - cue.hold) / 0.4) : 0;
  return { scale: 1 + up - down, originY: cue.originY };
}

/** How far the slow push-in travels across one camera shot. */
export const PUSH = 0.05;

/**
 * A slow, steady push-in across each camera shot, measured from the shot's
 * start, so it carries straight through jump cuts instead of restarting. The
 * eye reads continuous motion and the small jumps inside a shot disappear into it.
 */
export function pushAt(t: number, shots: Shot[]): number {
  const s = shots.find((x) => t >= x.start && t < x.end) ?? shots.at(-1);
  if (!s || s.end <= s.start) return 1;
  const p = Math.min(1, Math.max(0, (t - s.start) / (s.end - s.start)));
  return 1 + PUSH * (p * p * (3 - 2 * p));
}

/** The segment playing at reel time t (the last one past the end). */
export function segmentAt(segs: Segment[], t: number): Segment | undefined {
  return segs.find((s) => t >= s.start && t < s.end) ?? segs.at(-1);
}

/** Camera shots in reel time: runs of consecutive segments from the same shot. Jump cuts do not split a shot. */
export function shotsOf(segs: Segment[]): Shot[] {
  const out: Shot[] = [];
  for (const s of segs) {
    const last = out.at(-1);
    const prev = segs[segs.indexOf(s) - 1];
    if (last && prev && prev.shot === s.shot) last.end = s.end;
    else {
      const y = s.y === undefined ? {} : { y: s.y };
      out.push(s.kind === "fit" ? { start: s.start, end: s.end, kind: "fit", ...y } : { start: s.start, end: s.end, kind: "crop", x: s.x, ...y });
    }
  }
  return out;
}

/** Where reel time [a, b] comes from in the clip's source window: one range per segment it crosses. */
export function sourceRanges(segs: Segment[], a: number, b: number): [number, number][] {
  return segs
    .filter((s) => s.end > a && s.start < b)
    .map((s) => [s.src + Math.max(0, a - s.start), s.src + Math.min(s.end, b) - s.start] as [number, number]);
}
