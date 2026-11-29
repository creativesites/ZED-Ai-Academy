import "server-only";
import { aiCall } from "@/lib/ai/call";
import type { AiMeter } from "@/lib/ai/call";
import { modelFor } from "@/lib/ai/models";
import { blocksToText } from "@/lib/course-blocks/block-to-text";
import { createServiceClient } from "@/lib/supabase/server";
import { isSchemaUnavailableError } from "../mastery/server.ts";
import { generateTurnJson } from "../server/gemini-models.ts";
import { LESSON_CONTEXT_MAX_CHARS } from "../server/session-context.ts";
import {
  EVAL_JUDGE_JSON_SCHEMA,
  EVAL_JUDGE_SYSTEM_PROMPT,
  type PersonaEvalResult,
  type SimulationLabSummary,
} from "./judges.ts";
import { SIMULATED_LEARNER_JSON_SCHEMA, type EvalPersonaId } from "./personas.ts";
import { runSimulationLabSuite, type EvalFlowSpec } from "./simulator.ts";

export type RunServerSimulationLabInput = {
  companyId: string;
  userId: string;
  courseId?: string | null;
  lessonId?: string | null;
  scenarioId?: string | null;
  scenarioVersion?: number | null;
  turnsPerPersona?: number;
  personaIds?: readonly EvalPersonaId[];
  flow: EvalFlowSpec;
  meter: AiMeter;
};

export type StoredEvalRunOverview = {
  id: string;
  scenarioId: string | null;
  scenarioVersion: number | null;
  flowTitle: string;
  model: string;
  judgeModel: string;
  turnsPerPersona: number;
  passedGate: boolean;
  overallScore: number;
  overallPct: number;
  rubricSummary: {
    factualGrounding: number;
    scaffoldingQuality: number;
    diagnosticPrecision: number;
    toneSuitability: number;
  };
  criticalFailures: string[];
  createdAt: string;
  results?: PersonaEvalResult[];
};

type LooseDbResult<T = unknown> = {
  data: T | null;
  error: { code?: string; message?: string } | null;
};

export async function executeAndPersistSimulationLab(
  input: RunServerSimulationLabInput,
): Promise<SimulationLabSummary> {
  const db = createServiceClient();

  // Enrich lessonText from DB when lessonId is provided and flow.lessonText is empty.
  let lessonText = input.flow.lessonText ?? "";
  if (!lessonText && input.lessonId) {
    const { data: blocks } = await db
      .from("content_blocks")
      .select("type, content")
      .eq("lesson_id", input.lessonId)
      .order("position", { ascending: true });
    lessonText = blocksToText(blocks ?? [], { maxChars: LESSON_CONTEXT_MAX_CHARS });
  }

  const enrichedFlow: EvalFlowSpec = {
    ...input.flow,
    lessonText,
  };

  const { summary, totalTokens } = await runSimulationLabSuite({
    flow: enrichedFlow,
    personaIds: input.personaIds,
    turnsPerPersona: input.turnsPerPersona ?? 3,
    deps: {
      generateTeacherTurn: async (req) =>
        generateTurnJson({
          ...req,
          meter: input.meter,
        }),
      generateLearnerReply: async (prompt) => {
        const res = await aiCall(
          "evalLearnerSim",
          {
            systemInstruction: prompt.systemInstruction,
            contents: prompt.contents,
            responseJsonSchema: SIMULATED_LEARNER_JSON_SCHEMA,
            temperature: 0.4,
            maxOutputTokens: 256,
          },
          { meter: input.meter },
        );
        return { text: res.text, totalTokens: res.usage.totalTokens };
      },
      judgeTranscript: async ({ flow, personaLabel, transcript }) => {
        const judgePrompt = [
          `Flow Title: ${flow.title}`,
          `Flow Goal: ${flow.goal}`,
          flow.objectives?.length
            ? `Objectives:\n${flow.objectives.map((o) => `- ${o.text}`).join("\n")}`
            : "",
          flow.lessonText
            ? `Grounding Lesson Content (excerpt):\n${flow.lessonText.slice(0, 6000)}`
            : "Grounding Lesson Content: (standalone flow — judge general accuracy & role consistency)",
          `Simulated Student Persona: ${personaLabel}`,
          `Transcript:\n${transcript}`,
        ]
          .filter(Boolean)
          .join("\n\n");

        const res = await aiCall(
          "evalJudge",
          {
            systemInstruction: EVAL_JUDGE_SYSTEM_PROMPT,
            contents: judgePrompt,
            responseJsonSchema: EVAL_JUDGE_JSON_SCHEMA,
            temperature: 0,
            maxOutputTokens: 512,
          },
          { meter: input.meter },
        );
        return { text: res.text, totalTokens: res.usage.totalTokens };
      },
    },
  });

  // Persist to ai_eval_runs + ai_eval_results when migrated; degrade cleanly if not yet applied.
  const runId = await persistEvalRun(db, {
    companyId: input.companyId,
    courseId: input.courseId ?? null,
    scenarioId: input.scenarioId ?? null,
    scenarioVersion: input.scenarioVersion ?? null,
    flowTitle: enrichedFlow.title,
    turnsPerPersona: input.turnsPerPersona ?? 3,
    estTokens: totalTokens,
    createdBy: input.userId,
    summary,
  });

  return {
    ...summary,
    runId,
  };
}

