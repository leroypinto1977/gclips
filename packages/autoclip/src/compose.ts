import { readFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { z } from "zod";
import type { Candidate, Source, Word } from "./types.ts";
import type { Plan } from "./cut.ts";
import { type Chunk, speechChunks, tamilChunks } from "./captions.ts";
import { silences } from "./reframe.ts";
import { buildLines, shotsOf, sourceRanges, zoomCues, type Spoken } from "./motion.ts";
import { fetchTrack, loadBank, mixUnder, musicStart, type Track } from "./bgm.ts";
import { cached, exists, readJson } from "./shared.ts";
import { STYLES, WANTED, type Style } from "../remotion/styles.ts";

export const FRAMES = ["tall", "letterbox", "card", "crop"] as const;
export type Frame = (typeof FRAMES)[number];
export const ICONS = ["heart", "clock", "coin", "shield", "trend", "scale", "people", "warning", "calendar", "home"] as const;
export const ENERGIES = ["low", "mid", "high"] as const;

const chunkRef = z.number().int().min(0);
/** A small animated graphic tied to one chunk of speech: a number that counts up, or an icon that draws itself. */
const Graphic = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("counter"), i: chunkRef, to: z.number(), prefix: z.string().default(""), suffix: z.string().default(""), label: z.string().max(28).default("") }),
  z.object({ kind: z.literal("icon"), i: chunkRef, icon: z.enum(ICONS), label: z.string().max(28).default("") }),
]);

/** What Claude writes per clip after reading captions.md. */
export const Captions = z.object({
  frame: z.enum(FRAMES).default("tall"),
  style: z.enum(Object.keys(STYLES) as [Style, ...Style[]]),
  bgm: z.number().int().min(2),
  /** How intense a stretch of the track to use: low for reflective clips, high for hype. */
  energy: z.enum(ENERGIES).default("mid"),
  /** Empty for the clipping look, where the first spoken line is the hook. */
  hook: z.string().max(80).default(""),
  /** `at`: the Tamil word number each " / " phrase starts on, so the phrase appears when it is said. */
  lines: z.array(z.object({ i: chunkRef, text: z.string(), at: z.array(z.number().int().min(0)).optional() })),
  graphics: z.array(Graphic).max(4).default([]),
});

const STYLE_NOTES: Record<Style, string> = {
  minimal: "Clipping look. Small lowercase sans, the key word large in an italic serif. Calm, wise, quotable: the most common style in the team's clipping reels.",
  kinetic: "Clipping look. Bold lowercase sans in bursts, key words huge. Intense, motivational, punchy.",
  clausten: "Clausten + Europa Grotesk SH Bold. Cream serif lead-in over wide beige caps. Calm authority, advice, explainers.",
  kindavenue: "Kind Avenue. One elegant serif, the keyword big in peach. Reflective, philosophical, soft-spoken.",
  bebas: "Bebas Neue + Script MT Bold. Tall white caps, the emotional word in a fiery script. Feelings, hurt, revenge, passion.",
  noteworthy: "Noteworthy + Times Roman Italic + Krisha. Italic serif lead-in, heavy yellow condensed caps, set left. Bold claims, money, ambition.",
  gunterz: "Gunterz. Heavy wide caps, all yellow, small over big. Intense, motivational, hard-hitting.",
  autography: "Autography + Europa Grotesk SH Bold. Signature-script lead-in over bold red caps. Product, tech, announcements, calls to action.",
};

export const stem = (c: Candidate) => c.cutFile!.replace(/\.mp4$/, "");

