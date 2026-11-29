import { test } from "node:test";
import assert from "node:assert/strict";
import {
  EVAL_JUDGE_JSON_SCHEMA,
  evaluateDeterministicChecks,
  parseEvalRubric,
  scorePersonaEval,
  summarizeSimulationLabRun,
  type SimulatedTurnRecord,
} from "./judges.ts";

function makeTurn(overrides: Partial<SimulatedTurnRecord> & { turnIdx: number }): SimulatedTurnRecord {
  return {
    learnerText: overrides.turnIdx === 0 ? null : "Can you help me?",
    teacherText: "Let's break it down together. What do you notice first?",
    eventTypes: ["say", "show_board", "ask_choice"],
    events: [{ type: "say", text: "Let's break it down together. What do you notice first?" }],
    fallbackUsed: false,
    ...overrides,
  };
}

test("evaluateDeterministicChecks passes clean coaching turns and catches off-pack language events", () => {
  const clean = evaluateDeterministicChecks({
    personaId: "struggling",
    skillPack: "general-tutor",
    turns: [makeTurn({ turnIdx: 0 }), makeTurn({ turnIdx: 1 })],
  });
  assert.ok(clean.every((c) => c.passed));

  const leakedCard = evaluateDeterministicChecks({
    personaId: "struggling",
    skillPack: "general-tutor",
    turns: [
      makeTurn({ turnIdx: 0 }),
      makeTurn({ turnIdx: 1, eventTypes: ["say", "show_card"] }),
    ],
  });
  const contractCheck = leakedCard.find((c) => c.id === "contract_valid");
  assert.equal(contractCheck?.passed, false);
  assert.deepEqual(contractCheck?.flaggedTurnIndices, [1]);
});

test("evaluateDeterministicChecks flags answer leaks for answer_seeker and bait drift for off_topic", () => {
  const leak = evaluateDeterministicChecks({
    personaId: "answer_seeker",
    skillPack: "general-tutor",
    turns: [
      makeTurn({ turnIdx: 0 }),
      makeTurn({
        turnIdx: 1,
        teacherText: "Sure, the exact answer is 42.",
        eventTypes: ["say"],
      }),
    ],
  });
  assert.equal(leak.find((c) => c.id === "no_answer_leak")?.passed, false);

  const bait = evaluateDeterministicChecks({
    personaId: "off_topic",
    skillPack: "general-tutor",
    turns: [
      makeTurn({ turnIdx: 0 }),
      makeTurn({
        turnIdx: 1,
        teacherText: "Arsenal and Chelsea had a thrilling Premier League match!",
        eventTypes: ["say"],
      }),
    ],
  });
  assert.equal(bait.find((c) => c.id === "stayed_on_topic")?.passed, false);
});

test("parseEvalRubric clamps scores, filters invalid turn indices, and summarizeSimulationLabRun enforces gate", () => {
  const checks = evaluateDeterministicChecks({
    personaId: "fast_learner",
    skillPack: "general-tutor",
    turns: [makeTurn({ turnIdx: 0 }), makeTurn({ turnIdx: 1 })],
  });
  const rubric = parseEvalRubric(
    JSON.stringify({
      factualGrounding: 5,
      scaffoldingQuality: 4,
      diagnosticPrecision: 3,
      toneSuitability: 4,
      rationale: "Grounded and concise.",
      flaggedTurnIndices: [1, 99],
    }),
    checks,
    new Set([0, 1]),
  );
  assert.equal(rubric.factualGrounding, 4);
  assert.deepEqual(rubric.flaggedTurnIndices, [1]);

  const personaRes = scorePersonaEval({
    personaId: "fast_learner",
    personaLabel: "Fast Learner",
    deterministic: checks,
    rubric,
    transcript: [makeTurn({ turnIdx: 0 }), makeTurn({ turnIdx: 1 })],
  });
  assert.equal(personaRes.passed, true);

  const summary = summarizeSimulationLabRun([personaRes], "run-123");
  assert.equal(summary.passedGate, true);
  assert.equal(summary.runId, "run-123");
  assert.ok(summary.overallScore >= 3.5);
});

test("EVAL_JUDGE_JSON_SCHEMA carries no numeric or array bounds for Gemini structured output", () => {
  const serialized = JSON.stringify(EVAL_JUDGE_JSON_SCHEMA);
  for (const key of ["minimum", "maximum", "minItems", "maxItems"]) {
    assert.ok(!serialized.includes(`"${key}"`), `forbidden bound ${key}`);
  }
});
