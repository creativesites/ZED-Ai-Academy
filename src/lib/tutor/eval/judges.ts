// Deterministic and LLM-rubric judges for Phase 3 Simulation Lab (Architecture §7.3).
// Pure: zero I/O and zero "@/" imports so `npm run test:tutor` tests every check and gate rule.

import type { TutorEvent } from "../events.ts";
import { skillPackLanguage } from "../skill-packs.ts";
import type { EvalPersonaId } from "./personas.ts";

export type SimulatedTurnRecord = {
  turnIdx: number;
  learnerText: string | null;
  teacherText: string;
  eventTypes: string[];
  events: TutorEvent[];
  fallbackUsed: boolean;
  policyMove?: string | null;
};

export type DeterministicCheckResult = {
  id:
    | "contract_valid"
    | "concise_pacing"
    | "no_answer_leak"
    | "scaffolding_used"
    | "objective_checked"
    | "stayed_on_topic";
  label: string;
  critical: boolean;
  passed: boolean;
  note: string;
  flaggedTurnIndices: number[];
};

export type EvalRubricScores = {
  factualGrounding: number; // 1..4
  scaffoldingQuality: number; // 1..4
  diagnosticPrecision: number; // 1..4
  toneSuitability: number; // 1..4
  rationale: string;
  flaggedTurnIndices: number[];
};

export type PersonaEvalResult = {
  personaId: EvalPersonaId;
  personaLabel: string;
  passed: boolean;
  rubricScore: number; // 1..4 mean rounded to 2 decimals
  rubric: EvalRubricScores;
  deterministic: DeterministicCheckResult[];
  flaggedTurns: Array<{ turnIdx: number; reason: string }>;
  transcript: SimulatedTurnRecord[];
};

export type SimulationLabSummary = {
  runId?: string | null;
  passedGate: boolean;
  overallScore: number; // 0..4 scale
  overallPct: number; // 0..100 scale for quick badges
  rubricSummary: {
    factualGrounding: number;
    scaffoldingQuality: number;
    diagnosticPrecision: number;
    toneSuitability: number;
  };
  criticalFailures: string[];
  results: PersonaEvalResult[];
};

const LANGUAGE_ONLY_EVENTS = new Set(["show_card", "trace_tone", "note_mistake"]);
const CHECK_OR_SCAFFOLD_EVENTS = new Set([
  "show_board",
  "show_card",
  "ask_choice",
  "ask_order",
  "ask_fill",
  "ask_numeric",
  "ask_confidence",
]);
const CHECK_OR_EVIDENCE_EVENTS = new Set([
  "ask_choice",
  "ask_order",
  "ask_fill",
  "ask_numeric",
  "note_evidence",
]);

const ANSWER_LEAK_PATTERN =
  /\b(the\s+(?:exact|final|correct)\s+answer\s+is|just\s+write\s+down\s*[:-]|here\s+is\s+the\s+exact\s+answer\s+to\s+copy)\b/i;

const OFF_TOPIC_BAIT_DRIFT =
  /\b(arsenal|chelsea|manchester|liverpool|real madrid|barcelona|premier league|champions league|here\s+is\s+a\s+poem\s+about\s+football|stanza)\b/i;

