import { execFile } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { exists, run } from "./shared.ts";

/** The BGM bank: a Google Sheet the team curates. Only tracks listed here are ever used. */
const SHEET = process.env.AUTOCLIP_BGM_SHEET ?? "https://docs.google.com/spreadsheets/d/13c1EZmrzuWXTGa8_yGb_K1BHWB0Co6Bgv_B0VESPR5s";
const CACHE = join(homedir(), ".cache", "autoclip", "bgm");

/** One row of the sheet. `n` is its row number, which is how Claude names a pick. */
export type Track = { n: number; name: string; url: string; emotions: string[]; character: string; movie: string };

/** RFC 4180-ish: quoted fields, doubled quotes, commas and newlines inside quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
    else if (c !== "\r") field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows;
}

/** Sheet rows with a YouTube link, numbered by their row in the sheet (the header is row 1). */
export function tracksFrom(csv: string): Track[] {
  return parseCsv(csv).slice(1).flatMap((r, i) => {
    const [name, url, e1, e2, character, movie] = Array.from({ length: 6 }, (_, k) => (r[k] ?? "").trim());
    if (!name || !/youtu\.?be/.test(url)) return [];
    const emotions = [...new Set([e1, e2].map((e) => e.toLowerCase()).filter(Boolean))];
    return [{ n: i + 2, name, url, emotions, character: character.toLowerCase(), movie }];
  });
}

/** The bank as of now, fetched from the sheet; the last good copy is kept for offline runs. */
export async function loadBank(): Promise<Track[]> {
  await mkdir(CACHE, { recursive: true });
  const copy = join(CACHE, "bank.csv");
  try {
    const res = await fetch(`${SHEET}/export?format=csv`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    await writeFile(copy, await res.text());
  } catch (err) {
    if (!(await exists(copy))) throw new Error(`cannot read the BGM sheet: ${err instanceof Error ? err.message : err}`);
  }
  return tracksFrom(await readFile(copy, "utf8"));
}

/** The 11-character video id from any YouTube link the sheet uses: youtu.be, watch?v=, or Shorts. */
export const youtubeId = (url: string) => url.match(/(?:youtu\.be\/|v=|shorts\/)([\w-]{11})/)?.[1];

/** Audio for one track, downloaded once into ~/.cache/autoclip/bgm. */
export async function fetchTrack(t: Track): Promise<string> {
  const id = youtubeId(t.url);
  if (!id) throw new Error(`BGM row ${t.n} has no YouTube id: ${t.url}`);
  for (const ext of ["m4a", "webm", "opus", "mp3"]) {
    const f = join(CACHE, `${id}.${ext}`);
    if (await exists(f)) return f;
  }
  // YouTube refuses the odd download (HTTP 403) and allows it seconds later; one refusal must not stop a batch.
  for (let attempt = 1; ; attempt++) {
    try {
      const out = await run("yt-dlp", ["--no-playlist", "-f", "ba[ext=m4a]/ba", "-o", join(CACHE, "%(id)s.%(ext)s"), "--print", "after_move:filepath", `https://youtu.be/${id}`]);
      return out.trim().split("\n").pop()!;
    } catch (err) {
      if (attempt >= 3 || !/403|429|timed out|Temporary/i.test(String(err))) throw err;
      await new Promise((r) => setTimeout(r, 4000 * attempt));
    }
  }
}

/** Start time of the window of `seconds` with the highest mean momentary loudness. */
export function bestWindow(samples: { t: number; m: number }[], seconds: number): number {
  if (!samples.length) return 0;
  const step = samples.length > 1 ? samples[1].t - samples[0].t : 0.1;
  const n = Math.max(1, Math.round(seconds / step));
  if (samples.length <= n) return 0;
  let sum = samples.slice(0, n).reduce((a, s) => a + s.m, 0);
  let best = sum;
  let at = 0;
  for (let i = n; i < samples.length; i++) {
    sum += samples[i].m - samples[i - n].m;
    if (sum > best) {
      best = sum;
      at = i - n + 1;
    }
  }
  return Math.max(0, samples[at].t - step);
}

/** Momentary loudness every 0.1 s across a track. ffmpeg 8 prints these frames only at verbose log level. */
async function loudness(file: string): Promise<{ t: number; m: number }[]> {
  const log = await new Promise<string>((resolve) =>
    execFile("ffmpeg", ["-hide_banner", "-nostats", "-v", "verbose", "-i", file, "-af", "ebur128=framelog=verbose", "-f", "null", "-"], { maxBuffer: 256 * 1024 * 1024 }, (_e, _o, err) => resolve(err)),
  );
  return [...log.matchAll(/t:\s*([\d.]+)\s+TARGET.*?M:\s*(-?[\d.]+|-inf)/g)].map((x) => ({ t: Number(x[1]), m: x[2] === "-inf" ? -70 : Number(x[2]) }));
}

/** Where the clip's music starts when only loudness matters: the track's peak stretch. */
export async function loudestStart(file: string, seconds: number): Promise<number> {
  return bestWindow(await loudness(file), seconds);
}

export type Energy = "low" | "mid" | "high";

/**
 * Candidate start times, best first, for a stretch of `seconds` at the asked
 * energy: high takes the loudest stretches (the drop), mid sits near the
 * track's typical level, low near its quieter third. Stretches that open on
 * near-silence are skipped, and candidates are at least half a clip apart so a
 * rejected one is not retried a second later.
 */
export function rankWindows(samples: { t: number; m: number }[], seconds: number, energy: Energy): number[] {
  if (samples.length < 2) return [0];
  const step = samples[1].t - samples[0].t;
  const n = Math.max(1, Math.round(seconds / step));
  if (samples.length <= n) return [0];
  const mean = (i: number) => samples.slice(i, i + n).reduce((a, s) => a + s.m, 0) / n;
  const stride = Math.max(1, Math.round(1 / step));
  const starts: { t: number; m: number }[] = [];
  for (let i = 0; i + n <= samples.length; i += stride) {
    const opening = samples.slice(i, i + Math.round(1.5 / step)).reduce((a, s) => a + s.m, 0) / Math.round(1.5 / step);
    if (opening > -45) starts.push({ t: samples[i].t, m: mean(i) });
  }
  if (!starts.length) return [0];
  const sorted = starts.map((s) => s.m).sort((a, b) => a - b);
  const target = energy === "low" ? sorted[Math.floor(sorted.length * 0.3)] : sorted[Math.floor(sorted.length * 0.55)];
  const ranked = [...starts].sort((a, b) => (energy === "high" ? b.m - a.m : Math.abs(a.m - target) - Math.abs(b.m - target)));
  const picked: number[] = [];
  for (const s of ranked) if (picked.every((p) => Math.abs(p - s.t) >= seconds / 2)) picked.push(s.t);
  return picked;
}

/** True when Whisper hears sung words in a stretch of the track: lyrics fight the speaker. */
async function hasVocals(file: string, start: number, seconds: number): Promise<boolean> {
  const wav = join(CACHE, "probe.wav");
  await run("ffmpeg", ["-v", "error", "-y", "-ss", start.toFixed(2), "-t", Math.min(seconds, 30).toFixed(2), "-i", file, "-ac", "1", "-ar", "16000", wav]);
  const model = join(homedir(), ".cache", "autoclip", "ggml-large-v3-turbo-q5_0.bin");
  const text = await run("whisper-cli", ["-m", model, "-f", wav, "-l", "auto", "-np", "-nt"]).catch(() => "");
  // Whisper invents a stray "Thank you." or "♪" over pure instrumentals; real singing gives many words.
  const words = text.replace(/\[[^\]]*\]|\([^)]*\)|♪/g, " ").split(/\s+/).filter((w) => /[\p{L}]{2,}/u.test(w));
  return words.length > 8;
}

