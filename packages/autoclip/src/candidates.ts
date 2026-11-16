import type { Sentence, Word } from "./types.ts";

/** Spoken length after dropped sentences: the clipping reels the team wants run 10–40 s. */
export const MIN_CLIP_SECONDS = 10;
export const MAX_CLIP_SECONDS = 60;
/** Longest stretch of source one pick may cover before its drops; keeps a clip one moment, not a montage. */
export const MAX_RANGE_SECONDS = 90;
/** A silence this long ends a sentence even without punctuation. */
const PAUSE_SECONDS = 0.6;

/**
 * Group words into sentences on terminal punctuation or a pause. Sentences are
 * what the scorer picks ranges of, so a clip always starts and ends on one.
 */
export function sentences(words: Word[]): Sentence[] {
  const out: Sentence[] = [];
  let buf: Word[] = [];
  const flush = () => {
    if (buf.length === 0) return;
    out.push({
      i: out.length,
      text: buf.map((w) => w.w).join(" "),
      start: buf[0].start,
      end: buf[buf.length - 1].end,
      speaker: buf[0].speaker,
    });
    buf = [];
  };
  words.forEach((w, n) => {
    buf.push(w);
    const next = words[n + 1];
    const endsSentence = /[.!?]["')\]]?$/.test(w.w);
    const pause = next ? next.start - w.end >= PAUSE_SECONDS : true;
    if (endsSentence || pause) flush();
  });
  flush();
  return out;
}

/** Seconds spanned by sentences `from`..`to` inclusive. */
export function span(s: Sentence[], from: number, to: number): number {
  return s[to].end - s[from].start;
}

/**
 * True when a range of sentences, less the ones it drops, is a legal clip:
 * 10–60 s of speech, inside a 90 s stretch, never dropping its own first or
 * last sentence (those are the hook and the payoff).
 */
export function fits(s: Sentence[], from: number, to: number, drop: number[] = []): boolean {
  if (from < 0 || to >= s.length || from > to) return false;
  if (drop.some((i) => i <= from || i >= to)) return false;
  const dropped = [...new Set(drop)].reduce((a, i) => a + (s[i].end - s[i].start), 0);
  const d = span(s, from, to) - dropped;
  return d >= MIN_CLIP_SECONDS && d <= MAX_CLIP_SECONDS && span(s, from, to) <= MAX_RANGE_SECONDS;
}

/**
 * Split the transcript into blocks the scorer reads one at a time: about
 * `blockSeconds` of speech each, overlapping by one legal clip so a moment on a
 * boundary is still seen whole by at least one block.
 */
export function blocks(s: Sentence[], blockSeconds = 20 * 60): Sentence[][] {
  const out: Sentence[][] = [];
  let from = 0;
  while (from < s.length) {
    let to = from;
    while (to + 1 < s.length && s[to + 1].end - s[from].start <= blockSeconds) to++;
    out.push(s.slice(from, to + 1));
    if (to + 1 >= s.length) break;
    let back = to;
    while (back > from && s[to].end - s[back].start < MAX_RANGE_SECONDS) back--;
    from = Math.max(back, from + 1);
  }
  return out;
}
