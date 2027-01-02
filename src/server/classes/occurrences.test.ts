import test from "node:test";
import assert from "node:assert/strict";
import { dayOf, occurrences, place, wallTime, weekOf, whenWords, type ScheduleRow } from "./occurrences.ts";

const weekly = (over: Partial<ScheduleRow>): ScheduleRow => ({
  id: "a", company_id: "c", title: "Business 101", topics_covered: null, group: null, is_recurring: true,
  starts_at: "2026-01-01T00:00:00Z", ends_at: "2026-01-01T01:00:00Z",
  day_of_week: 2, start_time_only: "18:00:00", end_time_only: "19:00:00", ...over,
});
const at = (s: string) => new Date(s);

test("a weekly class appears once a week, in Zambian time", () => {
  const got = occurrences([weekly({})], at("2026-12-28T00:00:00Z"), at("2027-01-04T00:00:00Z"));
  assert.deepEqual(got.map((g) => g.startsAt), ["2026-12-29T16:00:00.000Z"]);
});

test("a class just after midnight in Zambia belongs to that day, though UTC is still on the day before", () => {
  const got = occurrences([weekly({ day_of_week: 3, start_time_only: "00:30", end_time_only: "01:30" })], ...dayOf(at("2026-12-29T22:15:00Z")));
  assert.deepEqual(got.map((g) => g.startsAt), ["2026-12-29T22:30:00.000Z"]);
});

test("a class that runs past midnight is still on after midnight", () => {
  const row = weekly({ start_time_only: "23:00", end_time_only: "00:30" });
  const got = occurrences([row], at("2026-12-29T22:10:00Z"), at("2026-12-29T23:00:00Z"));
  assert.deepEqual(got.map((g) => [g.startsAt, g.endsAt]), [["2026-12-29T21:00:00.000Z", "2026-12-29T22:30:00.000Z"]]);
});

test("one-off classes use their own dates, and everything is in order", () => {
  const once = weekly({ id: "b", is_recurring: false, starts_at: "2026-12-29T08:00:00Z", ends_at: "2026-12-29T09:00:00Z" });
  const got = occurrences([weekly({}), once], ...dayOf(at("2026-12-29T07:00:00Z")));
  assert.deepEqual(got.map((g) => g.id), ["b", "a"]);
});

test("the day starts at midnight in Zambia", () => {
  assert.deepEqual(dayOf(at("2026-12-29T22:15:00Z")).map((d) => d.toISOString()), ["2026-12-29T22:00:00.000Z", "2026-12-30T22:00:00.000Z"]);
});

test("times are Zambian, and a week starts on Monday", () => {
  assert.deepEqual(wallTime("2027-01-31T22:30:00Z"), { date: "2027-02-01", time: "00:30" });
  assert.deepEqual(place("2027-01-31", "22:30", "00:30").map((t) => new Date(t).toISOString()), ["2027-01-31T20:30:00.000Z", "2027-01-31T22:30:00.000Z"]);
  assert.equal(weekOf("2027-01-31T21:00:00Z"), "2027-01-25"); // Sunday night
  assert.equal(weekOf("2027-01-31T22:00:00Z"), "2027-02-01"); // midnight, so Monday
  const once = { is_recurring: false, day_of_week: null, start_time_only: null, end_time_only: null, starts_at: "2027-01-31T16:00:00Z", ends_at: "2027-01-31T17:30:00Z" };
  assert.equal(whenWords(once), "Sunday 31 January, 18:00 to 19:30");
  assert.equal(whenWords({ ...once, is_recurring: true, day_of_week: 4, start_time_only: "18:00:00", end_time_only: "19:30:00" }), "Every Thursday, 18:00 to 19:30");
});
