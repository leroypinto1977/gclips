import { test } from "node:test";
import assert from "node:assert/strict";
import { buildLines, parsePhrases, pushAt, segmentAt, shotsOf, sourceRanges, zoomAt, zoomCues } from "./motion.ts";
import { bestWindow, rankWindows, tracksFrom, youtubeId } from "./bgm.ts";
import { looped, speechChunks, unloop } from "./captions.ts";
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

test("zoom-out on every cut, punch-ins on punch words spaced 3 s apart and clear of cuts", () => {
  const shots: Shot[] = [{ start: 0, end: 10, kind: "crop", x: 0.5 }, { start: 10, end: 20, kind: "fit" }];
  const w = (t: number) => ({ start: t, end: t + 1, words: [{ w: "x", start: t, end: t + 0.5, punch: true }] });
  const cues = zoomCues([w(2), w(4), w(5.5), w(9.5), w(14)], shots);
  assert.deepEqual(cues.map((c) => [c.t, c.kind, c.originY]), [[0, "out", 0.3], [2, "in", 0.3], [5.5, "in", 0.3], [10, "out", 0.5], [14, "in", 0.5]]);
  assert.equal(zoomAt(0, cues).scale, 1.07);
  assert.ok(Math.abs(zoomAt(1.5, cues).scale - 1) < 1e-9, "settled after the zoom-out");
  assert.ok(Math.abs(zoomAt(2.5, cues).scale - 1.06) < 1e-9, "punched in");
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

test("phrases appear when their first word is said, when word timings are given", () => {
  const lines = buildLines([{ start: 10, end: 16, text: "unga kitta / kaasu irundha / *selavu* pannalaam", starts: [10.2, 12.9, 14.1] }]);
  assert.deepEqual(lines.map((l) => [+l.start.toFixed(2), +l.end.toFixed(2)]), [[10.2, 12.9], [12.9, 14.1], [14.1, 16]]);
  // Timings out of order (a bad word index) fall back to sharing by length.
  const fallback = buildLines([{ start: 0, end: 6, text: "a / b", starts: [3, 1] }]);
  assert.equal(fallback[0].start, 0);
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