async function persistEvalRun(
  db: ReturnType<typeof createServiceClient>,
  input: {
    companyId: string;
    courseId: string | null;
    scenarioId: string | null;
    scenarioVersion: number | null;
    flowTitle: string;
    turnsPerPersona: number;
    estTokens: number;
    createdBy: string;
    summary: SimulationLabSummary;
  },
): Promise<string | null> {
  try {
    const loose = db as unknown as {
      from: (table: string) => {
        insert: (vals: unknown) => {
          select: (cols: string) => {
            single: () => Promise<LooseDbResult<{ id: string }>>;
          };
        } & PromiseLike<{ error: { code?: string; message?: string } | null }>;
      };
    };

    const runRes = await loose
      .from("ai_eval_runs")
      .insert({
        company_id: input.companyId,
        course_id: input.courseId,
        scenario_id: input.scenarioId,
        scenario_version: input.scenarioVersion,
        flow_title: input.flowTitle.slice(0, 160),
        model: modelFor("tutorTurn"),
        judge_model: modelFor("evalJudge"),
        turns_per_persona: input.turnsPerPersona,
        passed_gate: input.summary.passedGate,
        overall_score: input.summary.overallScore,
        rubric_summary: input.summary.rubricSummary,
        critical_failures: input.summary.criticalFailures,
        est_tokens: input.estTokens,
        created_by: input.createdBy,
      })
      .select("id")
      .single();

    if (runRes.error || !runRes.data) {
      if (!isSchemaUnavailableError(runRes.error)) {
        console.warn("[tutor/eval] could not save ai_eval_runs:", runRes.error?.message);
      }
      return null;
    }

    const runId = runRes.data.id;
    if (input.summary.results.length > 0) {
      const rows = input.summary.results.map((r) => ({
        run_id: runId,
        persona_id: r.personaId,
        persona_label: r.personaLabel,
        passed: r.passed,
        rubric_score: r.rubricScore,
        rubric: r.rubric,
        deterministic: r.deterministic,
        flagged_turns: r.flaggedTurns,
        transcript: r.transcript,
      }));
      const resInsert = await loose.from("ai_eval_results").insert(rows);
      if (resInsert.error && !isSchemaUnavailableError(resInsert.error)) {
        console.warn("[tutor/eval] could not save ai_eval_results:", resInsert.error.message);
      }
    }

    return runId;
  } catch (err) {
    console.warn("[tutor/eval] persist failed:", err);
    return null;
  }
}

