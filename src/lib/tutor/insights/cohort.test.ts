import { test } from "node:test";
import assert from "node:assert/strict";
import {
  computeAtRiskLearnersFallback,
  computeInterventionOutcome,
  isAssignmentVisibleToLearner,
  parseSqlCohortInsightsPayload,
  parseWindowDays,
} from "./cohort.ts";

test("parseWindowDays accepts 7 and 30 and defaults everything else to null", () => {
  assert.equal(parseWindowDays("7"), 7);
  assert.equal(parseWindowDays("30"), 30);
  assert.equal(parseWindowDays("90"), null);
  assert.equal(parseWindowDays(null), null);
});

test("parseSqlCohortInsightsPayload normalizes SQL RPC JSON into TenantInsightsSummary", () => {
  const parsed = parseSqlCohortInsightsPayload({
    totalSessions: 20,
    completedSessions: 15,
    completionRatePct: 75,
    totalSpeakingMinutes: 42.5,
    uniqueLearners: 8,
    trackedObjectives: 1,
    objectives: [
      {
        objectiveKey: "obj-1",
        objectiveText: "Calculate unit margin",
        learnerCount: 8,
        avgLevel: 2.1,
        avgMasteryPct: 70,
        solidCount: 4,
        practisingCount: 2,
        strugglingCount: 2,
      },
    ],
    topMisconceptions: [
      {
        objectiveKey: "obj-1",
        objectiveText: "Calculate unit margin",
        misconceptionCount: 3,
        partialCount: 1,
        correctCount: 4,
        affectedLearners: 2,
        sampleDetails: ["Added COGS instead of subtracting"],
        affectedUserIds: ["u1", "u2"],
        latestAt: "2026-11-28T10:00:00Z",
      },
    ],
  });
  assert.ok(parsed);
  assert.equal(parsed.totalSessions, 20);
  assert.equal(parsed.objectives[0]?.metCount, 4);
  assert.equal(parsed.objectives[0]?.reviewCount, 2);
  assert.equal(parsed.topMisconceptions[0]?.learnerCount, 2);
});

test("computeAtRiskLearnersFallback ranks learners with active misconceptions and weak objectives", () => {
  const profiles = new Map([
    ["u1", { fullName: "Chanda Mwale", email: "chanda@example.com" }],
    ["u2", { fullName: "Mutale Banda", email: "mutale@example.com" }],
  ]);
  const list = computeAtRiskLearnersFallback({
    masteryRows: [
      { userId: "u1", objectiveText: "Prompt roles", level: 1, pMastery: 0.25, status: "needs_review", lastResult: "misconception" },
      { userId: "u2", objectiveText: "Prompt roles", level: 3, pMastery: 0.92, status: "mastered", lastResult: "correct" },
    ],
    profilesById: profiles,
  });
  assert.equal(list.length, 1);
  assert.equal(list[0]?.userId, "u1");
  assert.equal(list[0]?.fullName, "Chanda Mwale");
});

test("isAssignmentVisibleToLearner enforces targeted learner privacy before cohort/tenant visibility", () => {
  const targeted = new Set(["u-target"]);
  assert.equal(
    isAssignmentVisibleToLearner({
      userId: "u-target",
      groupId: null,
      learnerGroupIds: new Set(),
      targetedUserIds: targeted,
    }),
    true,
  );
  assert.equal(
    isAssignmentVisibleToLearner({
      userId: "u-other",
      groupId: null,
      learnerGroupIds: new Set(),
      targetedUserIds: targeted,
    }),
    false,
  );
  assert.equal(
    isAssignmentVisibleToLearner({
      userId: "u-group",
      groupId: "grp-1",
      learnerGroupIds: new Set(["grp-1"]),
      targetedUserIds: null,
    }),
    true,
  );
});

test("computeInterventionOutcome calculates completion count and average mastery lift percentage points", () => {
  const outcome = computeInterventionOutcome({
    targets: [
      { userId: "u1", baselineMastery: 0.3 },
      { userId: "u2", baselineMastery: 0.4 },
    ],
    completedUserIds: new Set(["u1"]),
    currentMasteryByUser: new Map([
      ["u1", 0.7],
      ["u2", 0.5],
    ]),
  });
  assert.equal(outcome.targetCount, 2);
  assert.equal(outcome.completedCount, 1);
  assert.equal(outcome.avgLiftPct, 25); // (+40pp and +10pp) / 2 = +25pp
});