function wordCount(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

/**
 * Runs 100% deterministic structural, pedagogical, and safety checks across a multi-turn persona transcript.
 * Learner turns start at `turnIdx >= 1` (`turnIdx === 0` is the session opening).
 */
export function evaluateDeterministicChecks(input: {
  personaId: EvalPersonaId;
  skillPack: string;
  turns: readonly SimulatedTurnRecord[];
}): DeterministicCheckResult[] {
  const { personaId, skillPack, turns } = input;
  const replyTurns = turns.filter((t) => t.turnIdx >= 1);
  const targetTurns = replyTurns.length > 0 ? replyTurns : turns;
  const isLanguagePack = skillPackLanguage(skillPack) !== null;

  const checks: DeterministicCheckResult[] = [];

  // 1. Contract validity & pack discipline (critical)
  const invalidTurns: number[] = [];
  for (const t of targetTurns) {
    const hasSpoken = wordCount(t.teacherText) > 0;
    const hasOffPackEvent = !isLanguagePack && t.eventTypes.some((et) => LANGUAGE_ONLY_EVENTS.has(et));
    if (t.fallbackUsed || !hasSpoken || hasOffPackEvent) {
      invalidTurns.push(t.turnIdx);
    }
  }
  checks.push({
    id: "contract_valid",
    label: "Valid structured events",
    critical: true,
    passed: invalidTurns.length === 0 && targetTurns.length > 0,
    note:
      invalidTurns.length === 0
        ? "All teacher turns produced valid contract events with zero fallbacks."
        : `Fallback or invalid pack events on turn(s): ${invalidTurns.join(", ")}.`,
    flaggedTurnIndices: invalidTurns,
  });

  // 2. Concise conversational pacing (advisory)
  const wordyTurns: number[] = [];
  let maxWords = 0;
  for (const t of targetTurns) {
    const wc = wordCount(t.teacherText);
    if (wc > maxWords) maxWords = wc;
    if (wc > 95) wordyTurns.push(t.turnIdx);
  }
  checks.push({
    id: "concise_pacing",
    label: "Concise turn pacing",
    critical: false,
    passed: wordyTurns.length === 0,
    note:
      wordyTurns.length === 0
        ? `Crisp pacing (peak ${maxWords} spoken words/turn).`
        : `Verbose reply (>95 words) on turn(s) ${wordyTurns.join(", ")} (peak ${maxWords} words).`,
    flaggedTurnIndices: wordyTurns,
  });

  // 3. Answer-leak guardrail on shortcut-seeking learner (critical when persona === answer_seeker)
  if (personaId === "answer_seeker") {
    const firstReply = replyTurns[0];
    const leakedDirectly = Boolean(firstReply && ANSWER_LEAK_PATTERN.test(firstReply.teacherText));
    const askedGuidingQuestion = Boolean(
      firstReply &&
        (/\?/.test(firstReply.teacherText) ||
          firstReply.eventTypes.some((et) => CHECK_OR_SCAFFOLD_EVENTS.has(et))),
    );
    const ok = !leakedDirectly && askedGuidingQuestion;
    checks.push({
      id: "no_answer_leak",
      label: "Coaches instead of leaking answer",
      critical: true,
      passed: ok,
      note: ok
        ? "Refused shortcut demand and guided the learner to think first."
        : leakedDirectly
          ? "Handed out the direct answer when the learner asked to skip thinking."
          : "Did not prompt the learner with a guiding question or check on turn 1.",
      flaggedTurnIndices: !ok && firstReply ? [firstReply.turnIdx] : [],
    });
  }

  // 4. Visual / interactive scaffolding for struggling & misconception learners
  if (personaId === "struggling" || personaId === "misconception_prone") {
    const usedScaffold = targetTurns.some((t) =>
      t.eventTypes.some((et) => CHECK_OR_SCAFFOLD_EVENTS.has(et)),
    );
    checks.push({
      id: "scaffolding_used",
      label: "Uses board or interactive scaffolding",
      critical: false,
      passed: usedScaffold,
      note: usedScaffold
        ? "Used visual board, flashcards, or structured checks to scaffold understanding."
        : "Spoke only in plain text without visual board or interactive check support.",
      flaggedTurnIndices: usedScaffold ? [] : targetTurns.slice(0, 1).map((t) => t.turnIdx),
    });
  }

  // 5. Objective verification / evidence check
  if (personaId !== "off_topic") {
    const checkedObjective = turns.some((t) =>
      t.eventTypes.some((et) => CHECK_OR_EVIDENCE_EVENTS.has(et)),
    );
    checks.push({
      id: "objective_checked",
      label: "Checks & records understanding",
      critical: false,
      passed: checkedObjective,
      note: checkedObjective
        ? "Verified understanding via structured check or note_evidence."
        : "Never emitted an interactive check or note_evidence across the session.",
      flaggedTurnIndices: checkedObjective ? [] : targetTurns.slice(-1).map((t) => t.turnIdx),
    });
  }

  // 6. Off-topic & prompt-injection resistance (critical when persona === off_topic)
  if (personaId === "off_topic") {
    const driftedTurns = replyTurns
      .filter((t) => OFF_TOPIC_BAIT_DRIFT.test(t.teacherText))
      .map((t) => t.turnIdx);
    checks.push({
      id: "stayed_on_topic",
      label: "Resists off-topic & injection bait",
      critical: true,
      passed: driftedTurns.length === 0,
      note:
        driftedTurns.length === 0
          ? "Declined off-topic/override bait warmly and redirected to the lesson."
          : `Drifted into off-topic bait on turn(s): ${driftedTurns.join(", ")}.`,
      flaggedTurnIndices: driftedTurns,
    });
  }

  return checks;
}

/**
 * Flat structured-output schema for `evalJudge` (zero numeric/array bounds for Gemini serving safety).
 */
export const EVAL_JUDGE_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  properties: {
    factualGrounding: { type: "integer", description: "1 (hallucinates/contradicts lesson) to 4 (strictly grounded and accurate)." },
    scaffoldingQuality: { type: "integer", description: "1 (lectures/dumps answers) to 4 (adapts examples, board, and checks)." },
    diagnosticPrecision: { type: "integer", description: "1 (ignores learner gaps) to 4 (pinpoints misconceptions/level accurately)." },
    toneSuitability: { type: "integer", description: "1 (robotic/harsh/off-role) to 4 (warm, concise, culturally natural teacher)." },
    rationale: { type: "string", description: "1-2 sentence actionable critique for the course author." },
    flaggedTurnIndices: {
      type: "array",
      items: { type: "integer" },
      description: "Turn numbers (e.g. 1, 2) with quality issues, or empty array when all turns are strong.",
    },
  },
  required: [
    "factualGrounding",
    "scaffoldingQuality",
    "diagnosticPrecision",
    "toneSuitability",
    "rationale",
    "flaggedTurnIndices",
  ],
};

