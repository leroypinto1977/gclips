import assert from "node:assert/strict";
import { test } from "node:test";
import { FORMATS, applyFormat, parseFormats, Captions } from "./formats.ts";

test("formats: fifty-seven, numbered 1–57, no two share fonts, layout and grade", () => {
  const ns = Object.keys(FORMATS).map(Number);
  assert.deepEqual(ns, Array.from({ length: 57 }, (_, k) => k + 1));
  const looks = ns.map((n) => `${FORMATS[n].style}/${FORMATS[n].frame}/${FORMATS[n].grade}`);
  assert.equal(new Set(looks).size, looks.length, "two formats share a look");
  assert.equal(new Set(ns.map((n) => FORMATS[n].name)).size, 57, "names are unique");
});

test("parseFormats: lists, ranges and all", () => {
  assert.deepEqual(parseFormats("1,2,3,4,8"), [1, 2, 3, 4, 8]);
  assert.deepEqual(parseFormats("3-5, 8"), [3, 4, 5, 8]);
  assert.equal(parseFormats("all").length, 57);
  assert.throws(() => parseFormats("58"), /no format 58/);
});

test("titles: every format has one, a 5–8 word gist", () => {
  for (const [n, f] of Object.entries(FORMATS)) assert.ok(f.title, `format ${n} has no title`);
  const parse = (claim: string) => Captions.safeParse({ style: "minimal", bgm: 10, lines: [], titles: { claim } }).success;
  assert.equal(parse("Money can't buy time"), false);
  assert.equal(parse("Money can't buy *a father's time*"), true);
  assert.equal(parse("A busy dad learns that money can never buy time"), false);
});

test("applyFormat: picks the title by angle with a fallback, the track by slot, the graphics by density", () => {
  const base = Captions.parse({
    style: "minimal", bgm: 10, bgmAlts: [11], lines: [], titles: { claim: "Money can't buy a father's time", warning: "Stop selling your time for money" },
    graphics: [{ kind: "ring", i: 1 }, { kind: "burst", i: 2 }],
  });
  const f3 = applyFormat(base, 3); // question title, slot 2, light
  assert.equal(f3.title, "Money can't buy a father's time");
  assert.equal(f3.bgm, 11);
  assert.equal(f3.graphics.length, 1);
  const f2 = applyFormat(base, 2); // warning title, slot 1
  assert.deepEqual([f2.title, f2.bgm, f2.hook], ["Stop selling your time for money", 11, ""]);
  const f1 = applyFormat(base, 1); // claim title, slot 0
  assert.deepEqual([f1.title, f1.bgm, f1.style, f1.frame], ["Money can't buy a father's time", 10, "minimal", "tall"]);
  assert.equal(applyFormat(base, 5).graphics.length, 0);
  // Across the catalogue the ring shows up as each of its siblings, so pages do not all show the same graphic.
  const kinds = new Set(Object.keys(FORMATS).map((n) => applyFormat(base, Number(n)).graphics[0]?.kind).filter(Boolean));
  assert.deepEqual([...kinds].sort(), ["focus", "halo", "outline", "ring"]);
});

test("page titles: marked words take the punch tier, else the last two", async () => {
  const { titleTiers } = await import("./pages.ts");
  assert.deepEqual(titleTiers("5 signs of *true friends*").filter((x) => x.punch).map((x) => x.w), ["true", "friends"]);
  assert.deepEqual(titleTiers("Is your partner emotionally mature").filter((x) => x.punch).map((x) => x.w), ["emotionally", "mature"]);
  assert.deepEqual(titleTiers("*Psychology* of fomo").map((x) => x.punch), [true, false, false]);
});