/** Tamil chunks for every rendered reel, cached beside it, plus one brief for Claude to caption them all from. */
export async function captionBrief(source: Source, candidates: Candidate[], words: Word[], log: (line: string) => void): Promise<string> {
  const rubric = await readFile(join(import.meta.dirname, "..", "prompts", "thanglish.md"), "utf8");
  const bank = await loadBank();
  const parts = [
    rubric,
    "## Styles\n\n" + (Object.keys(STYLE_NOTES) as Style[]).map((k) => `- \`${k}\`: ${STYLE_NOTES[k]}`).join("\n"),
    `## BGM bank (${bank.length} tracks; \`bgm\` is the row number)\n\n` +
      bank.map((t) => `${t.n} | ${t.name} | ${t.emotions.join("/")} | ${t.character} | ${t.movie}`).join("\n"),
  ];
  for (const c of candidates) {
    if (!c.cutFile) throw new Error("run `cut` without --no-cut first");
    const plan = await readJson<Plan>(`${stem(c)}.json`);
    const chunks = await cached<Chunk[]>(`${stem(c)}.chunks.json`, async () => {
      log(`transcribing #${c.rank} in Tamil`);
      // Transcribe the edit itself, so chunk times are reel times with the dead air already gone.
      const len = plan.segments.at(-1)?.end ?? 0;
      const spans = speechChunks(await silences(c.cutFile!, 0, len, 0.15), len);
      const tamil = await tamilChunks(c.cutFile!, 0, spans, `${stem(c)}.chunks`, log);
      return spans.map(([start, end], i) => {
        // The English track is in source time: map the chunk back through the edit to find its words.
        const src = sourceRanges(plan.segments, start, end).map(([a, b]) => [plan.in + a - 0.2, plan.in + b + 0.2]);
        const english = words.filter((w) => src.some(([a, b]) => w.start >= a && w.start < b)).map((w) => w.w).join(" ");
        return { i, start, end, tamil: tamil[i].text, words: tamil[i].words, english };
      });
    });
    parts.push(
      `## #${c.rank} ${c.title}\n\nWrite: ${stem(c)}.captions.json\n${c.hookType} hook: "${c.hookLine}"\nTakeaway: ${c.takeaway}\nEmphasis: ${c.emphasis.join(", ")}\n\n` +
        chunks.map((k) => {
          // Number the words so Claude can say which word each caption phrase starts on.
          const ta = k.words?.length ? k.words.map((w, n) => `[${n}]${w.w}`).join(" ") : k.tamil;
          return `[${k.i}] ${k.start.toFixed(1)}–${k.end.toFixed(1)}s\n  ta: ${ta}\n  en: ${k.english}`;
        }).join("\n"),
    );
  }
  return parts.join("\n\n");
}

/** Everything the composition needs for one clip, timed in seconds from its start. */
export async function reelProps(c: Candidate) {
  const plan = await readJson<Plan>(`${stem(c)}.json`);
  const chunks = await readJson<Chunk[]>(`${stem(c)}.chunks.json`);
  const path = `${stem(c)}.captions.json`;
  if (!(await exists(path))) throw new Error(`no ${path}; caption the clip from captions.md first`);
  const parsed = Captions.safeParse(await readJson(path));
  if (!parsed.success) throw new Error(`${path} is malformed: ${parsed.error.message}`);
  const chunk = (i: number) => {
    const k = chunks[i];
    if (!k) throw new Error(`${path}: no chunk ${i}`);
    return k;
  };
  const spoken: Spoken[] = parsed.data.lines.map((l) => {
    const k = chunk(l.i);
    // Phrase start times from the words Claude pointed at; words Whisper did not time fall back to proportional.
    const starts = l.at?.map((n) => k.words?.[n]?.start).filter((t): t is number => t !== undefined);
    return { start: k.start, end: k.end, text: l.text, starts: starts?.length === l.at?.length ? starts : undefined };
  });
  const lines = buildLines(spoken);
  const { frame, style, hook, bgm, energy } = parsed.data;
  const graphics = parsed.data.graphics.map((g) => {
    const k = chunk(g.i);
    return { ...g, start: k.start, end: Math.max(k.end + 0.6, k.start + 2.2) };
  });
  const props = {
    video: basename(c.cutFile!), duration: plan.segments.at(-1)?.end ?? 0, hook, lines, style, frame, graphics,
    segments: plan.segments, cues: zoomCues(lines, shotsOf(plan.segments)),
  };
  return { props, bgm, energy };
}

/** The Remotion bundle that draws reels, served from the folder holding the cuts. */
export async function bundleReel(reelsDir: string, log: (line: string) => void): Promise<string> {
  const { bundle } = await import("@remotion/bundler");
  log("bundling the composition");
  return bundle({ entryPoint: join(import.meta.dirname, "..", "remotion", "index.ts"), publicDir: reelsDir });
}

type Props = Awaited<ReturnType<typeof reelProps>>["props"] & { bare?: boolean };

