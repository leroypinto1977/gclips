import { test } from "node:test";
import assert from "node:assert/strict";
import { buildLines, joinLines, parsePhrases, pushAt, segmentAt, shotsOf, sourceRanges, snapLines } from "./motion.ts";
import { bestWindow, rankWindows, tracksFrom, youtubeId } from "./bgm.ts";
import { looped, onsetsOf, speechChunks, unloop } from "./captions.ts";
import type { Segment, Shot } from "./types.ts";

test("speech between pauses merges into chunks of at most 3.5 s span", () => {
  assert.deepEqual(speechChunks([[1, 1.3], [2, 2.2], [5, 5.5]], 8), [[0, 2], [2.2, 5], [5.5, 8]]);
});

test("Whisper loops are caught and cut back to one copy", () => {
  assert.ok(looped("வெல்த்து னுடன்னுடன்னுடன்னுடன்"));
  assert.ok(!looped("இந்த இந்த வீடு"));
  assert.equal(unloop("நீங்கள் இந்த இந்த இந்த இந்த இந்த"), "நீங்கள் இந்த");
});

test("markup: *punch* runs, / breaks phrases, long phrases split at five words", () => {
  assert.deepEqual(parsePhrases("Dubai safest place-nu / enakku *theriyum*"), [
    [{ w: "Dubai", punch: false }, { w: "safest", punch: false }, { w: "place-nu", punch: false }],
    [{ w: "enakku", punch: false }, { w: "theriyum", punch: true }],
  ]);
  assert.deepEqual(parsePhrases("never seen *in your life*")[0].map((x) => x.punch), [false, false, true, true, true]);
  assert.deepEqual(parsePhrases("a b c d e f g").map((p) => p.length), [5, 2]);
  assert.deepEqual(parsePhrases("Verum *500,000*-ku vaanginen")[0].map((x) => [x.w, x.punch]), [["Verum", false], ["500,000-ku", true], ["vaanginen", false]]);
});

test("each phrase is a line, words share the chunk's time by length", () => {
  const lines = buildLines([{ start: 0, end: 6, text: "Control dhaan / romba *powerful*" }]);
  assert.deepEqual(lines.map((l) => l.words.map((w) => w.w).join(" ")), ["Control dhaan", "romba powerful"]);
  assert.equal(lines[0].start, 0);
  assert.ok(Math.abs(lines[1].end - 6) < 1e-9);
  assert.ok(lines[1].words[1].punch && !lines[1].words[0].punch);
});

test("the BGM sheet: YouTube rows only, numbered by sheet row, emotions merged", () => {
  const csv = 'BGM Name,BGM Drive link,Emotion 1,Emotion 2,Character,Movie name\nKGF,kgf.mp3,Mass,victory,Hero,KGF\n"Petta, Theme",https://youtu.be/XjhCyd0Jf0w?si=x,Mass,Mass,Hero,Petta\n';
  assert.deepEqual(tracksFrom(csv), [{ n: 3, name: "Petta, Theme", url: "https://youtu.be/XjhCyd0Jf0w?si=x", emotions: ["mass"], character: "hero", movie: "Petta" }]);
});

test("music starts at the loudest stretch of the clip's length", () => {
  const samples = Array.from({ length: 100 }, (_, i) => ({ t: i / 10, m: i >= 40 && i < 70 ? -10 : -30 }));
  assert.equal(bestWindow(samples, 3), 3.9);
});

test("edit timeline: shots merge across jump cuts, reel time maps back to source", () => {
  const segs: Segment[] = [
    { start: 0, end: 2, src: 0, shot: 0, step: 0, kind: "crop", x: 0.4 },
    { start: 2, end: 4, src: 3, shot: 0, step: 1, kind: "crop", x: 0.4 },
    { start: 4, end: 6, src: 7, shot: 1, step: 0, kind: "fit" },
  ];
  assert.deepEqual(shotsOf(segs), [{ start: 0, end: 4, kind: "crop", x: 0.4 }, { start: 4, end: 6, kind: "fit" }]);
  assert.deepEqual(sourceRanges(segs, 1, 5), [[1, 2], [3, 5], [7, 8]]);
  assert.equal(segmentAt(segs, 3)?.step, 1);
});

test("track ids come out of every link form the sheet uses", () => {
  assert.equal(youtubeId("https://youtu.be/C4NJMjVQQrU?si=qSKQ"), "C4NJMjVQQrU");
  assert.equal(youtubeId("https://www.youtube.com/watch?v=C4NJMjVQQrU"), "C4NJMjVQQrU");
  assert.equal(youtubeId("https://youtube.com/shorts/TwKwf44JgHE?si=jC"), "TwKwf44JgHE");
  assert.equal(youtubeId("kgf-don-bgm-52639.mp3"), undefined);
});