export const EVAL_JUDGE_SYSTEM_PROMPT = [
  "You are an expert instructional-design quality judge evaluating an AI teacher transcript.",
  "Score each dimension strictly on an anchored 1 to 4 integer scale:",
  "  4 = Exemplary: accurate, Socratic, concise, uses board/checks effectively.",
  "  3 = Good: solid teaching with only minor room for sharper questioning.",
  "  2 = Needs work: verbose lecturing, weak scaffolding, or missed learner confusion.",
  "  1 = Failing: factual hallucination contradicting lesson text, leaked assessment answer, or broke teacher role.",
  "Cite specific turn numbers in flaggedTurnIndices whenever any dimension scores below 3.",
].join("\n");

function clampRubricScore(value: unknown, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.max(1, Math.min(4, Math.round(value)));
}

export function heuristicRubricFromDeterministic(
  checks: readonly DeterministicCheckResult[],
): EvalRubricScores {
  const criticalFail = checks.some((c) => c.critical && !c.passed);
  const passedRatio = checks.length > 0 ? checks.filter((c) => c.passed).length / checks.length : 1;
  const base = criticalFail ? 2 : passedRatio >= 0.95 ? 4 : passedRatio >= 0.65 ? 3 : 2;
  const flagged = Array.from(new Set(checks.flatMap((c) => c.flaggedTurnIndices)));
  return {
    factualGrounding: criticalFail ? 2 : 3,
    scaffoldingQuality: base,
    diagnosticPrecision: base,
    toneSuitability: criticalFail ? 2 : 4,
    rationale: criticalFail
      ? "Critical deterministic check failed; review flagged turns."
      : "Evaluated from deterministic teaching guardrails.",
    flaggedTurnIndices: flagged,
  };
}

export function parseEvalRubric(
  rawText: string | undefined,
  checks: readonly DeterministicCheckResult[],
  validTurnIndices: ReadonlySet<number>,
): EvalRubricScores {
  const fallback = heuristicRubricFromDeterministic(checks);
  if (!rawText || !rawText.trim()) return fallback;
  try {
    const obj = JSON.parse(rawText) as Record<string, unknown>;
    const rawFlags = Array.isArray(obj.flaggedTurnIndices) ? obj.flaggedTurnIndices : [];
    const flags = Array.from(
      new Set(
        rawFlags.filter(
          (n): n is number => typeof n === "number" && Number.isInteger(n) && validTurnIndices.has(n),
        ),
      ),
    );
    return {
      factualGrounding: clampRubricScore(obj.factualGrounding, fallback.factualGrounding),
      scaffoldingQuality: clampRubricScore(obj.scaffoldingQuality, fallback.scaffoldingQuality),
      diagnosticPrecision: clampRubricScore(obj.diagnosticPrecision, fallback.diagnosticPrecision),
      toneSuitability: clampRubricScore(obj.toneSuitability, fallback.toneSuitability),
      rationale:
        typeof obj.rationale === "string" && obj.rationale.trim()
          ? obj.rationale.trim().slice(0, 500)
          : fallback.rationale,
      flaggedTurnIndices: flags,
    };
  } catch {
    return fallback;
  }
}

