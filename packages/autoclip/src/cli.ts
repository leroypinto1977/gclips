#!/usr/bin/env -S npx tsx
import { parseArgs } from "node:util";
import { join } from "node:path";
import { writeFile } from "node:fs/promises";
import { hires, ingest } from "./ingest.ts";
import { transcribe } from "./transcribe.ts";
import { sentences } from "./candidates.ts";
import { Picks, brief, rank } from "./score.ts";
import { reelCuts, reframePlans } from "./cut.ts";
import { captionBrief } from "./compose.ts";
import { buildPreviews, exportPreviews } from "./hyperframes.ts";
import { parseFormats } from "./formats.ts";
import { readdir } from "node:fs/promises";
import { exists, fmt, readJson, writeJson } from "./shared.ts";
import type { Candidate, Sentence, Source, Word } from "./types.ts";

const USAGE = `usage:
  autoclip prep <youtube-url | video-file> [--out DIR] [--lang CODE]
      download (or link a 16:9 file), transcribe locally, write <out>/<id>/brief.md for Claude to score
  autoclip cut <video-id> [--out DIR] [--top N] [--no-cut]
      read <out>/<id>/picks.json, rank, render the top N as 1080×1920 Reels
  autoclip reframe <video-id> [--out DIR] [--reels LIST]
      re-frame cut reels (faces, main speaker, crops) without changing the edit
  autoclip captions <video-id> [--out DIR] [--lang CODE]
      transcribe each reel (Tamil unless --lang), write <out>/<id>/captions.md for Claude to caption
  autoclip render <video-id> [--out DIR] [--formats LIST] [--reels LIST]
      preview + export in one go: finished reels → <out>/<id>/final/
      (with --formats, every reel in every format → <out>/<id>/final/F03-headline/<reel>.mp4)
  autoclip preview <video-id> [--out DIR] [--formats LIST] [--reels LIST]
      each reel as an editable HyperFrames project → <out>/<id>/preview/<reel>/
  autoclip export <video-id> [--out DIR]
      render the HyperFrames projects as edited → <out>/<id>/final/

  --out     work directory, one subfolder per video id  (default $AUTOCLIP_OUT or .autoclip)
  --lang    spoken language for Whisper, e.g. en, hi    (default auto)
  --top     how many candidates to keep                 (default 5)
  --planned how many of the top were Claude's own plan  (default: all); the rest are
            "extra", picks made because more were asked for, and finals say so
  --no-cut  rank and print only, write no mp4s
  --formats numbered formats, e.g. 1,2,3,4,8 or 1-30 or all (see FORMATS.md)
  --reels   only these reels by rank, e.g. 1 or 1,3

needs yt-dlp, ffmpeg, whisper-cli and python3 on PATH; no API keys.`;

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    out: { type: "string", default: process.env.AUTOCLIP_OUT ?? ".autoclip" },
    lang: { type: "string" },
    top: { type: "string", default: "5" },
    planned: { type: "string" },
    "no-cut": { type: "boolean", default: false },
    formats: { type: "string" },
    reels: { type: "string" },
  },
});
const [cmd, arg] = positionals;
const formatList = () => (values.formats ? parseFormats(values.formats) : []);
/** The video's reels, or only the ranks --reels names. */
async function chosen(dir: string): Promise<Candidate[]> {
  const all = await readJson<Candidate[]>(join(dir, "candidates.json"));
  if (!values.reels) return all;
  const ranks = new Set(values.reels.split(",").map((r) => Number(r.trim())));
  return all.filter((c) => ranks.has(c.rank));
}
const log = (line: string) => console.error(`· ${line}`);

