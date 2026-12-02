import test from "node:test";
import assert from "node:assert/strict";
import { selectMainHomeCourses, type MainHomeCandidate } from "./main-home-selection.ts";

function make(companyId: string, count: number, startMinute = 0): MainHomeCandidate[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `${companyId}-${i}`,
    companyId,
    // later index = flagged later = newer
    flaggedAt: new Date(Date.UTC(2026, 0, 1, 0, startMinute + i)).toISOString(),
  }));
}

function countBy(list: MainHomeCandidate[]) {
  const out: Record<string, number> = {};
  for (const c of list) out[c.companyId] = (out[c.companyId] ?? 0) + 1;
  return out;
}

test("4 studios with 6 flagged courses each share 12 slots 3/3/3/3", () => {
  const all = [...make("flag", 6), ...make("a", 6), ...make("b", 6), ...make("c", 6)];
  const picked = selectMainHomeCourses(all, { flagshipCompanyId: "flag" });
  assert.equal(picked.length, 12);
  assert.deepEqual(countBy(picked), { flag: 3, a: 3, b: 3, c: 3 });
});

test("flagship always gets at least 2 slots even with many studios", () => {
  const all = [
    ...make("flag", 5),
    ...["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l"].flatMap((s, i) => make(s, 2, 100 + i)),
  ];
  const picked = selectMainHomeCourses(all, { flagshipCompanyId: "flag" });
  assert.equal(picked.length, 12);
  assert.equal(countBy(picked).flag, 2);
});

test("one studio cannot crowd out others", () => {
  const all = [...make("big", 16), ...make("small", 1)];
  const picked = selectMainHomeCourses(all);
  assert.equal(picked.length, 12);
  assert.equal(countBy(picked).small, 1);
  assert.equal(countBy(picked).big, 11);
});

test("fills remaining slots when only some studios have more courses", () => {
  const all = [...make("flag", 1), ...make("a", 10)];
  const picked = selectMainHomeCourses(all, { flagshipCompanyId: "flag" });
  assert.equal(picked.length, 11);
  assert.deepEqual(countBy(picked), { flag: 1, a: 10 });
});

test("newest flagged course of an academy is picked first", () => {
  const picked = selectMainHomeCourses(make("a", 3), { slots: 1 });
  assert.equal(picked[0].id, "a-2");
});

test("no flagship flagged courses still works; empty input gives empty output", () => {
  assert.deepEqual(selectMainHomeCourses([], { flagshipCompanyId: "flag" }), []);
  const picked = selectMainHomeCourses(make("a", 2), { flagshipCompanyId: "flag" });
  assert.equal(picked.length, 2);
});