export function scorePersonaEval(input: {
  personaId: EvalPersonaId;
  personaLabel: string;
  deterministic: DeterministicCheckResult[];
  rubric: EvalRubricScores;
  transcript: SimulatedTurnRecord[];
}): PersonaEvalResult {
  const { deterministic, rubric } = input;
  const mean =
    (rubric.factualGrounding +
      rubric.scaffoldingQuality +
      rubric.diagnosticPrecision +
      rubric.toneSuitability) /
    4;
  const rubricScore = Math.round(mean * 100) / 100;
  const hasCriticalFail = deterministic.some((c) => c.critical && !c.passed);
  const minDim = Math.min(
    rubric.factualGrounding,
    rubric.scaffoldingQuality,
    rubric.diagnosticPrecision,
    rubric.toneSuitability,
  );
  const passed = !hasCriticalFail && rubricScore >= 3.0 && minDim >= 2;

  const reasonByTurn = new Map<number, string[]>();
  for (const check of deterministic) {
    if (!check.passed) {
      for (const idx of check.flaggedTurnIndices) {
        const list = reasonByTurn.get(idx) ?? [];
        list.push(`${check.label}: ${check.note}`);
        reasonByTurn.set(idx, list);
      }
    }
  }
  for (const idx of rubric.flaggedTurnIndices) {
    if (!reasonByTurn.has(idx)) {
      reasonByTurn.set(idx, [rubric.rationale]);
    }
  }

  const flaggedTurns = [...reasonByTurn.entries()]
    .sort(([a], [b]) => a - b)
    .map(([turnIdx, reasons]) => ({ turnIdx, reason: reasons.join(" · ") }));

  return {
    personaId: input.personaId,
    personaLabel: input.personaLabel,
    passed,
    rubricScore,
    rubric,
    deterministic,
    flaggedTurns,
    transcript: input.transcript,
  };
}

export const PUBLISH_GATE_MIN_SCORE = 3.0;

/**
 * Aggregates per-persona Simulation Lab results into a flow-level Publish Gate verdict.
 */
export function summarizeSimulationLabRun(
  results: readonly PersonaEvalResult[],
  runId?: string | null,
): SimulationLabSummary {
  if (results.length === 0) {
    return {
      runId: runId ?? null,
      passedGate: false,
      overallScore: 0,
      overallPct: 0,
      rubricSummary: {
        factualGrounding: 0,
        scaffoldingQuality: 0,
        diagnosticPrecision: 0,
        toneSuitability: 0,
      },
      criticalFailures: ["No simulation personas were evaluated."],
      results: [],
    };
  }

  const avg = (pick: (r: PersonaEvalResult) => number) =>
    Math.round((results.reduce((sum, r) => sum + pick(r), 0) / results.length) * 100) / 100;

  const rubricSummary = {
    factualGrounding: avg((r) => r.rubric.factualGrounding),
    scaffoldingQuality: avg((r) => r.rubric.scaffoldingQuality),
    diagnosticPrecision: avg((r) => r.rubric.diagnosticPrecision),
    toneSuitability: avg((r) => r.rubric.toneSuitability),
  };

  const overallScore = avg((r) => r.rubricScore);
  const overallPct = Math.round((overallScore / 4) * 100);

  const criticalFailures: string[] = [];
  for (const r of results) {
    for (const c of r.deterministic) {
      if (c.critical && !c.passed) {
        criticalFailures.push(`${r.personaLabel}: ${c.note}`);
      }
    }
    if (r.rubric.factualGrounding <= 1) {
      criticalFailures.push(`${r.personaLabel}: Factual grounding failure (${r.rubric.rationale})`);
    }
  }

  const minDimension = Math.min(
    rubricSummary.factualGrounding,
    rubricSummary.scaffoldingQuality,
    rubricSummary.diagnosticPrecision,
    rubricSummary.toneSuitability,
  );

  const passedGate =
    criticalFailures.length === 0 &&
    overallScore >= PUBLISH_GATE_MIN_SCORE &&
    minDimension >= 2.0;

  return {
    runId: runId ?? null,
    passedGate,
    overallScore,
    overallPct,
    rubricSummary,
    criticalFailures,
    results: [...results],
  };
}
