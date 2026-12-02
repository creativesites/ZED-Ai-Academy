import test from "node:test";
import assert from "node:assert/strict";
import {
  averageBestQuizScore,
  generateInviteCode,
  isValidInviteCode,
  progressPercent,
  toCsv,
  validateTeamInput,
} from "./teams.ts";

test("invite codes are valid and random", () => {
  const a = generateInviteCode();
  const b = generateInviteCode();
  assert.ok(isValidInviteCode(a));
  assert.equal(a.length, 16);
  assert.notEqual(a, b);
  assert.equal(isValidInviteCode("short"), false);
  assert.equal(isValidInviteCode("has-dash-in-it-xx"), false);
});

test("team input validation", () => {
  assert.deepEqual(validateTeamInput({ name: "  Sales   team ", orgName: " Acme Ltd ", sizeBand: "11-50" }), {
    ok: true, value: { name: "Sales team", orgName: "Acme Ltd", sizeBand: "11-50" },
  });
  assert.equal(validateTeamInput({ name: "x" }).ok, false);
  const r = validateTeamInput({ name: "Ops", sizeBand: "huge" });
  assert.ok(r.ok && r.value.sizeBand === null);
});

test("progress percent", () => {
  assert.equal(progressPercent({ completedLessons: 3, totalLessons: 12, completed: false }), 25);
  assert.equal(progressPercent({ completedLessons: 0, totalLessons: 0, completed: false }), 0);
  assert.equal(progressPercent({ completedLessons: 2, totalLessons: 12, completed: true }), 100);
});

test("quiz average uses best attempt per quiz", () => {
  assert.equal(averageBestQuizScore([]), null);
  assert.equal(
    averageBestQuizScore([
      { quiz_id: "a", score: 40 },
      { quiz_id: "a", score: 80 },
      { quiz_id: "b", score: 100 },
    ]),
    90
  );
});

test("csv escapes quotes and formula injection", () => {
  assert.equal(toCsv([["a\"b", "=SUM(A1)", 3]]), '"a""b","\'=SUM(A1)","3"\r\n');
});
