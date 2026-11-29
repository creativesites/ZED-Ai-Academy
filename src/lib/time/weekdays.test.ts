import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_TIMEZONE,
  getIsoWeekdayInTimezone,
  safeTimezone,
  todayIsoInTimezone,
} from "./weekdays.ts";

test("todayIsoInTimezone accounts for Africa/Lusaka UTC+2 midnight rollover", () => {
  // 2026-11-28 22:30 UTC is 2026-11-29 00:30 CAT (Africa/Lusaka)
  const date = new Date("2026-11-28T22:30:00.000Z");
  assert.equal(todayIsoInTimezone("Africa/Lusaka", date), "2026-11-29");
  assert.equal(todayIsoInTimezone("UTC", date), "2026-11-28");
});

test("getIsoWeekdayInTimezone returns ISO Mon=1..Sun=7", () => {
  // 2026-11-29 is Sunday in Lusaka; 22:30Z on Saturday 28th is Sunday 29th in Lusaka
  const date = new Date("2026-11-28T22:30:00.000Z");
  assert.equal(getIsoWeekdayInTimezone("Africa/Lusaka", date), 7);
  assert.equal(getIsoWeekdayInTimezone("UTC", date), 6);
});

test("safeTimezone falls back to Africa/Lusaka on invalid zone", () => {
  assert.equal(safeTimezone("Invalid/Zone"), DEFAULT_TIMEZONE);
  assert.equal(safeTimezone(null), DEFAULT_TIMEZONE);
  assert.equal(safeTimezone("Africa/Johannesburg"), "Africa/Johannesburg");
});