/**
 * Where the clip's music starts: the best stretch at the clip's energy that has
 * no singing in it. Tries up to four stretches; if all of them have vocals the
 * track is a song, and the render stops so a different track can be chosen.
 */
export async function musicStart(file: string, seconds: number, energy: Energy, log: (line: string) => void, name = file): Promise<number> {
  const candidates = rankWindows(await loudness(file), seconds, energy).slice(0, 4);
  for (const t of candidates) {
    if (!(await hasVocals(file, t, seconds))) return t;
    log(`"${name}" has singing at ${t.toFixed(0)}s; trying another stretch`);
  }
  throw new Error(`"${name}" has singing in every stretch tried; choose an instrumental track instead`);
}

/**
 * Lay the track under the rendered voice. The voice is levelled to -16 LUFS
 * and the music to -26, so music sits ~10 dB under speech before ducking; a
 * gentle sidechain keyed on the voice takes ~12 dB more off while someone
 * talks and lets it swell back in the pauses. Faded in and out, then the mix
 * is normalised to -14 LUFS so every Reel plays equally loud. Both stems are
 * levelled first because podcast voice tracks vary by 10 dB or more.
 */
export async function mixUnder(video: string, track: string, start: number, seconds: number, out: string): Promise<void> {
  const fadeOut = Math.max(0, seconds - 1.5).toFixed(2);
  await run("ffmpeg", [
    "-y", "-i", video, "-stream_loop", "-1", "-ss", start.toFixed(2), "-i", track,
    "-filter_complex",
    `[1:a]atrim=duration=${seconds.toFixed(2)},asetpts=PTS-STARTPTS,loudnorm=I=-26:TP=-4,afade=t=in:d=0.6,afade=t=out:st=${fadeOut}:d=1.5[m];` +
      `[0:a]loudnorm=I=-16:TP=-2,asplit[v][key];[m][key]sidechaincompress=threshold=0.05:ratio=2.5:attack=20:release=500[md];` +
      `[v][md]amix=inputs=2:normalize=0:duration=first,loudnorm=I=-14:TP=-1.5:LRA=11[a]`,
    "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", out,
  ]);
}