/** Render one reel unless `out` is newer than the clip's captions (which set the text and the punch-in zooms). */
export async function renderReel(c: Candidate, serveUrl: string, inputProps: Props, out: string, log: (line: string) => void): Promise<void> {
  const { stat } = await import("node:fs/promises");
  const fresh = await stat(out).then((v) => stat(`${stem(c)}.captions.json`).then((cap) => v.mtimeMs > cap.mtimeMs), () => false);
  if (fresh) return;
  const { renderMedia, selectComposition } = await import("@remotion/renderer");
  log(`rendering #${c.rank}${inputProps.bare ? " (picture only)" : ""}: ${inputProps.frame}, ${inputProps.style} (${inputProps.lines.length} phrases, ${inputProps.cues.filter((q) => q.kind === "in").length} punch-ins)`);
  const composition = await selectComposition({ serveUrl, id: "Reel", inputProps });
  await renderMedia({ composition, serveUrl, codec: "h264", outputLocation: out, inputProps, crf: 18, pixelFormat: "yuv420p", audioBitrate: "192k" });
}

/** planned-01-…, extra-06-…: the finals say which clips Claude chose and which were added on request. */
export const finalName = (c: Candidate) => `${c.origin ?? "planned"}-${basename(c.cutFile!, ".mp4")}`;

/** The clip's BGM track file and where in it the music starts. */
export async function clipMusic(c: Candidate, bgm: number, energy: (typeof ENERGIES)[number], duration: number, log: (line: string) => void) {
  const track = (await loadBank()).find((t: Track) => t.n === bgm);
  if (!track) throw new Error(`${stem(c)}.captions.json: bgm row ${bgm} is not in the BGM sheet`);
  const file = await fetchTrack(track);
  return { track, file, start: await musicStart(file, duration, energy, log, track.name) };
}

/**
 * Finished Reels into `outDir`: the reframed cut with captions, hook and zooms
 * drawn over it by Remotion, then the clip's BGM mixed under it. The voice-only
 * render is kept beside the cut and reused while its captions are unchanged, so
 * re-running only re-mixes the music, which takes seconds.
 */
export async function renderReels(candidates: Candidate[], reelsDir: string, outDir: string, log: (line: string) => void): Promise<string[]> {
  const { mkdir } = await import("node:fs/promises");
  await mkdir(outDir, { recursive: true });
  await warnStandIns(candidates, log);
  const serveUrl = await bundleReel(reelsDir, log);
  const files: string[] = [];
  for (const c of candidates) {
    const out = join(outDir, `${finalName(c)}.mp4`);
    files.push(out);
    const voice = `${stem(c)}.voice.mp4`;
    const { props, bgm, energy } = await reelProps(c);
    await renderReel(c, serveUrl, props, voice, log);
    const music = await clipMusic(c, bgm, energy, props.duration, log);
    log(`mixing #${c.rank} over "${music.track.name}"`);
    await mixUnder(voice, music.file, music.start, props.duration, out);
  }
  return files;
}

/** Name the styles in use whose real fonts are not installed here, so stand-ins are never a surprise. */
export async function warnStandIns(candidates: Candidate[], log: (line: string) => void) {
  const { homedir } = await import("node:os");
  const { readdir } = await import("node:fs/promises");
  const dirs = [join(homedir(), "Library", "Fonts"), "/Library/Fonts", "/System/Library/Fonts", "/System/Library/Fonts/Supplemental"];
  const files = (await Promise.all(dirs.map((dir) => readdir(dir).catch(() => [] as string[])))).flat().map((f) => f.toLowerCase().replace(/[^a-z0-9]/g, ""));
  const missing = new Set<string>();
  for (const c of candidates) {
    const style = (await readJson<{ style?: Style }>(`${stem(c)}.captions.json`).catch(() => ({}) as { style?: Style })).style;
    for (const font of style ? WANTED[style] : []) {
      const key = font.toLowerCase().replace(/[^a-z0-9]/g, "");
      if (!files.some((f) => f.includes(key))) missing.add(font);
    }
  }
  if (missing.size) log(`fonts not installed, using free stand-ins: ${[...missing].join(", ")} (install them on this Mac to use the real ones)`);
}
