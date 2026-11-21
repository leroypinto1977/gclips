import { readFile } from "node:fs/promises";
import { basename, join } from "node:path";
import type { Candidate, Source, Word } from "./types.ts";
import type { Plan } from "./cut.ts";
import { type Chunk, speechChunks, speechOnsets, tamilChunks } from "./captions.ts";
import { silences } from "./reframe.ts";
import { buildLines, snapLines, sourceRanges, type Spoken } from "./motion.ts";
import { fetchTrack, loadBank, musicStart, type Track } from "./bgm.ts";
import { cached, exists, readJson } from "./shared.ts";
import { timed } from "./bank.ts";
import { Captions, ENERGIES, FORMATS, applyFormat } from "./formats.ts";
import { WANTED, type Style } from "../remotion/styles.ts";

export { Captions, ENERGIES, FRAMES, type Frame } from "./formats.ts";

/** The styles Claude picks from; the page formats' own styles (src/pages.ts) are set by a format, never chosen. */
const STYLE_NOTES: Partial<Record<Style, string>> = {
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
export async function captionBrief(source: Source, candidates: Candidate[], words: Word[], log: (line: string) => void, lang = "ta"): Promise<string> {
  const rubric = await readFile(join(import.meta.dirname, "..", "prompts", "english.md"), "utf8");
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
      log(`transcribing #${c.rank} (${lang})`);
      // Transcribe the edit itself, so chunk times are reel times with the dead air already gone.
      const len = plan.segments.at(-1)?.end ?? 0;
      const spans = speechChunks(await silences(c.cutFile!, 0, len, 0.15), len);
      const tamil = await tamilChunks(c.cutFile!, 0, spans, `${stem(c)}.chunks`, log, lang);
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

/** Everything the composition needs for one clip, timed in seconds from its start; dressed in format `format` when given. */
export async function reelProps(c: Candidate, format?: number) {
  const plan = await readJson<Plan>(`${stem(c)}.json`);
  const chunks = await readJson<Chunk[]>(`${stem(c)}.chunks.json`);
  const path = `${stem(c)}.captions.json`;
  if (!(await exists(path))) throw new Error(`no ${path}; caption the clip from captions.md first`);
  const parsed = Captions.safeParse(await readJson(path));
  if (!parsed.success) throw new Error(`${path} is malformed: ${parsed.error.message}`);
  // Every reel carries a title; outside the page formats, the clip's claim wording (or the nearest it has).
  const base = parsed.data;
  const data = format ? applyFormat(base, format) : { ...base, title: base.title || (["claim", "question", "warning", "callout", "number"] as const).map((a) => base.titles[a]).find(Boolean) || "" };
  const chunk = (i: number) => {
    const k = chunks[i];
    if (!k) throw new Error(`${path}: no chunk ${i}`);
    return k;
  };
  const spoken: Spoken[] = data.lines.map((l) => {
    const k = chunk(l.i);
    // Phrase start times from the words Claude pointed at; words Whisper did not time fall back to proportional.
    const starts = l.at?.map((n) => k.words?.[n]?.start).filter((t): t is number => t !== undefined);
    // The same pointers as a share of the chunk's Tamil, by letters, for the even-rate cross-check.
    const lens = (k.words ?? []).map((w) => w.w.length);
    const total = lens.reduce((a, b) => a + b, 0);
    const shares = total && l.at?.every((n) => n < lens.length) ? l.at.map((n) => lens.slice(0, n).reduce((a, b) => a + b, 0) / total) : undefined;
    return { start: k.start, end: k.end, text: l.text, starts: starts?.length === l.at?.length ? starts : undefined, shares };
  });
  // Phrases pinned to where their sound actually starts in the edit's audio.
  const onsets = await cached<number[]>(`${stem(c)}.onsets.json`, () => speechOnsets(c.cutFile!));
  const lines = snapLines(buildLines(spoken), onsets);
  const { frame, style, hook, bgm, energy, accent, title, titleStyle, grade, punchAccent, progress } = data;
  const graphics = data.graphics.map((g) => timed(g, chunk));
  const props = {
    video: basename(c.cutFile!), duration: plan.segments.at(-1)?.end ?? 0, hook, lines, style, frame, graphics, accent, title, titleStyle, grade, punchAccent, progress,
    segments: plan.segments,
    /** The page format's caption and title treatment, and the colour around its picture. */
    look: format ? FORMATS[format].look : undefined, box: format ? FORMATS[format].look?.box : undefined, bg: (format && FORMATS[format].look?.bg) || "black",
  };
  return { props, bgm: [bgm, ...data.bgmAlts], energy };
}

/** The Remotion bundle that draws reels, served from the folder holding the cuts. */
export async function bundleReel(reelsDir: string, log: (line: string) => void): Promise<string> {
  const { bundle } = await import("@remotion/bundler");
  log("bundling the composition");
  return bundle({ entryPoint: join(import.meta.dirname, "..", "remotion", "index.ts"), publicDir: reelsDir });
}

type Props = Awaited<ReturnType<typeof reelProps>>["props"];
export type TimedGraphic = Props["graphics"][number];

/** Render one reel's picture unless `out` is newer than the clip's edit plan (its framing). */
export async function renderReel(c: Candidate, serveUrl: string, inputProps: Props, out: string, log: (line: string) => void): Promise<void> {
  const { stat } = await import("node:fs/promises");
  const fresh = await stat(out).then((v) => stat(`${stem(c)}.json`).then((plan) => v.mtimeMs > plan.mtimeMs), () => false);
  if (fresh) return;
  const { renderMedia, selectComposition } = await import("@remotion/renderer");
  log(`rendering #${c.rank}'s picture: ${inputProps.frame}`);
  const composition = await selectComposition({ serveUrl, id: "Reel", inputProps });
  await renderMedia({ composition, serveUrl, codec: "h264", outputLocation: out, inputProps, crf: 18, pixelFormat: "yuv420p", audioBitrate: "192k" });
}

/** planned-01-…, extra-06-…: the finals say which clips Claude chose and which were added on request. */
export const finalName = (c: Candidate) => `${c.origin ?? "planned"}-${basename(c.cutFile!, ".mp4")}`;

/** The clip's BGM track file and where in it the music starts. */
export async function clipMusic(c: Candidate, bgm: number | number[], energy: (typeof ENERGIES)[number], duration: number, log: (line: string) => void) {
  // Tracks to try in order: a sheet row can go private or vanish, and one dead link should not stop a run.
  const rows = [...new Set(Array.isArray(bgm) ? bgm : [bgm])];
  const bank = await loadBank();
  for (const [k, n] of rows.entries()) {
    const track = bank.find((t: Track) => t.n === n);
    if (!track) throw new Error(`${stem(c)}.captions.json: bgm row ${n} is not in the BGM sheet`);
    try {
      const file = await fetchTrack(track);
      return { track, file, start: await musicStart(file, duration, energy, log, track.name) };
    } catch (err) {
      if (k === rows.length - 1) throw err;
      log(`bgm row ${n} ("${track.name}") could not be fetched (${err instanceof Error ? err.message.split("\n")[0].slice(0, 120) : err}); using row ${rows[k + 1]} instead`);
    }
  }
  throw new Error("no bgm rows given");
}

/** Name the styles in use whose real fonts are not installed here, so stand-ins are never a surprise. */
export async function warnStandIns(styles: Style[], log: (line: string) => void) {
  const { homedir } = await import("node:os");
  const { readdir } = await import("node:fs/promises");
  const dirs = [process.env.AUTOCLIP_FONTS ?? join(homedir(), "gclips", "fonts"), join(homedir(), "Library", "Fonts"), "/Library/Fonts", "/System/Library/Fonts", "/System/Library/Fonts/Supplemental"];
  const files = (await Promise.all(dirs.map((dir) => readdir(dir).catch(() => [] as string[])))).flat().map((f) => f.toLowerCase().replace(/[^a-z0-9]/g, ""));
  const missing = new Set<string>();
  for (const style of styles) {
    for (const font of WANTED[style] ?? []) {
      const key = font.toLowerCase().replace(/[^a-z0-9]/g, "");
      if (!files.some((f) => f.includes(key))) missing.add(font);
    }
  }
  if (missing.size) log(`fonts not installed, using free stand-ins: ${[...missing].join(", ")} (install them on this Mac to use the real ones)`);
}
