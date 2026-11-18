import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSegments, editGraph, keepRanges, layout, mainIdentity, parsePauses, shots, skipRange, snapIn, snapOut, steady, type Face, type Sample } from "./reframe.ts";

test("edges snap to the nearest pause and keep the pad inside it", () => {
  // Whisper says speech starts at 10.0; the real pause is 10.2–10.55.
  assert.equal(snapIn(10, [[10.2, 10.55]]), 10.3);
  assert.equal(snapOut(20, [[19.9, 21]]), 20.15);
  // A short pause gives up its whole length rather than the pad reaching into speech.
  assert.equal(snapIn(10, [[9.9, 10.0]]), 9.9);
  // Nothing within a second: plain pad.
  assert.equal(snapIn(10, [[12, 13]]), 9.75);
});

test("silencedetect log parses, including silences open at the window edges", () => {
  const log = "silence_end: 0.4 | silence_duration: 0.4\nsilence_start: 1.2\nsilence_end: 1.5\nsilence_start: 2.4";
  assert.deepEqual(parsePauses(log, 100, 2.6), [[100, 100.4], [101.2, 101.5], [102.4, 102.6]]);
});

const one = (x: number): Face[] => [[x, 0.4, 0.12, 0.2, 0.9]];
const three: Face[] = [[0.27, 0.4, 0.045, 0.08, 0.9], [0.55, 0.4, 0.048, 0.08, 0.9], [0.85, 0.4, 0.04, 0.07, 0.9]];
const at = (from: number, to: number, faces: Face[]): Sample[] =>
  Array.from({ length: (to - from) * 2 }, (_, i) => ({ t: from + i / 2, faces }));

test("one face crops on it, a spread group fits whole, nobody means centre; chin height recorded", () => {
  assert.deepEqual(layout(at(0, 3, one(0.3))), { kind: "crop", x: 0.3, y: 0.5 }); // face centre 0.4, height 0.2 → chin 0.5
  assert.deepEqual(layout(at(0, 3, one(0.05))).kind, "crop");
  assert.ok(Math.abs((layout(at(0, 3, one(0.05))) as { x: number }).x - 0.158) < 0.01, "clamped inside the frame");
  assert.deepEqual(layout(at(0, 3, three)), { kind: "fit", y: 0.44 });
  assert.deepEqual(layout(at(0, 3, [])), { kind: "crop", x: 0.5 });
  // A small face at the edge beside a close-up does not widen the crop.
  assert.deepEqual(layout(at(0, 3, [...one(0.5), [0.95, 0.4, 0.04, 0.07, 0.8]])), { kind: "crop", x: 0.5, y: 0.5 });
});

test("shots split at ffmpeg's cuts and at face jumps it missed, not at detection flicker", () => {
  const samples = [
    ...at(0, 4, one(0.3)),
    { t: 4, faces: [] }, // one missed detection: not a shot change
    ...at(4.5, 8, one(0.3)),
    ...at(8, 12, one(0.7)), // host camera; ffmpeg missed this cut
    ...at(12, 16, three), // wide shot; ffmpeg found this one at 12.1
  ];
  const out = shots([12.1], samples, 16);
  assert.deepEqual(out.map((s) => [s.start, s.end, s.kind === "fit" ? "fit" : s.x]), [
    [0, 7.75, 0.3],
    [7.75, 12.1, 0.7],
    [12.1, 16, "fit"],
  ]);
});

test("only real dead air goes, with a breath kept; dropped stretches go; no stutter pieces", () => {
  const keep = keepRanges(10, [[2, 2.4], [4, 5], [9.9, 10]], [[6, 7.95]]);
  // 2–2.4 is rhythm and stays; 4–5 shrinks to 4.15 / 4.85; 6–7.95 is dropped; 9.9–10 is too short to cut.
  assert.deepEqual(keep.map(([a, b]) => [+a.toFixed(2), +b.toFixed(2)]), [[0, 4.15], [4.85, 6], [7.95, 10]]);
  // Cutting both pauses would leave 3.65–4.25 (0.6 s) alone between two cuts: a stutter, so the first pause is put back.
  assert.deepEqual(keepRanges(10, [[3, 3.8], [4.1, 5.1]]).map(([a, b]) => [+a.toFixed(2), +b.toFixed(2)]), [[0, 4.25], [4.95, 10]]);
});

