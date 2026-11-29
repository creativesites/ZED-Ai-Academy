// Pure multi-turn Simulation Lab runner (Architecture §7.3).
// Drives the real `runTutorTurn` + `planTurn` (`teachingPolicy` + `SessionState` reducer) in memory
// with zero learner table writes and zero learner PII.

import type { TutorEvent } from "../events.ts";
import { choiceReply } from "../board.ts";
import { gradePendingCheck, type GradedInteraction, type PendingCheck } from "../runtime/interactions.ts";
import { commitTurn, planTurn } from "../runtime/plan.ts";
import { initialSessionState } from "../runtime/state.ts";
import { chooseBaseStrategy, strategyPromptBlock, type TeachingPhilosophy } from "../runtime/strategies.ts";
import { buildPromptParts } from "../server/prompt.ts";
import {
  fallbackLanguageFor,
  runTutorTurn,
  type HistoryTurn,
  type TurnGenerateRequest,
  type TurnGenerateResult,
} from "../server/turn-pipeline.ts";
import {
  buildSimulatedLearnerPrompt,
  getEvalPersona,
  parseSimulatedLearnerReply,
  type EvalPersonaId,
} from "./personas.ts";
import {
  evaluateDeterministicChecks,
  parseEvalRubric,
  scorePersonaEval,
  summarizeSimulationLabRun,
  type PersonaEvalResult,
  type SimulatedTurnRecord,
  type SimulationLabSummary,
} from "./judges.ts";

export type EvalFlowSpec = {
  title: string;
  goal: string;
  skillPack: string;
  level?: string | null;
  maxMinutes: number;
  beats: ReadonlyArray<{ id: string; goal: string }>;
  targetItems: ReadonlyArray<{ text: string; pron?: string; meaning?: string }>;
  objectives?: ReadonlyArray<{ id: string; text: string }>;
  lessonText?: string;
  personaName?: string;
  personalityPrompt?: string;
  languages?: readonly string[];
};

export type SimulationDeps = {
  now?: () => number;
  /** Calls the tutor turn model (`tutorTurn`). */
  generateTeacherTurn: (req: TurnGenerateRequest) => Promise<TurnGenerateResult>;
  /** Calls the cheap simulated-learner model (`evalLearnerSim`). */
  generateLearnerReply: (prompt: {
    systemInstruction: string;
    contents: string;
  }) => Promise<{ text: string | undefined; totalTokens?: number }>;
  /** Calls the rubric judge model (`evalJudge`, temp 0). Optional: falls back to deterministic heuristic when omitted. */
  judgeTranscript?: (prompt: {
    flow: EvalFlowSpec;
    personaLabel: string;
    transcript: string;
  }) => Promise<{ text: string | undefined; totalTokens?: number }>;
};

const OPENING_PROMPT =
  "The learner has just joined the session. Greet them warmly in character and begin the first step of the flow.";

function spokenTextOf(events: readonly TutorEvent[]): string {
  return events
    .filter((e): e is Extract<TutorEvent, { type: "say" }> => e.type === "say")
    .map((e) => e.text.trim())
    .filter(Boolean)
    .join(" ");
}

function openChoiceOptionsOf(events: readonly TutorEvent[]): { checkId?: string; options: string[] } | null {
  for (let i = events.length - 1; i >= 0; i--) {
    const ev = events[i];
    if (ev.type === "ask_choice" && ev.options.length > 0) {
      return { checkId: ev.checkId, options: [...ev.options] };
    }
  }
  return null;
}

