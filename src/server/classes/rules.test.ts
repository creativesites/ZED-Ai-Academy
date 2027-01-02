import test from "node:test";
import assert from "node:assert/strict";
import { canStart, classKey, dealTables, emptiest, problem, readKey, startingPlan, tidy } from "./rules.ts";

const time = { title: "Business 101", topic: "Pricing", startsAt: "2026-12-29T16:00:00.000Z", endsAt: "2026-12-29T17:00:00.000Z" };

test("a class key names one class and reads back", () => {
  const id = "92000000-0000-4000-8000-000000000001", key = classKey(id, time.startsAt);
  assert.equal(key, `${id}~1798560000`);
  assert.deepEqual(readKey(key), { scheduleId: id, startsAt: new Date(time.startsAt) });
});
test("the starting plan fills the time and is ready to teach", () => {
  for (const [end, total] of [["2026-12-29T17:00:00.000Z", 60], ["2026-12-29T16:15:00.000Z", 15], ["2026-12-29T18:00:00.000Z", 120]] as const) {
    const plan = startingPlan({ ...time, endsAt: end });
    assert.equal(plan.reduce((n, s) => n + s.minutes, 0), total);
    assert.deepEqual(plan.map(problem), [null, null, null, null]);
  }
});
test("an unfinished step says what is missing", () => {
  const [s] = startingPlan(time);
  assert.equal(problem({ ...s, kind: "poll", question: "Which?", options: ["A", ""] }), "Needs a question and two answers");
  assert.equal(problem({ ...s, kind: "poll", question: "Which?", options: ["A", "B"] }), null);
  assert.equal(problem({ ...s, kind: "slides", slides: [{ title: "", lines: [""] }] }), "Add a slide");
  assert.deepEqual(tidy([s, s, s]).map((x) => x.id), ["welcome", "welcome-2", "welcome-3"]);
});
test("a class starts from half an hour early until it should end", () => {
  const at = (t: string) => canStart(time.startsAt, time.endsAt, Date.parse(t));
  assert.deepEqual([at("2026-12-29T15:29:00Z"), at("2026-12-29T15:30:00Z"), at("2026-12-29T16:50:00Z"), at("2026-12-29T17:01:00Z")], [false, true, true, false]);
});
test("tables hold about four, and mixing splits people who agree", () => {
  const people = Array.from({ length: 13 }, (_, i) => `p${i}`), sizes = (t: Map<string, number>) => [0, 1, 2].map((n) => [...t.values()].filter((v) => v === n).length);
  assert.deepEqual(sizes(dealTables(people, null).table), [4, 4, 5]);
  const votes = new Map(people.slice(0, 6).map((p, i) => [p, i < 3 ? 0 : 1]));
  const mixed = dealTables(people, votes);
  assert.equal(mixed.count, 3);
  assert.deepEqual(new Set(["p0", "p1", "p2"].map((p) => mixed.table.get(p))).size, 3, "three who agree sit at three tables");
  assert.equal(dealTables([], null).count, 1);
  assert.equal(emptiest([0, 0, 1, null], 3), 2);
});
