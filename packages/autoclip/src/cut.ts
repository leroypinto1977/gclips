import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import type { Candidate, Segment, Source } from "./types.ts";
import { cached, exists, run } from "./shared.ts";
import { buildSegments, editGraph, faces, keepRanges, pauses, sceneCuts, shots, silences, skipRange, snapIn, snapOut } from "./reframe.ts";

/** Per clip, cached beside its edit: the source window and the edit's timeline. `segments[].src` is relative to `in`. */
export type Plan = { in: number; out: number; segments: Segment[] };

/**
 * A tight 16:9 edit per candidate, at 1440p from the high-resolution stream.
 * Edges snap to real pauses, dead air and the pick's dropped sentences are cut,
 * and the timeline records each camera shot's faces so the composition can
 * frame the edit as a crop, a letterbox or a card. The plan per clip is cached
 * next to the mp4, so a re-run renders nothing twice.
 */
export async function reelCuts(source: Source, hiresFile: string, candidates: Candidate[], dir: string, log: (line: string) => void): Promise<Candidate[]> {
  await mkdir(dir, { recursive: true });
  const out: Candidate[] = [];
  for (const c of candidates) {
    const slug = c.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 40);
    const base = join(dir, `${String(c.rank).padStart(2, "0")}-${slug}`);
    const plan = await cached<Plan>(`${base}.json`, async () => {
      const ss = Math.max(0, snapIn(c.in, await pauses(source.audioFile, c.in)));
      const to = Math.min(source.durationSeconds, snapOut(c.out, await pauses(source.audioFile, c.out)));
      const len = to - ss;
      const rel = (p: [number, number][]) => p.map(([a, b]) => [a - ss, b - ss] as [number, number]);
      const quiet = rel(await silences(source.audioFile, ss, len, 0.3));
      // A dropped sentence is cut between the pauses that touch it, never past them into its neighbours.
      const gaps = rel(await silences(source.audioFile, ss, len, 0.12));
      const skip = c.skip.map(([a, b]) => skipRange(a - ss, b - ss, gaps));
      // Shots and faces are measured on the 1080p source: same timeline, a quarter of the pixels to decode.
      const [cuts, samples] = await Promise.all([sceneCuts(source.videoFile, ss, to), faces(source.videoFile, ss, to, log)]);
      return { in: ss, out: to, segments: buildSegments(keepRanges(len, quiet, skip), shots(cuts, samples, len)) };
    });
    const file = `${base}.mp4`;
    const length = plan.segments.at(-1)?.end ?? 0;
    if (!(await exists(file))) {
      log(`cutting #${c.rank}: ${length.toFixed(1)}s from ${(plan.out - plan.in).toFixed(1)}s, ${plan.segments.length} pieces`);
      const ss = plan.in.toFixed(3);
      const to = plan.out.toFixed(3);
      await run("ffmpeg", [
        "-y", "-ss", ss, "-to", to, "-i", hiresFile, "-ss", ss, "-to", to, "-i", source.videoFile,
        "-filter_complex", editGraph(plan.segments), "-map", "[v]", "-map", "[a]",
        "-c:v", "libx264", "-preset", "fast", "-crf", "16", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", file,
      ]);
    }
    out.push({ ...c, in: plan.in, out: plan.out, durationSeconds: Math.round(length), cutFile: file, segments: plan.segments });
  }
  return out;
}
