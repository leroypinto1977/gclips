import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import type { Candidate, Segment, Source } from "./types.ts";
import { cached, exists, readJson, run } from "./shared.ts";
import { buildSegments, editGraph, faces, keepRanges, mainIdentity, mainShare, pauses, sceneCuts, shots, silences, skipRange, snapIn, snapOut, type Sample } from "./reframe.ts";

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
  const baseOf = (c: Candidate) => join(dir, `${String(c.rank).padStart(2, "0")}-${c.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 40)}`);
  // Each clip's window and faces first, so the main speaker is known across the whole video before any clip is framed.
  const windows = new Map<Candidate, { ss: number; to: number; samples: Sample[] }>();
  for (const c of candidates) {
    const base = baseOf(c);
    const known = (await exists(`${base}.json`)) ? await readJson<Plan>(`${base}.json`) : undefined;
    const ss = known?.in ?? Math.max(0, snapIn(c.in, await pauses(source.audioFile, c.in)));
    const to = known?.out ?? Math.min(source.durationSeconds, snapOut(c.out, await pauses(source.audioFile, c.out)));
    const samples = await cached<Sample[]>(`${base}.faces.json`, () => faces(source.videoFile, ss, to, log));
    windows.set(c, { ss, to, samples });
  }
  const main = mainIdentity([...windows.values()].map((w) => w.samples));
  for (const c of candidates) {
    const base = baseOf(c);
    const { ss, to, samples } = windows.get(c)!;
    const plan = await cached<Plan>(`${base}.json`, async () => {
      const len = to - ss;
      const rel = (p: [number, number][]) => p.map(([a, b]) => [a - ss, b - ss] as [number, number]);
      const quiet = rel(await silences(source.audioFile, ss, len, 0.3));
      // A dropped sentence is cut between the pauses that touch it, never past them into its neighbours.
      const gaps = rel(await silences(source.audioFile, ss, len, 0.12));
      const skip = c.skip.map(([a, b]) => skipRange(a - ss, b - ss, gaps));
      // Shots are measured on the 1080p source: same timeline, a quarter of the pixels to decode.
      const cuts = await sceneCuts(source.videoFile, ss, to);
      return { in: ss, out: to, segments: buildSegments(keepRanges(len, quiet, skip), shots(cuts, samples, len, main)) };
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
    if (main) log(`#${c.rank}: main speaker on screen ${Math.round(mainShare(plan.segments) * 100)}%`);
    out.push({ ...c, in: plan.in, out: plan.out, durationSeconds: Math.round(length), cutFile: file, segments: plan.segments });
  }
  return out;
}

/**
 * Re-frame clips already cut: new faces (with identities), shots and crops on
 * the same edit. The cut points are rebuilt from the plan's own segments, so the
 * edit and its captions stay exactly as they were; only the framing changes.
 */
export async function reframePlans(source: Source, candidates: Candidate[], log: (line: string) => void): Promise<void> {
  const clips: { c: Candidate; base: string; plan: Plan; samples: Sample[] }[] = [];
  for (const c of candidates) {
    const base = c.cutFile!.replace(/\.mp4$/, "");
    const plan = await readJson<Plan>(`${base}.json`);
    const samples = await cached<Sample[]>(`${base}.faces.json`, () => faces(source.videoFile, plan.in, plan.out, log));
    clips.push({ c, base, plan, samples });
  }
  const main = mainIdentity(clips.map((x) => x.samples));
  const { writeFile } = await import("node:fs/promises");
  for (const { c, base, plan, samples } of clips) {
    // The kept ranges, read back from the segments: consecutive pieces that continue in the source are one range.
    const keep: [number, number][] = [];
    for (const g of plan.segments) {
      const last = keep.at(-1);
      if (last && Math.abs(last[1] - g.src) < 1e-3) last[1] = g.src + (g.end - g.start);
      else keep.push([g.src, g.src + (g.end - g.start)]);
    }
    const cuts = await sceneCuts(source.videoFile, plan.in, plan.out);
    const segments = buildSegments(keep, shots(cuts, samples, plan.out - plan.in, main));
    await writeFile(`${base}.json`, JSON.stringify({ ...plan, segments }, null, 1));
    log(`reframed #${c.rank}: ${new Set(segments.map((g) => g.shot)).size} shots${main ? `, main speaker on screen ${Math.round(mainShare(segments) * 100)}%` : ""}`);
  }
}
