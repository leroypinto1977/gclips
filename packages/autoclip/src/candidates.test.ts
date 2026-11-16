import { test } from "node:test";
import assert from "node:assert/strict";
import { blocks, fits, sentences } from "./candidates.ts";
import type { Word } from "./types.ts";

/** `n` words, 0.3 s each with 0.1 s gaps; `text` decides punctuation. */
function words(text: string, startAt = 0, speaker = 0): Word[] {
  return text.split(" ").map((w, i) => ({
    w,
    start: startAt + i * 0.4,
    end: startAt + i * 0.4 + 0.3,
    speaker,
  }));
}

test("sentences split on terminal punctuation", () => {
  const s = sentences(words("I said no. Then he laughed! Why?"));
  assert.deepEqual(
    s.map((x) => x.text),
    ["I said no.", "Then he laughed!", "Why?"],
  );
  assert.equal(s[1].i, 1);
});

test("sentences split on a long pause with no punctuation", () => {
  const a = words("so we kept going");
  const b = words("and nobody noticed", 10);
  const s = sentences([...a, ...b]);
  assert.equal(s.length, 2);
  assert.equal(s[1].start, 10);
});

test("fits enforces 10–60 s of speech, dropped sentences counted out", () => {
  // 200 sentences of ~2 s each (5 words × 0.4 s).
  const all: Word[] = [];
  for (let i = 0; i < 200; i++) all.push(...words("one two three four five.", i * 2));
  const s = sentences(all);
  assert.equal(s.length, 200);
  assert.equal(fits(s, 0, 3), false); // ≈ 8 s, too short
  assert.equal(fits(s, 0, 14), true); // ≈ 30 s
  assert.equal(fits(s, 0, 34), false); // ≈ 70 s, too long
  assert.equal(fits(s, 0, 34, [10, 11, 12, 13, 14, 15]), true); // 70 s less 6 × 1.8 s ≈ 59 s
  assert.equal(fits(s, 0, 14, [0]), false); // never drop the hook
  assert.equal(fits(s, 0, 50, [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]), false); // > 90 s stretch
  assert.equal(fits(s, 5, 2), false); // inverted
  assert.equal(fits(s, 190, 205), false); // out of range
});

test("blocks cover every sentence and overlap by at least one clip", () => {
  const all: Word[] = [];
  for (let i = 0; i < 2000; i++) all.push(...words("one two three four five.", i * 2));
  const s = sentences(all);
  const b = blocks(s, 600);
  assert.ok(b.length > 1);
  assert.equal(b[0][0].i, 0);
  assert.equal(b[b.length - 1].at(-1)!.i, s.length - 1);
  for (let k = 1; k < b.length; k++) {
    const prevEnd = b[k - 1].at(-1)!.end;
    const nextStart = b[k][0].start;
    assert.ok(prevEnd - nextStart >= 90, `block ${k} overlaps by ${prevEnd - nextStart}s`);
  }
});