test("segments: kept ranges split at camera cuts, reel time runs on, jump cuts alternate the step", () => {
  const shotList = [
    { start: 0, end: 5, kind: "crop" as const, x: 0.3 },
    { start: 5, end: 10, kind: "fit" as const },
  ];
  const segs = buildSegments([[0, 2], [3, 6], [7, 10]], shotList);
  assert.deepEqual(segs.map((s) => [s.start, s.end, s.src, s.shot, s.step, s.kind]), [
    [0, 2, 0, 0, 0, "crop"],
    [2, 4, 3, 0, 1, "crop"], // jump cut inside shot 0: step flips
    [4, 5, 5, 1, 0, "fit"], // camera cut: step resets
    [5, 8, 7, 1, 1, "fit"], // jump cut inside shot 1
  ]);
  assert.equal((segs[0] as { x: number }).x, 0.3);
});

test("edit graph: a trimmed picture and sound branch per piece, faded, joined, scaled", () => {
  const g = editGraph([{ start: 0, end: 2, src: 1, shot: 0, step: 0, kind: "crop", x: 0.5 }, { start: 2, end: 3, src: 4, shot: 0, step: 1, kind: "crop", x: 0.5 }]);
  assert.match(g, /^\[0:v\]split=2\[sv0\]\[sv1\];\[1:a\]asplit=2\[sa0\]\[sa1\]/);
  assert.match(g, /\[sv1\]trim=start=4\.000:end=5\.000/);
  assert.match(g, /afade=t=out:st=0\.990:d=0\.01\[a1\]/);
  assert.match(g, /\[v0\]\[a0\]\[v1\]\[a1\]concat=n=2:v=1:a=1\[vc\]\[a\];\[vc\]scale=2560:1440/);
});

test("a dropped filler with no pause after it leaves its neighbour's words alone", () => {
  // The real case: "okay" (866.7–867.0) runs straight into "when you own a land" (867.0–867.86),
  // Whisper puts the "okay" sentence at 866.4–867.3, and the next real pause is after "land".
  const gaps: [number, number][] = [[865.41, 866.71], [867.86, 868.3]];
  const [from, to] = skipRange(866.4, 867.3, gaps);
  assert.ok(to <= 867.0, `cut must stop before "when" (867.0), stopped at ${to}`);
  assert.ok(Math.abs(from - 865.49) < 1e-9);
  // A filler with clean pauses either side goes completely.
  assert.deepEqual(skipRange(10, 11, [[9.6, 9.9], [11.1, 11.5]]).map((x) => +x.toFixed(2)), [9.68, 11.42]);
});

test("identity: the main speaker is the most-seen face; a two-shot holds on him, leaning toward the other; one crop per camera", () => {
  const unit = (v: number[]) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
  const kennet = unit([1, 0.1, 0, 0]);
  const host = unit([0, 0.1, 1, 0]);
  const face = (x: number, e: number[]): number[] => [x, 0.4, 0.1, 0.18, 0.9, ...e];
  const close = (t: number, x: number) => ({ t, faces: [face(x, kennet)] });
  const clips = [[close(0, 0.46), close(0.5, 0.47), { t: 1, faces: [face(0.5, host)] }, close(1.5, 0.45)]];
  const main = mainIdentity(clips)!;
  assert.ok(main[0] > 0.9, "the face seen most is the main speaker");
  // A two-shot in one room: host at 0.45, Kennet at 0.7. Held on Kennet, leaning toward the host.
  const two = [0, 0.5, 1].map((t) => ({ t, faces: [face(0.45, host), face(0.7, kennet)] }));
  const l = layout(two, main);
  assert.ok(l.kind === "crop" && l.main && l.x < 0.7 && l.x > 0.55, "on Kennet, leaning toward the host");
  // A split screen: host's half centred at 0.25, Kennet's at 0.75. Held on Kennet alone, away from the divider.
  const split = layout([0, 0.5, 1].map((t) => ({ t, faces: [face(0.25, host), face(0.75, kennet)] })), main);
  assert.ok(split.kind === "crop" && split.x > 0.75, "clear of the divider");
  // Two shots of the same camera measured a little apart get one crop.
  const s = steady([{ start: 0, end: 2, kind: "crop", x: 0.45, main: true }, { start: 2, end: 4, kind: "crop", x: 0.48, main: true }]);
  assert.equal(s[0].kind === "crop" && s[0].x, s[1].kind === "crop" && s[1].x);
});