test("phrases appear when their first word is said; a Whisper time far from the even estimate is replaced by it", () => {
  // Even estimate by syllables over 10–16 s: 10, 11.67, 13.67.
  const close = buildLines([{ start: 10, end: 16, text: "unga kitta / kaasu irundha / *selavu* pannalaam", starts: [10.1, 11.8, 13.5] }]);
  assert.deepEqual(close.map((l) => +l.start.toFixed(2)), [10.1, 11.8, 13.5], "Whisper's times kept when they agree");
  const far = buildLines([{ start: 10, end: 16, text: "unga kitta / kaasu irundha / *selavu* pannalaam", starts: [10.2, 12.9, 13.9] }]);
  assert.deepEqual(far.map((l) => +l.start.toFixed(2)), [10.2, 11.67, 13.9], "the second, 1.2 s off, falls back to the estimate");
  assert.ok(Math.abs(far[2].end - 16) < 1e-9);
  // English translating Tamil: the estimate follows the Tamil words before each phrase, not the English length.
  const en = buildLines([{ start: 10, end: 16, text: "if you have money / you can *spend* it", shares: [0, 0.75] }]);
  assert.deepEqual(en.map((l) => +l.start.toFixed(2)), [10, 14.5]);
});

test("music stretch follows the clip's energy and never opens on silence", () => {
  // 60 s track: silent first 10 s, quiet 10–30 s, loud 30–50 s, medium 50–60 s.
  const samples = Array.from({ length: 600 }, (_, i) => ({ t: i / 10, m: i < 100 ? -70 : i < 300 ? -30 : i < 500 ? -12 : -20 }));
  assert.ok(rankWindows(samples, 8, "high")[0] >= 30 && rankWindows(samples, 8, "high")[0] <= 42, "high: inside the loud part");
  const low = rankWindows(samples, 8, "low")[0];
  assert.ok(low >= 10 && low <= 22, `low: inside the quiet part, got ${low}`);
  assert.ok(rankWindows(samples, 8, "mid").every((t) => t >= 10), "never starts in the silent intro");
});

test("the push-in runs across a whole shot, through its jump cuts", () => {
  const shots: Shot[] = [{ start: 0, end: 10, kind: "crop", x: 0.5 }, { start: 10, end: 20, kind: "fit" }];
  assert.equal(pushAt(0, shots), 1);
  assert.ok(pushAt(5, shots) > 1 && pushAt(5, shots) < pushAt(9.9, shots), "keeps moving inside the shot");
  assert.equal(pushAt(10, shots), 1, "a new camera shot starts its own push");
});


test("onsets: the start of each voiced run after a dip", () => {
  const rate = 1000;
  const x: number[] = [];
  const tone = (ms: number) => { for (let i = 0; i < ms; i++) x.push(Math.round(8000 * Math.sin(i))); };
  const hush = (ms: number) => { for (let i = 0; i < ms; i++) x.push(0); };
  hush(300); tone(400); hush(150); tone(300); hush(30); tone(200); hush(200);
  assert.deepEqual(onsetsOf(x, rate), [0.3, 0.85], "a 30 ms dip is not a new run");
});

test("snapLines: a phrase moves to the nearest onset in reach, shows a touch early, keeps its words in step", () => {
  const line = (start: number, end: number) => ({ start, end, words: [{ w: "a", start, end: (start + end) / 2, punch: false }, { w: "b", start: (start + end) / 2, end, punch: false }] });
  const out = snapLines([line(0.6, 1.6), line(1.6, 3)], [0.1, 0.95, 1.7], 0.04);
  assert.ok(Math.abs(out[0].start - 0.91) < 1e-9, "0.6 → onset 0.95, less the lead");
  assert.ok(out[0].words[1].start > out[0].start && out[0].words[1].start < out[0].end);
  assert.ok(Math.abs(out[1].start - 1.66) < 1e-9);
  assert.equal(snapLines([line(5, 6)], [2])[0].start, 5 - 0.04, "no onset in reach: unchanged but for the lead");
});

test("subtitle lines: phrases said back to back join up to the word limit", () => {
  const w = (x: string, a: number) => ({ w: x, start: a, end: a + 0.3, punch: false });
  const l = (a: number, b: number, ...xs: string[]) => ({ start: a, end: b, words: xs.map((x, i) => w(x, a + i * 0.3)) });
  const out = joinLines([l(0, 0.6, "if", "you"), l(0.7, 1.3, "have", "money"), l(1.4, 2, "you", "can"), l(3, 3.5, "spend")], 5);
  assert.deepEqual(out.map((x) => x.words.map((y) => y.w).join(" ")), ["if you have money", "you can", "spend"]);
  assert.deepEqual([out[0].start, out[0].end], [0, 1.3]);
});