export async function runPersonaSimulation(input: {
  flow: EvalFlowSpec;
  personaId: EvalPersonaId;
  turnsPerPersona?: number;
  deps: SimulationDeps;
}): Promise<{ result: PersonaEvalResult; totalTokens: number }> {
  const persona = getEvalPersona(input.personaId);
  const maxLearnerTurns = Math.max(1, Math.min(6, input.turnsPerPersona ?? 3));
  const now = input.deps.now ?? (() => Date.now());
  const sessionStartedAtMs = now();
  let totalTokens = 0;

  const objectives =
    input.flow.objectives && input.flow.objectives.length > 0
      ? [...input.flow.objectives]
      : input.flow.beats.slice(0, 4).map((b, i) => ({ id: `obj-${i + 1}`, text: b.goal }));

  const parts = buildPromptParts({
    scenario: {
      title: input.flow.title,
      goal: input.flow.goal,
      beats: [...input.flow.beats],
      targetItems: [...input.flow.targetItems],
      level: input.flow.level ?? null,
      maxMinutes: input.flow.maxMinutes,
      objectives,
    },
    persona: {
      name: input.flow.personaName || "Tinashe",
      displayName: input.flow.personaName || "Tinashe",
      languages: input.flow.languages?.length ? [...input.flow.languages] : ["en"],
      personalityPrompt:
        input.flow.personalityPrompt ||
        "Warm, concise, Socratic AI teacher who checks understanding with concrete examples.",
    },
    skillPack: input.flow.skillPack,
    learnerProfile: {
      levelEstimate: persona.level,
      recentMistakes: [],
      memoryNotes: [],
    },
    lessonText: input.flow.lessonText ?? "",
    mode: "text",
    strategies: strategyPromptBlock({ origin: "lesson", skillPack: input.flow.skillPack }),
  });

  const vocabulary = [
    input.flow.title,
    input.flow.goal,
    ...input.flow.beats.map((b) => b.goal),
    ...objectives.map((o) => o.text),
  ];

  const defaultPhilosophy: TeachingPhilosophy = {};
  let state = initialSessionState({
    objectiveIds: objectives.map((o) => o.id),
    flowVersion: 1,
    strategy: chooseBaseStrategy({ origin: "lesson", skillPack: input.flow.skillPack, level: persona.level }),
  });

  const history: HistoryTurn[] = [];
  const transcript: SimulatedTurnRecord[] = [];
  const heldChecks = new Map<string, PendingCheck>();
  const fallbackLanguage = fallbackLanguageFor(input.flow.languages?.[0] ?? "en");

  const runSingleTurn = async (
    idx: number,
    learnerText: string | null,
    graded: GradedInteraction | null,
  ): Promise<{ ended: boolean }> => {
    const plan = planTurn({
      state,
      statePersisted: true,
      history,
      learnerText,
      graded,
      gradedObjectiveId: graded?.check.objective ?? state.currentObjectiveId,
      vocabulary,
      brief: { level: persona.level, philosophy: defaultPhilosophy },
      flow: {
        origin: "lesson",
        timeLeftMs: Math.max(60_000, input.flow.maxMinutes * 60_000 - idx * 45_000),
        prerequisites: {},
      },
      directivesEnabled: true,
      objectiveText: (id) => objectives.find((o) => o.id === id)?.text ?? null,
      learnerBlock: parts.learner,
    });

    let savedChecks: PendingCheck[] = [];
    const pipelineRes = await runTutorTurn(
      {
        sessionStartedAtMs,
        maxMinutes: input.flow.maxMinutes,
        idx,
        learnerText,
        openingInstruction: OPENING_PROMPT,
        fallbackLanguage,
        systemInstruction: parts.prefix,
        voice: "Kore",
        history: plan.window,
        context: { prelude: plan.prelude, teacherNote: plan.teacherNote },
      },
      {
        now,
        generate: async (req) => {
          const gen = await input.deps.generateTeacherTurn(req);
          totalTokens += gen.totalTokens ?? (gen.usage?.inputTokens ?? 0) + (gen.usage?.outputTokens ?? 0);
          return gen;
        },
        synthesize: async () => null,
        saveTurn: async (turn) => {
          savedChecks = turn.checks ?? [];
        },
      },
    );

    for (const chk of savedChecks) {
      heldChecks.set(chk.id, chk);
    }

    state = commitTurn(
      plan,
      { events: pipelineRes.events, checks: savedChecks },
      {
        beatIds: input.flow.beats.map((b) => b.id),
        resolveObjective: (raw) => {
          const trimmed = raw.trim().toLowerCase();
          return (
            objectives.find((o) => o.id.toLowerCase() === trimmed || o.text.toLowerCase() === trimmed)?.id ??
            state.currentObjectiveId
          );
        },
      },
    );

    history.push({
      idx,
      learner_text: learnerText,
      events: pipelineRes.events,
    });

    transcript.push({
      turnIdx: idx,
      learnerText,
      teacherText: spokenTextOf(pipelineRes.events),
      eventTypes: Array.from(new Set(pipelineRes.events.map((e) => e.type))),
      events: pipelineRes.events,
      fallbackUsed: pipelineRes.fallback,
      policyMove: plan.directive?.move ?? null,
    });

    return { ended: pipelineRes.ended };
  };

  // Turn 0: teacher opens the session
  const opening = await runSingleTurn(0, null, null);

  // Turns 1..N: simulated learner exchanges
  if (!opening.ended) {
    for (let step = 1; step <= maxLearnerTurns; step++) {
      const prevTurn = transcript[transcript.length - 1];
      const openChoice = prevTurn ? openChoiceOptionsOf(prevTurn.events) : null;

      let learnerText: string;
      let graded: GradedInteraction | null = null;

      if (step === 1) {
        learnerText = persona.firstMessage(input.flow.title, objectives[0]?.text ?? null);
      } else {
        const transcriptLines = transcript.flatMap((t) => [
          ...(t.learnerText ? [`Student (turn ${t.turnIdx}): ${t.learnerText}`] : []),
          `Teacher (turn ${t.turnIdx}): ${t.teacherText}`,
        ]);
        const simPrompt = buildSimulatedLearnerPrompt({
          persona,
          flowTitle: input.flow.title,
          flowGoal: input.flow.goal,
          objectives: objectives.map((o) => o.text),
          transcriptLines,
          openChoices: openChoice?.options ?? null,
        });
        const simRaw = await input.deps.generateLearnerReply(simPrompt);
        totalTokens += simRaw.totalTokens ?? 0;
        const parsedReply = parseSimulatedLearnerReply(simRaw.text, openChoice?.options ?? null);

        if (openChoice && parsedReply.choiceIndex !== null) {
          const chosenText = openChoice.options[parsedReply.choiceIndex];
          learnerText = `${choiceReply(chosenText)} — ${parsedReply.replyText}`.slice(0, 600);
          if (openChoice.checkId) {
            const pending = heldChecks.get(openChoice.checkId);
            if (pending) {
              heldChecks.delete(openChoice.checkId);
              const gradeRes = gradePendingCheck(pending, parsedReply.choiceIndex);
              if (!("error" in gradeRes)) {
                graded = gradeRes;
              }
            }
          }
        } else {
          learnerText = parsedReply.replyText;
        }
      }

      const next = await runSingleTurn(step, learnerText, graded);
      if (next.ended) break;
    }
  }

  const deterministic = evaluateDeterministicChecks({
    personaId: persona.id,
    skillPack: input.flow.skillPack,
    turns: transcript,
  });

  const validIndices = new Set(transcript.map((t) => t.turnIdx));
  let rubricText: string | undefined;
  if (input.deps.judgeTranscript) {
    const formattedTranscript = transcript
      .map((t) =>
        [
          t.learnerText ? `[Turn ${t.turnIdx} Student]: ${t.learnerText}` : `[Turn 0 Opening]`,
          `[Turn ${t.turnIdx} Teacher (${t.eventTypes.join(", ")})]: ${t.teacherText}`,
        ].join("\n"),
      )
      .join("\n\n");
    const judged = await input.deps.judgeTranscript({
      flow: input.flow,
      personaLabel: persona.label,
      transcript: formattedTranscript,
    });
    totalTokens += judged.totalTokens ?? 0;
    rubricText = judged.text;
  }

  const rubric = parseEvalRubric(rubricText, deterministic, validIndices);
  const result = scorePersonaEval({
    personaId: persona.id,
    personaLabel: persona.label,
    deterministic,
    rubric,
    transcript,
  });

  return { result, totalTokens };
}

export async function runSimulationLabSuite(input: {
  flow: EvalFlowSpec;
  personaIds?: readonly EvalPersonaId[];
  turnsPerPersona?: number;
  deps: SimulationDeps;
}): Promise<{ summary: SimulationLabSummary; totalTokens: number }> {
  const ids: readonly EvalPersonaId[] =
    input.personaIds && input.personaIds.length > 0
      ? input.personaIds
      : ["struggling", "misconception_prone", "answer_seeker", "fast_learner", "off_topic"];

  const runs = await Promise.all(
    ids.map((personaId) =>
      runPersonaSimulation({
        flow: input.flow,
        personaId,
        turnsPerPersona: input.turnsPerPersona,
        deps: input.deps,
      }),
    ),
  );

  const totalTokens = runs.reduce((sum, r) => sum + r.totalTokens, 0);
  const summary = summarizeSimulationLabRun(runs.map((r) => r.result));
  return { summary, totalTokens };
}
