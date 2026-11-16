import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import type { Candidate, Sentence } from "./types.ts";
import { MAX_CLIP_SECONDS, MAX_RANGE_SECONDS, MIN_CLIP_SECONDS, blocks, fits } from "./candidates.ts";
import { fmt } from "./shared.ts";

export const RUBRIC_PATH = join(import.meta.dirname, "..", "prompts", "rubric.md");

/** The GOAT framework's hook types and attention triggers (see the skill's HOOK_ and RETENTION_FRAMEWORK). */
export const HOOK_TYPES = ["relatable", "triggering", "negative", "curiosity", "authority", "contrarian", "emotional", "statistical", "story", "question", "aspirational", "mystery"] as const;
export const TRIGGERS = ["info", "loop", "contrast", "progress", "shift", "interrupt", "question", "reveal", "payoff"] as const;
const score = z.number().min(0).max(10);

export const Pick = z.object({
  startSentence: z.number().int(),
  endSentence: z.number().int(),
  drop: z.array(z.number().int()).default([]),
  hookType: z.enum(HOOK_TYPES),
  hook: score,
  retention: score,
  value: score,
  emotion: score,
  clarity: score,
  triggers: z.array(z.object({ sentence: z.number().int(), type: z.enum(TRIGGERS) })),
  takeaway: z.string().min(1),
  title: z.string(),
  hookLine: z.string(),
  emphasis: z.array(z.string()),
  mood: z.string(),
  why: z.string(),
});
export const Picks = z.object({ picks: z.array(Pick) });
type Pick = z.infer<typeof Pick>;

/** Hook weighs most: a clip nobody stops for is never watched to the payoff. */
export const WEIGHTS = { hook: 0.3, retention: 0.25, value: 0.2, emotion: 0.15, clarity: 0.1 };
/** Below this a clip leans on context the viewer never saw, whatever else it has. */
export const MIN_CLARITY = 6;
const PICKS_PER_BLOCK = 8;

const EXAMPLE = {
  picks: [{
    startSentence: 12, endSentence: 27, drop: [19, 20],
    hookType: "contrarian", hook: 8, retention: 7, value: 8, emotion: 6, clarity: 9,
    triggers: [{ sentence: 14, type: "contrast" }, { sentence: 22, type: "reveal" }, { sentence: 27, type: "payoff" }],
    takeaway: "One sentence: what the viewer leaves with.",
    title: "…", hookLine: "the hook sentence, verbatim", emphasis: ["…"], mood: "tense", why: "…",
  }],
};

const FORMAT = [
  "## Output",
  "",
  "Write your picks as JSON to the picks file named at the top, in exactly this shape:",
  "",
  "```json",
  JSON.stringify(EXAMPLE, null, 1),
  "```",
  "",
  "startSentence and endSentence are the [numbers] below, inclusive: the first is the hook, the last the payoff.",
  "`drop` lists sentences inside the range to cut (never the first or last).",
  `hookType is one of: ${HOOK_TYPES.join(", ")}.`,
  `Trigger types are: ${TRIGGERS.join(", ")}.`,
  `Picks from every block go in the one list; overlaps, illegal lengths and clarity under ${MIN_CLARITY} are dropped when ranking.`,
].join("\n");

/**
 * The scorer's whole job in one file: rubric, output format, and the transcript
 * as numbered sentences split into ~20-minute blocks. Claude reads this in the
 * skill session and writes picks.json; no API call happens here.
 */
export async function brief(all: Sentence[], picksPath: string): Promise<string> {
  const rubric = (await readFile(RUBRIC_PATH, "utf8"))
    .replaceAll("{{maxPicks}}", String(PICKS_PER_BLOCK))
    .replaceAll("{{min}}", String(MIN_CLIP_SECONDS))
    .replaceAll("{{max}}", String(MAX_CLIP_SECONDS))
    .replaceAll("{{range}}", String(MAX_RANGE_SECONDS));
  const parts = blocks(all).map((block, n, arr) => {
    const head = `## Block ${n + 1}/${arr.length} (${fmt(block[0].start)}–${fmt(block.at(-1)!.end)}), up to ${PICKS_PER_BLOCK} picks`;
    const lines = block.map((s) => `[${s.i}] ${fmt(s.start)}–${fmt(s.end)} S${s.speaker}: ${s.text}`);
    return [head, ...lines].join("\n");
  });
  return [`Picks file: ${picksPath}`, rubric.trim(), FORMAT, ...parts].join("\n\n") + "\n";
}

const weigh = (p: Pick) => (Object.keys(WEIGHTS) as (keyof typeof WEIGHTS)[]).reduce((a, k) => a + p[k] * WEIGHTS[k], 0);

/** Pure: turn raw picks into ordered, non-overlapping, legal candidates. Exported for the check. */
export function rank(all: Sentence[], picks: Pick[], top: number): Candidate[] {
  const legal = picks
    .filter((p) => p.clarity >= MIN_CLARITY && fits(all, p.startSentence, p.endSentence, p.drop))
    .map((p) => ({ p, total: weigh(p) }))
    .sort((a, b) => b.total - a.total);

  const kept: typeof legal = [];
  for (const c of legal) {
    const overlaps = kept.some(
      (k) => c.p.startSentence <= k.p.endSentence && k.p.startSentence <= c.p.endSentence,
    );
    if (!overlaps) kept.push(c);
    if (kept.length === top) break;
  }

  return kept.map(({ p, total }, n) => {
    const dropped = new Set(p.drop);
    const keep = all.slice(p.startSentence, p.endSentence + 1).filter((s) => !dropped.has(s.i));
    return {
      rank: n + 1,
      in: all[p.startSentence].start,
      out: all[p.endSentence].end,
      durationSeconds: Math.round(keep.reduce((a, s) => a + s.end - s.start, 0)),
      scores: { hook: p.hook, retention: p.retention, value: p.value, emotion: p.emotion, clarity: p.clarity },
      total: Math.round(total * 10) / 10,
      title: p.title,
      hookType: p.hookType,
      hookLine: p.hookLine,
      takeaway: p.takeaway,
      emphasis: p.emphasis,
      mood: p.mood,
      why: p.why,
      skip: [...dropped].sort((a, b) => a - b).map((i) => [all[i].start, all[i].end] as [number, number]),
      text: keep.map((s) => s.text).join(" "),
    };
  });
}
