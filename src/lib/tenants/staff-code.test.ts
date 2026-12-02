import test from "node:test";
import assert from "node:assert/strict";
import { generateStaffCode, isUsableStaffCode, staffCodeMatches } from "./staff-code.ts";

test("placeholder, short or missing stored codes are never usable", () => {
  for (const stored of [null, undefined, "", "0000", "000000", "12345", "  "]) {
    assert.equal(isUsableStaffCode(stored), false, String(stored));
    assert.equal(staffCodeMatches(stored, stored), false, String(stored));
  }
});

test("matching codes are accepted, with surrounding whitespace ignored", () => {
  assert.equal(staffCodeMatches("483920", "483920"), true);
  assert.equal(staffCodeMatches("483920", " 483920 "), true);
});

test("wrong or partial codes are rejected", () => {
  assert.equal(staffCodeMatches("483920", "483921"), false);
  assert.equal(staffCodeMatches("483920", "48392"), false);
  assert.equal(staffCodeMatches("483920", ""), false);
  assert.equal(staffCodeMatches("483920", null), false);
});

test("generated codes are 8 digits, usable, and vary", () => {
  const codes = new Set(Array.from({ length: 50 }, () => generateStaffCode()));
  for (const c of codes) {
    assert.match(c, /^[1-9]\d{7}$/);
    assert.equal(isUsableStaffCode(c), true);
  }
  assert.ok(codes.size > 45);
});

import { staffCodeBlocked, STAFF_CODE_LIMITS } from "./staff-code-limit.ts";

test("staff code attempts are throttled per person and per academy", () => {
  assert.equal(staffCodeBlocked(0, 0), null);
  assert.equal(staffCodeBlocked(STAFF_CODE_LIMITS.perUser - 1, 0), null);
  assert.match(String(staffCodeBlocked(STAFF_CODE_LIMITS.perUser, 0)), /15 minutes/);
  assert.match(String(staffCodeBlocked(0, STAFF_CODE_LIMITS.perAcademy)), /paused/);
});
