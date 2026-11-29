import "server-only";
import { createServiceClient } from "@/lib/supabase/server";
import type { EvidenceResult } from "../mastery/evidence";
import { isSchemaUnavailableError } from "../mastery/server";
import { canViewTutorSession } from "../visibility";
import type { SessionOrigin } from "../scenario";
import {
  computeAtRiskLearnersFallback,
  computeInterventionOutcome,
  parseSqlAtRiskPayload,
  parseSqlCohortInsightsPayload,
  windowSinceIso,
  type AtRiskLearnerSignal,
  type CohortGroupOption,
  type InsightsWindowDays,
  type InterventionOutcomeSummary,
} from "./cohort";
import {
  buildTeacherInsightsSummary,
  type InsightEvidenceRow,
  type InsightMasteryRow,
  type InsightSessionRow,
  type TenantInsightsSummary,
} from "./misconceptions";

type LooseResult<T> = {
  data: T[] | null;
  error: { code?: string; message?: string } | null;
};

type LooseSelect = PromiseLike<LooseResult<Record<string, unknown>>> & {
  eq: (col: string, val: unknown) => LooseSelect;
  in: (col: string, vals: unknown[]) => LooseSelect;
  gte: (col: string, val: unknown) => LooseSelect;
  order: (col: string, opts?: { ascending?: boolean }) => LooseSelect;
  limit: (n: number) => LooseSelect;
};

export type LoadedTenantTutorInsights = {
  summary: TenantInsightsSummary;
  masteryAvailable: boolean;
  groups: CohortGroupOption[];
  atRiskLearners: AtRiskLearnerSignal[];
  interventions: InterventionOutcomeSummary[];
};

function isRpcUnavailable(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  if (isSchemaUnavailableError(error)) return true;
  if (error.code === "PGRST202" || error.code === "42883") return true;
  return /could not find the function|does not exist/i.test(error.message ?? "");
}

/**
 * Loads exact SQL-aggregated objective mastery, misconception clusters, at-risk learner signals,
 * classroom cohort filters, and targeted intervention outcomes for an academy (`companyId`).
 * Falls back cleanly to cohort-filtered queries when Phase 3 RPCs are not yet migrated.
 */
