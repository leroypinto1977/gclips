import assert from "node:assert/strict";
import { test } from "node:test";
import { timed, varietyWarnings } from "./bank.ts";

test("variety: flags a template in three reels, a repeated set and one accent everywhere", () => {
  const w = varietyWarnings([
    { name: "#1", kinds: ["ring"], accent: "lime" },
    { name: "#2", kinds: ["ring", "list"], accent: "lime" },
    { name: "#3", kinds: ["list", "ring"], accent: "lime" },
  ]);
  assert.ok(w.some((x) => x.startsWith('"ring" is used in 3 reels')));
  assert.ok(w.some((x) => x.includes("#2 and #3 use the same graphics")));
  assert.ok(w.some((x) => x.includes("lime accent")));
  assert.deepEqual(varietyWarnings([{ name: "#1", kinds: ["ring"], accent: "lime" }, { name: "#2", kinds: ["list"], accent: "cyan" }]), []);
});

test("timed: lists get one moment per item, versus answers on its second chunk", () => {
  const chunk = (i: number) => ({ start: i * 3, end: i * 3 + 2 });
  const list = timed({ kind: "list", items: [{ i: 1, label: "a" }, { i: 4, label: "b" }] }, chunk);
  assert.deepEqual([list.start, list.ats, list.end], [3, [3, 12], 15]);
  const vs = timed({ kind: "versus", i: 2, j: 3, left: "Rich", right: "Poor" }, chunk);
  assert.deepEqual([vs.start, vs.at], [6, 9]);
});
