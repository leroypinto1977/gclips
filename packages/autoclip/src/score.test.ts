import { test } from "node:test";
import assert from "node:assert/strict";
import { rank } from "./score.ts";
import type { Sentence } from "./types.ts";

// 100 sentences, 2 s each (1.8 s of speech).
const s: Sentence[] = Array.from({ length: 100 }, (_, i) => ({
  i, text: `s${i}.`, start: i * 2, end: i * 2 + 1.8, speaker: 0,
}));
const pick = (a: number, b: number, hook: number, extra: { clarity?: number; drop?: number[] } = {}) => ({
  startSentence: a, endSentence: b, drop: extra.drop ?? [],
  hookType: "contrarian" as const, hook, retention: 5, value: 5, emotion: 5, clarity: extra.clarity ?? 8,
  triggers: [], takeaway: "t", title: "t", hookLine: "h", emphasis: [], mood: "calm", why: "w",
});

test("rank drops illegal lengths and unclear clips, resolves overlaps by score, keeps top N", () => {
  const out = rank(s, [
    pick(0, 3, 10),                 // 8 s, too short → dropped
    pick(10, 24, 6),                // 30 s
    pick(12, 26, 9),                // overlaps the one above with a higher score → wins
    pick(40, 48, 10, { clarity: 4 }), // needs context → dropped however good the hook
    pick(50, 64, 7),                // 30 s
    pick(80, 99, 2),                // lowest → cut by top=2
  ], 2);
  assert.deepEqual(out.map((c) => [c.rank, c.in, c.out]), [[1, 24, 53.8], [2, 100, 129.8]]);
  assert.equal(out[0].total, Math.round((9 * 0.3 + 5 * 0.25 + 5 * 0.2 + 5 * 0.15 + 8 * 0.1) * 10) / 10);
  assert.equal(out[0].text.split(" ").length, 15);
});

test("dropped sentences leave the text, shorten the clip and become skip ranges", () => {
  const [c] = rank(s, [pick(10, 24, 8, { drop: [15, 16] })], 1);
  assert.equal(c.text.split(" ").length, 13);
  assert.equal(c.durationSeconds, Math.round(13 * 1.8));
  assert.deepEqual(c.skip, [[30, 31.8], [32, 33.8]]);
});