export async function loadTenantTutorInsights(input: {
  companyId: string;
  courseId?: string | null;
  groupId?: string | null;
  windowDays?: InsightsWindowDays;
}): Promise<LoadedTenantTutorInsights> {
  const db = createServiceClient();
  const sinceIso = windowSinceIso(input.windowDays ?? null);

  // 1. Load classroom groups for the cohort selector
  const { data: groupRows } = await db
    .from("classroom_groups")
    .select("id, name, course_id")
    .eq("company_id", input.companyId)
    .order("name", { ascending: true });

  const groups: CohortGroupOption[] = (groupRows ?? [])
    .filter((g) => !input.courseId || !g.course_id || g.course_id === input.courseId)
    .map((g) => ({ id: g.id, name: g.name }));

  const validGroupId =
    input.groupId && groups.some((g) => g.id === input.groupId) ? input.groupId : null;

  // 2. Try exact SQL RPCs first (P3-05)
  const looseRpc = db as unknown as {
    rpc: (
      fn: string,
      args: Record<string, unknown>,
    ) => Promise<{ data: unknown; error: { code?: string; message?: string } | null }>;
  };

  const [rpcInsights, rpcAtRisk, interventions] = await Promise.all([
    looseRpc.rpc("get_tutor_cohort_insights", {
      p_company_id: input.companyId,
      p_course_id: input.courseId ?? null,
      p_group_id: validGroupId,
      p_since: sinceIso,
    }),
    looseRpc.rpc("get_tutor_at_risk_learners", {
      p_company_id: input.companyId,
      p_course_id: input.courseId ?? null,
      p_group_id: validGroupId,
    }),
    loadInterventionOutcomes(db, {
      companyId: input.companyId,
      courseId: input.courseId ?? null,
    }),
  ]);

  if (!rpcInsights.error && rpcInsights.data) {
    const parsedSummary = parseSqlCohortInsightsPayload(rpcInsights.data);
    if (parsedSummary) {
      return {
        summary: parsedSummary,
        masteryAvailable: true,
        groups,
        atRiskLearners: !rpcAtRisk.error ? parseSqlAtRiskPayload(rpcAtRisk.data) : [],
        interventions,
      };
    }
  } else if (rpcInsights.error && !isRpcUnavailable(rpcInsights.error)) {
    console.warn("[tutor/insights] SQL RPC error, using fallback:", rpcInsights.error.message);
  }

  // 3. Graceful fallback when Phase 3 RPC migration is not yet applied
  let cohortUserIds: string[] | null = null;
  if (validGroupId) {
    const { data: members } = await db
      .from("classroom_group_members")
      .select("profile_id")
      .eq("group_id", validGroupId);
    cohortUserIds = (members ?? []).map((m) => m.profile_id);
    if (cohortUserIds.length === 0) {
      return {
        masteryAvailable: true,
        groups,
        atRiskLearners: [],
        interventions,
        summary: {
          totalSessions: 0,
          completedSessions: 0,
          completionRatePct: 0,
          totalSpeakingMinutes: 0,
          uniqueLearners: 0,
          trackedObjectives: 0,
          objectives: [],
          topMisconceptions: [],
        },
      };
    }
  }

  const looseDb = db as unknown as {
    from: (t: string) => { select: (c: string) => LooseSelect };
  };

  let evidenceQuery = looseDb
    .from("learner_evidence")
    .select("user_id, session_id, course_id, scenario_id, objective_key, objective_text, result, detail, created_at")
    .eq("company_id", input.companyId);
  if (input.courseId) evidenceQuery = evidenceQuery.eq("course_id", input.courseId);
  if (sinceIso) evidenceQuery = evidenceQuery.gte("created_at", sinceIso);
  if (cohortUserIds) evidenceQuery = evidenceQuery.in("user_id", cohortUserIds);

  let masteryQuery = looseDb
    .from("learner_mastery")
    .select("user_id, course_id, objective_key, objective_text, level, evidence_count, p_mastery, status, last_result, last_evidence_at")
    .eq("company_id", input.companyId);
  if (input.courseId) masteryQuery = masteryQuery.eq("course_id", input.courseId);
  if (cohortUserIds) masteryQuery = masteryQuery.in("user_id", cohortUserIds);

  let sessionsQuery = db
    .from("tutor_sessions")
    .select("id, user_id, status, learner_speaking_ms, teacher_speaking_ms, scenario_id, started_at")
    .eq("company_id", input.companyId)
    .neq("origin", "ask")
    .order("started_at", { ascending: false })
    .limit(400);

  if (sinceIso) sessionsQuery = sessionsQuery.gte("started_at", sinceIso);
  if (cohortUserIds) sessionsQuery = sessionsQuery.in("user_id", cohortUserIds);

  if (input.courseId) {
    const { data: courseScenarios } = await db
      .from("practice_scenarios")
      .select("id")
      .eq("course_id", input.courseId);
    const ids = (courseScenarios ?? []).map((s) => s.id);
    if (ids.length > 0) {
      sessionsQuery = sessionsQuery.in("scenario_id", ids);
    } else {
      sessionsQuery = sessionsQuery.limit(0);
    }
  }

  const [evRes, mRes, sessRes] = await Promise.all([
    evidenceQuery.order("created_at", { ascending: false }).limit(800),
    masteryQuery.limit(800),
    sessionsQuery,
  ]);

  let resolvedMasteryRows = mRes.data ?? [];
  let missingSchema =
    isSchemaUnavailableError(evRes.error) || isSchemaUnavailableError(mRes.error);

  // If v2 columns (p_mastery, status) are missing in an older DB, retry with v1 columns.
  if (mRes.error && isSchemaUnavailableError(mRes.error) && !isSchemaUnavailableError(evRes.error)) {
    let v1Query = looseDb
      .from("learner_mastery")
      .select("user_id, course_id, objective_key, objective_text, level, evidence_count, last_result, last_evidence_at")
      .eq("company_id", input.companyId);
    if (input.courseId) v1Query = v1Query.eq("course_id", input.courseId);
    if (cohortUserIds) v1Query = v1Query.in("user_id", cohortUserIds);
    const v1Res = await v1Query.limit(800);
    if (!v1Res.error) {
      resolvedMasteryRows = v1Res.data ?? [];
      missingSchema = false;
    }
  }

  const evidenceRows = missingSchema ? [] : evRes.data ?? [];
  const sessionIds = Array.from(
    new Set(
      evidenceRows
        .map((r) => r.session_id)
        .filter((id): id is string => typeof id === "string" && id.length > 0),
    ),
  );
  const staffVisibleSessionIds = new Set<string>();
  if (sessionIds.length > 0) {
    const { data: sessionRows } = await db
      .from("tutor_sessions")
      .select("id, user_id, origin, shared_with_teacher, status")
      .in("id", sessionIds);
    for (const row of sessionRows ?? []) {
      const visible = canViewTutorSession(
        "",
        {
          userId: row.user_id,
          origin: row.origin as SessionOrigin,
          sharedWithTeacher: Boolean(row.shared_with_teacher),
          status: row.status as "active" | "completed" | "abandoned" | "flagged",
        },
        { isTenantStaff: true },
      );
      if (visible) staffVisibleSessionIds.add(row.id);
    }
  }

  const evidence: InsightEvidenceRow[] = evidenceRows
    .filter((r) => {
      const sessionId = typeof r.session_id === "string" ? r.session_id : null;
      return !sessionId || staffVisibleSessionIds.has(sessionId);
    })
    .map((r) => ({
      userId: String(r.user_id),
      courseId: (r.course_id as string | null) ?? null,
      scenarioId: (r.scenario_id as string | null) ?? null,
      objectiveKey: String(r.objective_key),
      objectiveText: String(r.objective_text),
      result: (r.result as EvidenceResult) ?? "partial",
      detail: (r.detail as string | null) ?? null,
      createdAt: String(r.created_at ?? ""),
    }));

  const mastery: InsightMasteryRow[] = missingSchema
    ? []
    : resolvedMasteryRows.map((r) => ({
        userId: String(r.user_id),
        courseId: (r.course_id as string | null) ?? null,
        objectiveKey: String(r.objective_key),
        objectiveText: String(r.objective_text),
        level: Number(r.level ?? 0),
        evidenceCount: Number(r.evidence_count ?? 0),
      }));

  const sessions: InsightSessionRow[] = (sessRes.data ?? []).map((s) => ({
    id: s.id,
    status: s.status,
    learnerSpeakingMs: s.learner_speaking_ms,
    teacherSpeakingMs: s.teacher_speaking_ms,
  }));

  // Compute fallback at-risk learner signals
  let atRiskLearners: AtRiskLearnerSignal[] = [];
  if (!missingSchema && resolvedMasteryRows.length > 0) {
    const candidateUserIds = Array.from(new Set(resolvedMasteryRows.map((r) => String(r.user_id)))).slice(0, 200);
    const { data: profs } = candidateUserIds.length
      ? await db.from("profiles").select("id, full_name, email").in("id", candidateUserIds)
      : { data: [] };
    const profilesById = new Map(
      (profs ?? []).map((p) => [p.id, { fullName: p.full_name, email: p.email }]),
    );
    atRiskLearners = computeAtRiskLearnersFallback({
      masteryRows: resolvedMasteryRows.map((r) => ({
        userId: String(r.user_id),
        objectiveText: String(r.objective_text ?? "Objective"),
        level: Number(r.level ?? 0),
        pMastery: typeof r.p_mastery === "number" ? r.p_mastery : null,
        status: typeof r.status === "string" ? r.status : null,
        lastResult: typeof r.last_result === "string" ? r.last_result : null,
        lastEvidenceAt: typeof r.last_evidence_at === "string" ? r.last_evidence_at : null,
      })),
      profilesById,
    });
  }

  return {
    masteryAvailable: !missingSchema,
    groups,
    atRiskLearners,
    interventions,
    summary: buildTeacherInsightsSummary({
      evidence,
      mastery,
      sessions,
    }),
  };
}

