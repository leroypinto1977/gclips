/**
 * Pure timing for the finished Reel: caption lines, word highlights and the
 * slow push. No Node imports, because the Remotion composition imports it too.
 */
import type { Segment, Shot } from "./types.ts";

export type Word = { w: string; start: number; end: number; punch: boolean };
export type Line = { start: number; end: number; words: Word[] };
/**
 * One chunk of speech as Claude captions it. In `text`, `*words*` are the big
 * punch tier and " / " breaks a phrase; everything else is the small lead-in.
 */
export type Spoken = {
  start: number; end: number; text: string; starts?: number[];
  /** How far into the chunk each phrase starts (0–1), by the Tamil words before it: English captions translate Tamil speech, so their own length says little about when each phrase is said. */
  shares?: number[];
};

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
  for (const s of spoken) {
    const phrases = parsePhrases(s.text);
    const total = phrases.flat().reduce((a, x) => a + weight(x.w), 0);
    if (!total) continue;
    // Where each phrase falls if the chunk's speech runs at an even rate: by the Tamil words before it, else by its own syllables.
    const per = (s.end - s.start) / total;
    const even = s.shares?.length === phrases.length
      ? s.shares.map((f) => s.start + f * (s.end - s.start))
      : phrases.map((_, i) => s.start + phrases.slice(0, i).flat().reduce((a, x) => a + weight(x.w), 0) * per);
    const timed = s.starts && s.starts.length === phrases.length;
    // Whisper's time when it agrees with the even estimate; the estimate when Whisper is far off
    // (its Tamil words do not always match the caption phrase, and then its time can be a second out).
    const starts: number[] = [];
    for (const [i, e] of even.entries()) {
      const w = timed ? s.starts![i] : undefined;
      const t = w !== undefined && Math.abs(w - e) <= 0.35 ? w : e;
      starts.push(Math.max(t, (starts.at(-1) ?? -Infinity) + 0.15));
    }
    phrases.forEach((p, i) => {
      const [a, b] = [starts[i], Math.max(starts[i] + 0.2, starts[i + 1] ?? s.end)];
      const step = (b - a) / p.reduce((x, w) => x + weight(w.w), 0);
      let t = a;
      const line: Line = { start: a, end: b, words: [] };
      for (const { w, punch } of p) {
        line.words.push({ w, start: t, end: t + weight(w) * step, punch });
        t += weight(w) * step;
      }
      out.push(line);
    });
  }
  return out;
}

/** Roughly how long a caption word takes to say: its vowel groups (syllables), numbers by their digits, plus a gap. */
function weight(w: string): number {
  const digits = (w.match(/\d+/g) ?? []).reduce((a, d) => a + Math.min(4, d.length) * 1.5, 0);
  const syllables = (w.toLowerCase().replace(/\d+/g, "").match(/[aeiouy]+/g) ?? []).length;
  return Math.max(1, syllables + digits) + 0.5;
}

/**
 * Pin each phrase to the moment its sound begins. Whisper's word times are
 * close but its Tamil words do not always line up with the caption phrases
 * (English words come out as Tamil ones), so a phrase can start a beat early or
 * late. Each start moves to the nearest voiced-run onset within 0.25 s before or
 * 0.35 s after it, keeping phrases in order, and shows `lead` early so the eye
 * meets the word as it is heard. The phrase's words keep their relative spacing
 * inside its new span.
 */
export function snapLines(lines: Line[], onsets: number[], lead = 0.04): Line[] {
  const out: Line[] = [];
  for (const [i, l] of lines.entries()) {
    const floor = (out.at(-1)?.start ?? -Infinity) + 0.2;
    const ceil = (lines[i + 1]?.start ?? Infinity) - 0.2;
    const near = onsets.filter((o) => o >= l.start - 0.25 && o <= l.start + 0.35 && o > floor && o < ceil).sort((a, b) => Math.abs(a - l.start) - Math.abs(b - l.start))[0];
    const start = Math.max(0, (near ?? l.start) - lead);
    const end = Math.max(start + 0.2, l.end);
    const k = (end - start) / Math.max(1e-6, l.end - l.start);
    out.push({ start, end, words: l.words.map((w) => ({ ...w, start: start + (w.start - l.start) * k, end: start + (w.end - l.start) * k })) });
  }
  return out;
}

/**
 * Subtitle lines from clipping phrases: neighbours said back to back (under
 * 0.35 s apart) join while the line stays within `max` words, for the page
 * formats that show whole sentences instead of one to three words at a time.
 */
export function joinLines(lines: Line[], max: number): Line[] {
  const out: Line[] = [];
  for (const l of lines) {
    const last = out.at(-1);
    if (last && last.words.length + l.words.length <= max && l.start - last.end < 0.35) out[out.length - 1] = { start: last.start, end: l.end, words: [...last.words, ...l.words] };
    else out.push(l);
  }
  return out;
}

/**
 * How far the slow push-in travels across one camera shot: the only camera
 * move. The trials' punch-ins on keywords and zoom-outs on cuts read as too
 * much zooming, so they are gone; a 3% drift over a whole shot is felt, not seen.
 */
export const PUSH = 0.03;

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