try {
  if (cmd === "prep" && arg) {
    log("ingesting");
    const source = await ingest(arg, values.out);
    log(`${source.title} (${fmt(source.durationSeconds)})`);
    log("transcribing locally (first run of a long video takes a few minutes)");
    const words = await transcribe(source, { language: values.lang, log });
    const all = sentences(words);
    const dir = join(values.out, source.id);
    await writeJson(join(dir, "sentences.json"), all);
    const briefPath = join(dir, "brief.md");
    await writeFile(briefPath, await brief(all, join(dir, "picks.json")));
    log(`${words.length} words, ${all.length} sentences`);
    console.log(`id: ${source.id}\nbrief: ${briefPath}\npicks: ${join(dir, "picks.json")}`);
  } else if (cmd === "cut" && arg) {
    const dir = join(values.out, arg);
    const picksPath = join(dir, "picks.json");
    if (!(await exists(picksPath))) throw new Error(`no ${picksPath}; score ${join(dir, "brief.md")} first`);
    const source = await readJson<Source>(join(dir, "source.json"));
    const all = await readJson<Sentence[]>(join(dir, "sentences.json"));
    const parsed = Picks.safeParse(await readJson(picksPath));
    if (!parsed.success) throw new Error(`picks.json is malformed: ${parsed.error.message}`);
    const planned = values.planned === undefined ? Infinity : Number(values.planned);
    let candidates: Candidate[] = rank(all, parsed.data.picks, Number(values.top)).map((c) => ({ ...c, origin: c.rank <= planned ? "planned" : "extra" }));
    if (!values["no-cut"]) {
      candidates = await reelCuts(source, await hires(source, log), candidates, join(dir, "reels"), log);
    }
    const outPath = join(dir, "candidates.json");
    await writeJson(outPath, candidates);

    console.log(`\n${source.title}  (${parsed.data.picks.length} picks, ${candidates.length} kept)\n`);
    for (const c of candidates) {
      const sc = c.scores;
      console.log(`#${c.rank}  ${fmt(c.in)}–${fmt(c.out)}  ~${c.durationSeconds}s spoken  ${c.total}  (hook ${sc.hook} · retention ${sc.retention} · value ${sc.value} · emotion ${sc.emotion} · clarity ${sc.clarity})`);
      console.log(`    ${c.title}`);
      console.log(`    ${c.hookType} hook: "${c.hookLine}"  [${c.mood}]${c.skip.length ? `  drops ${c.skip.length} sentence(s)` : ""}`);
      console.log(`    takeaway: ${c.takeaway}`);
      console.log(`    ${c.why}`);
      if (c.segments) {
        const shotCount = new Set(c.segments.map((s) => s.shot)).size;
        console.log(`    edit: ${c.segments.length} pieces, ${shotCount} camera shot(s), ${c.segments.length - shotCount} jump cut(s)`);
      }
      if (c.cutFile) console.log(`    ${c.cutFile}`);
      console.log();
    }
    console.log(`full detail: ${outPath}`);
  } else if ((cmd === "preview" || cmd === "export") && arg) {
    const dir = join(values.out, arg);
    if (cmd === "preview") {
      for (const d of await buildPreviews(await chosen(dir), join(dir, "reels"), join(dir, "preview"), log, formatList())) console.log(d);
    } else {
      const root = join(dir, "preview");
      if (!(await exists(root))) throw new Error(`no ${root}; run preview first`);
      // Projects sit in preview/<reel>/, or preview/F03-headline/<reel>/ for formats.
      const projects: string[] = [];
      for (const e of await readdir(root, { withFileTypes: true })) {
        if (!e.isDirectory()) continue;
        const p = join(root, e.name);
        if (await exists(join(p, "index.html"))) projects.push(p);
        else for (const r of await readdir(p, { withFileTypes: true })) if (r.isDirectory() && (await exists(join(p, r.name, "index.html")))) projects.push(join(p, r.name));
      }
      for (const f of await exportPreviews(projects.sort(), join(dir, "final"), log)) console.log(f);
    }
  } else if (cmd === "reframe" && arg) {
    const dir = join(values.out, arg);
    await reframePlans(await readJson<Source>(join(dir, "source.json")), await chosen(dir), log);
  } else if ((cmd === "captions" || cmd === "render") && arg) {
    const dir = join(values.out, arg);
    const candidates = await readJson<Candidate[]>(join(dir, "candidates.json"));
    if (cmd === "captions") {
      const source = await readJson<Source>(join(dir, "source.json"));
      const brief = await captionBrief(source, candidates, await readJson<Word[]>(join(dir, "words.json")), log, values.lang);
      await writeFile(join(dir, "captions.md"), brief);
      console.log(`captions brief: ${join(dir, "captions.md")}`);
    } else {
      // The same two steps as preview + export, run straight through.
      const projects = await buildPreviews(await chosen(dir), join(dir, "reels"), join(dir, "preview"), log, formatList());
      for (const f of await exportPreviews(projects, join(dir, "final"), log)) console.log(f);
    }
  } else {
    console.error(USAGE);
    process.exit(2);
  }
} catch (err) {
  console.error(`\nautoclip: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
}