async function loadInterventionOutcomes(
  db: ReturnType<typeof createServiceClient>,
  input: { companyId: string; courseId: string | null },
): Promise<InterventionOutcomeSummary[]> {
  try {
    const loose = db as unknown as {
      from: (t: string) => { select: (c: string) => LooseSelect };
    };
    let assignQuery = loose
      .from("tutor_assignments")
      .select("id, scenario_id, group_id, due_at, created_at, course_id, objective_key, intervention_kind")
      .eq("company_id", input.companyId);
    if (input.courseId) {
      assignQuery = assignQuery.eq("course_id", input.courseId);
    }
    const assignRes = await assignQuery.order("created_at", { ascending: false }).limit(10);
    if (assignRes.error || !assignRes.data || assignRes.data.length === 0) return [];

    const rows = assignRes.data.filter(
      (r) => r.intervention_kind === "fix_it" || r.intervention_kind === "revision",
    );
    if (rows.length === 0) return [];

    const assignmentIds = rows.map((r) => String(r.id));
    const scenarioIds = Array.from(new Set(rows.map((r) => String(r.scenario_id))));
    const groupIds = Array.from(
      new Set(rows.map((r) => r.group_id).filter((g): g is string => typeof g === "string")),
    );

    const [targetsRes, doneSessionsRes, scenariosRes, groupsRes] = await Promise.all([
      loose
        .from("tutor_assignment_learners")
        .select("assignment_id, user_id, baseline_p_mastery")
        .in("assignment_id", assignmentIds)
        .limit(500),
      db
        .from("tutor_sessions")
        .select("assignment_id, user_id")
        .in("assignment_id", assignmentIds)
        .eq("status", "completed"),
      scenarioIds.length
        ? db.from("practice_scenarios").select("id, title").in("id", scenarioIds)
        : Promise.resolve({ data: [] }),
      groupIds.length
        ? db.from("classroom_groups").select("id, name").in("id", groupIds)
        : Promise.resolve({ data: [] }),
    ]);

    const scenarioTitleById = new Map((scenariosRes.data ?? []).map((s) => [s.id, s.title]));
    const groupNameById = new Map((groupsRes.data ?? []).map((g) => [g.id, g.name]));
    const targetsByAssign = new Map<string, Array<{ userId: string; baselineMastery: number | null }>>();
    for (const t of targetsRes.data ?? []) {
      const aid = String(t.assignment_id);
      const list = targetsByAssign.get(aid) ?? [];
      list.push({
        userId: String(t.user_id),
        baselineMastery: typeof t.baseline_p_mastery === "number" ? Number(t.baseline_p_mastery) : null,
      });
      targetsByAssign.set(aid, list);
    }

    const doneByAssign = new Map<string, Set<string>>();
    for (const ds of doneSessionsRes.data ?? []) {
      if (!ds.assignment_id) continue;
      const set = doneByAssign.get(ds.assignment_id) ?? new Set<string>();
      set.add(ds.user_id);
      doneByAssign.set(ds.assignment_id, set);
    }

    const objKeys = Array.from(
      new Set(rows.map((r) => r.objective_key).filter((k): k is string => typeof k === "string" && k.length > 0)),
    );
    const currentMasteryMap = new Map<string, Map<string, number>>();
    if (objKeys.length > 0) {
      const mRes = await loose
        .from("learner_mastery")
        .select("user_id, objective_key, level, p_mastery")
        .eq("company_id", input.companyId)
        .in("objective_key", objKeys)
        .limit(500);
      for (const m of mRes.data ?? []) {
        const key = String(m.objective_key);
        const sub = currentMasteryMap.get(key) ?? new Map<string, number>();
        const p =
          typeof m.p_mastery === "number"
            ? Number(m.p_mastery)
            : Math.max(0, Math.min(1, Number(m.level ?? 0) / 3));
        sub.set(String(m.user_id), p);
        currentMasteryMap.set(key, sub);
      }
    }

    return rows.map((row) => {
      const aid = String(row.id);
      const objKey = typeof row.objective_key === "string" ? row.objective_key : null;
      const targets = targetsByAssign.get(aid) ?? [];
      const doneSet = doneByAssign.get(aid) ?? new Set<string>();
      const currentForObj = objKey ? (currentMasteryMap.get(objKey) ?? new Map()) : new Map();
      const outcome = computeInterventionOutcome({
        targets,
        completedUserIds: doneSet,
        currentMasteryByUser: currentForObj,
      });

      return {
        assignmentId: aid,
        scenarioId: String(row.scenario_id),
        scenarioTitle: scenarioTitleById.get(String(row.scenario_id)) ?? "Fix-It Intervention",
        interventionKind:
          row.intervention_kind === "revision"
            ? "revision"
            : row.intervention_kind === "fix_it"
              ? "fix_it"
              : "manual",
        objectiveKey: objKey,
        groupName: typeof row.group_id === "string" ? (groupNameById.get(row.group_id) ?? null) : null,
        targetCount: outcome.targetCount || doneSet.size,
        completedCount: outcome.completedCount,
        avgLiftPct: outcome.avgLiftPct,
        dueAt: typeof row.due_at === "string" ? row.due_at : null,
        createdAt: String(row.created_at ?? ""),
      };
    });
  } catch {
    return [];
  }
}
