import { mkdir, readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import type { Pause } from "./reframe.ts";
import { fetchOnce, run } from "./shared.ts";

/** A word Whisper heard, with when it starts and ends in reel time. */
export type TimedWord = { w: string; start: number; end: number };
/**
 * One stretch of speech between pauses, with what Whisper heard in Tamil script
 * (word by word, timed) and the English translation track for the same span.
 */
export type Chunk = { i: number; start: number; end: number; tamil: string; english: string; words?: TimedWord[] };

/** Full large-v3: the turbo model loops on Tamil, this one writes it. ~1.1 GB. */
const MODEL_NAME = "ggml-large-v3-q5_0.bin";
const MODEL_URL = `https://huggingface.co/ggerganov/whisper.cpp/resolve/main/${MODEL_NAME}`;
/** Primes Whisper to keep English words as the speaker said them instead of translating them into formal Tamil. */
const MIXED = "நான் Dubai-ல real estate business பண்றேன். Money, control, land எல்லாம் important.";

/** Speech runs between pauses, merged until a chunk would span more than `span` seconds. */
export function speechChunks(pauses: Pause[], duration: number, span = 3.5): [number, number][] {
  const speech: [number, number][] = [];
  let cur = 0;
  for (const [s, e] of [...pauses].sort((a, b) => a[0] - b[0])) {
    if (s - cur > 0.05) speech.push([cur, s]);
    cur = Math.max(cur, e);
  }
  if (duration - cur > 0.05) speech.push([cur, duration]);
  const out: [number, number][] = [];
  for (const s of speech) {
    const last = out[out.length - 1];
    if (last && s[1] - last[0] < span) last[1] = s[1];
    else out.push([...s]);
  }
  return out;
}

/** A run of 2–30 characters repeated three or more times in a row: Whisper looping. */
const LOOP = /(.{2,30}?)\1{2,}/su;
export const looped = (text: string) => LOOP.test(text);
/** Keep one copy of the repeated run and drop everything after it. */
export const unloop = (text: string) => text.replace(new RegExp(`${LOOP.source}.*`, "su"), "$1").trim();

/**
 * Tamil-script transcript of each chunk, word by word with timings (Whisper's
 * word split), so captions can be timed to when each phrase is actually said.
 * One whisper-cli call for all chunks (the model loads once); chunks that loop
 * are retried without the prompt, and a second loop is cut back to its first
 * repetition (losing its word timings, which then fall back to proportional).
 */
export async function tamilChunks(audioFile: string, clipIn: number, spans: [number, number][], dir: string, log: (line: string) => void): Promise<{ text: string; words: TimedWord[] }[]> {
  await mkdir(dir, { recursive: true });
  const model = await fetchOnce(MODEL_URL, join(homedir(), ".cache", "autoclip", MODEL_NAME), log, "Whisper large-v3 model for Tamil (~1.1 GB)");
  const files = spans.map((_, i) => join(dir, `${String(i).padStart(2, "0")}.wav`));
  for (const [i, [a, b]] of spans.entries()) {
    await run("ffmpeg", ["-v", "error", "-y", "-ss", (clipIn + Math.max(0, a - 0.1)).toFixed(3), "-to", (clipIn + b + 0.1).toFixed(3), "-i", audioFile, files[i]]);
  }
  const whisper = async (which: number[], prompt: boolean) => {
    if (!which.length) return;
    await run("whisper-cli", [
      "-m", model, ...which.flatMap((i) => ["-f", files[i]]),
      "-l", "ta", "-mc", "0", "-et", "2.8", "-ml", "1", "-sow", "-oj", "-np", ...(prompt ? ["--prompt", MIXED] : []),
    ]);
  };
  const read = async (i: number) => {
    const offset = clipIn + Math.max(0, spans[i][0] - 0.1);
    const segs = (JSON.parse(await readFile(`${files[i]}.json`, "utf8")) as { transcription: { text: string; offsets: { from: number; to: number } }[] }).transcription;
    const words = segs
      .map((s) => ({ w: s.text.trim(), start: offset + s.offsets.from / 1000, end: offset + s.offsets.to / 1000 }))
      .filter((x) => x.w && !/^\[.*\]$/.test(x.w));
    return { text: words.map((x) => x.w).join(" "), words };
  };
  const all = spans.map((_, i) => i);
  await whisper(all, true);
  const out = await Promise.all(all.map(read));
  const bad = all.filter((i) => looped(out[i].text));
  await whisper(bad, false);
  for (const i of bad) {
    const retry = await read(i);
    out[i] = looped(retry.text) ? { text: unloop(retry.text.length < out[i].text.length ? retry.text : out[i].text), words: [] } : retry;
  }
  return out;
}
