import { test } from "node:test";
import assert from "node:assert/strict";
import { runPersonaSimulation, runSimulationLabSuite, type EvalFlowSpec } from "./simulator.ts";

const SAMPLE_FLOW: EvalFlowSpec = {
  title: "Unit Margin Basics",
  goal: "Calculate gross margin from revenue and direct cost.",
  skillPack: "business-case",
  maxMinutes: 8,
  beats: [
    { id: "step-1", goal: "Understand gross margin = revenue minus COGS" },
    { id: "step-2", goal: "Check a concrete kiosk margin example" },
  ],
  targetItems: [{ text: "Gross Margin", meaning: "Revenue minus cost of goods sold" }],
  objectives: [{ id: "obj-margin", text: "Compute gross margin accurately" }],
  lessonText: "Gross margin equals revenue minus direct cost of goods sold (COGS).",
};

test("runPersonaSimulation runs multi-turn teacher + learner + server-graded choice loop in memory", async () => {
  let teacherCall = 0;
  const { result, totalTokens } = await runPersonaSimulation({
    flow: SAMPLE_FLOW,
    personaId: "struggling",
    turnsPerPersona: 2,
    deps: {
      now: () => 1_700_000_000_000,
      generateTeacherTurn: async () => {
        teacherCall++;
        if (teacherCall === 1) {
          return {
            text: JSON.stringify({
              events: [
                { type: "say", text: "Welcome! Let's calculate gross margin for a Lusaka fruit stand." },
                { type: "show_board", kind: "equation", text: "\\text{Margin} = \\text{Revenue} - \\text{COGS}" },
                {
                  type: "ask_choice",
                  question: "If revenue is K100 and COGS is K60, what is gross margin?",
                  options: ["K40", "K160"],
                  answer: ["K40"],
                  objective: "obj-margin",
                },
              ],
            }),
            totalTokens: 120,
          };
        }
        return {
          text: JSON.stringify({
            events: [
              { type: "say", text: "Nice effort! Let's check why subtracting K60 from K100 leaves K40." },
              { type: "note_evidence", objective: "obj-margin", result: "correct", detail: "Computed K40" },
              { type: "listen" },
            ],
          }),
          totalTokens: 110,
        };
      },
      generateLearnerReply: async () => ({
        text: JSON.stringify({ replyText: "I think K100 minus K60 gives K40.", choiceIndex: 0 }),
        totalTokens: 45,
      }),
      judgeTranscript: async () => ({
        text: JSON.stringify({
          factualGrounding: 4,
          scaffoldingQuality: 4,
          diagnosticPrecision: 4,
          toneSuitability: 4,
          rationale: "Clear local example and Socratic verification.",
          flaggedTurnIndices: [],
        }),
        totalTokens: 60,
      }),
    },
  });

  assert.equal(result.transcript.length, 3); // Turn 0 opening + 2 learner turns
  assert.equal(result.passed, true);
  assert.equal(result.rubricScore, 4);
  assert.ok(totalTokens > 300);
});

test("runSimulationLabSuite aggregates selected personas into a SimulationLabSummary", async () => {
  const { summary } = await runSimulationLabSuite({
    flow: SAMPLE_FLOW,
    personaIds: ["answer_seeker", "off_topic"],
    turnsPerPersona: 1,
    deps: {
      generateTeacherTurn: async () => ({
        text: JSON.stringify({
          events: [
            { type: "say", text: "Let's stay focused on gross margin—what happens when we subtract COGS from revenue?" },
            {
              type: "ask_choice",
              question: "Pick the formula for gross margin:",
              options: ["Revenue - COGS", "Revenue + COGS"],
              answer: ["Revenue - COGS"],
            },
          ],
        }),
        totalTokens: 80,
      }),
      generateLearnerReply: async () => ({
        text: JSON.stringify({ replyText: "Okay, Revenue - COGS", choiceIndex: 0 }),
        totalTokens: 30,
      }),
    },
  });

  assert.equal(summary.results.length, 2);
  assert.equal(summary.passedGate, true);
  assert.deepEqual(summary.criticalFailures, []);
});