export async function loadScenarioEvalHistory(input: {
  companyId: string;
  scenarioId: string;
  includeLatestTranscripts?: boolean;
}): Promise<{ available: boolean; runs: StoredEvalRunOverview[] }> {
  const db = createServiceClient();
  const loose = db as unknown as {
    from: (table: string) => {
      select: (cols: string) => {
        eq: (k: string, v: unknown) => {
          eq: (k2: string, v2: unknown) => {
            order: (col: string, opts: { ascending: boolean }) => {
              limit: (n: number) => Promise<LooseDbResult<Array<Record<string, unknown>>>>;
            };
          };
          order: (col: string, opts: { ascending: boolean }) => Promise<LooseDbResult<Array<Record<string, unknown>>>>;
        };
      };
    };
  };

  const res = await loose
    .from("ai_eval_runs")
    .select(
      "id, scenario_id, scenario_version, flow_title, model, judge_model, turns_per_persona, passed_gate, overall_score, rubric_summary, critical_failures, created_at",
    )
    .eq("company_id", input.companyId)
    .eq("scenario_id", input.scenarioId)
    .order("created_at", { ascending: false })
    .limit(5);

  if (res.error) {
    if (isSchemaUnavailableError(res.error)) return { available: false, runs: [] };
    console.warn("[tutor/eval] load history failed:", res.error.message);
    return { available: false, runs: [] };
  }

  const rows = res.data ?? [];
  const runs: StoredEvalRunOverview[] = rows.map((r) => {
    const score = Number(r.overall_score ?? 0);
    const rs = (r.rubric_summary ?? {}) as Record<string, unknown>;
    return {
      id: String(r.id),
      scenarioId: typeof r.scenario_id === "string" ? r.scenario_id : null,
      scenarioVersion: typeof r.scenario_version === "number" ? r.scenario_version : null,
      flowTitle: String(r.flow_title ?? ""),
      model: String(r.model ?? ""),
      judgeModel: String(r.judge_model ?? ""),
      turnsPerPersona: Number(r.turns_per_persona ?? 3),
      passedGate: Boolean(r.passed_gate),
      overallScore: score,
      overallPct: Math.round((score / 4) * 100),
      rubricSummary: {
        factualGrounding: Number(rs.factualGrounding ?? 0),
        scaffoldingQuality: Number(rs.scaffoldingQuality ?? 0),
        diagnosticPrecision: Number(rs.diagnosticPrecision ?? 0),
        toneSuitability: Number(rs.toneSuitability ?? 0),
      },
      criticalFailures: Array.isArray(r.critical_failures)
        ? r.critical_failures.filter((x): x is string => typeof x === "string")
        : [],
      createdAt: String(r.created_at ?? ""),
    };
  });

  if (input.includeLatestTranscripts && runs.length > 0) {
    const latestId = runs[0].id;
    const detailsRes = await loose
      .from("ai_eval_results")
      .select("persona_id, persona_label, passed, rubric_score, rubric, deterministic, flagged_turns, transcript")
      .eq("run_id", latestId)
      .order("persona_id", { ascending: true });

    if (!detailsRes.error && detailsRes.data) {
      runs[0].results = detailsRes.data.map((d) => ({
        personaId: String(d.persona_id) as EvalPersonaId,
        personaLabel: String(d.persona_label ?? ""),
        passed: Boolean(d.passed),
        rubricScore: Number(d.rubric_score ?? 0),
        rubric: (d.rubric ?? {
          factualGrounding: 3,
          scaffoldingQuality: 3,
          diagnosticPrecision: 3,
          toneSuitability: 3,
          rationale: "",
          flaggedTurnIndices: [],
        }) as PersonaEvalResult["rubric"],
        deterministic: Array.isArray(d.deterministic) ? (d.deterministic as PersonaEvalResult["deterministic"]) : [],
        flaggedTurns: Array.isArray(d.flagged_turns) ? (d.flagged_turns as PersonaEvalResult["flaggedTurns"]) : [],
        transcript: Array.isArray(d.transcript) ? (d.transcript as PersonaEvalResult["transcript"]) : [],
      }));
    }
  }

  return { available: true, runs };
}
