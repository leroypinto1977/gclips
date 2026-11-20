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
export async function tamilChunks(audioFile: string, clipIn: number, spans: [number, number][], dir: string, log: (line: string) => void, lang = "ta"): Promise<{ text: string; words: TimedWord[] }[]> {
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
      // The mixed-speech prompt is Tamil; another language (`captions --lang te`) runs without it.
      "-l", lang, "-mc", "0", "-et", "2.8", "-ml", "1", "-sow", "-oj", "-np", ...(prompt && lang === "ta" ? ["--prompt", MIXED] : []),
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

/**
 * Where speech starts again after a dip, in seconds: the start of every voiced
 * run in the file. Read from the audio itself (10 ms energy frames; a dip is
 * 40 ms or more well under the loud parts), so caption phrases can be pinned to
 * the moment the sound actually begins, whatever Whisper's word times say.
 */
export async function speechOnsets(file: string): Promise<number[]> {
  const { execFile } = await import("node:child_process");
  const pcm: Buffer = await new Promise((resolve, reject) =>
    execFile("ffmpeg", ["-v", "error", "-i", file, "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], { encoding: "buffer", maxBuffer: 1 << 28 }, (err, out) => (err ? reject(err) : resolve(out))),
  );
  const x = new Int16Array(pcm.buffer, pcm.byteOffset, Math.floor(pcm.length / 2));
  return onsetsOf(x, 16000);
}

/** The voiced-run starts of `x` (see speechOnsets); pure, for testing. */
export function onsetsOf(x: Int16Array | number[], rate: number): number[] {
  const hop = Math.round(rate / 100);
  const db: number[] = [];
  for (let i = 0; i + hop <= x.length; i += hop) {
    let sum = 0;
    for (let k = i; k < i + hop; k++) sum += x[k] * x[k];
    db.push(10 * Math.log10(sum / hop + 1));
  }
  const sorted = [...db].sort((a, b) => a - b);
  const floor = sorted[Math.floor(sorted.length * 0.1)];
  const loud = sorted[Math.floor(sorted.length * 0.95)];
  const thr = floor + 0.35 * (loud - floor);
  const out: number[] = [];
  let quiet = 4;
  for (let i = 0; i < db.length; i++) {
    if (db[i] < thr) quiet++;
    else {
      if (quiet >= 4) out.push(i / 100);
      quiet = 0;
    }
  }
  return out;
}
