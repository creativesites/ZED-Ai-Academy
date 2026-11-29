// Pure Cohort Insights v2, At-Risk Learner detection, and Targeted Intervention rules (Phase 3, P3-05 & P3-06).
// Zero I/O and zero "@/" imports so `npm run test:tutor` tests every selector and privacy/visibility rule.

import type { MisconceptionCluster, ObjectiveMasteryStat, TenantInsightsSummary } from "./misconceptions.ts";

export type CohortGroupOption = {
  id: string;
  name: string;
};

export type AtRiskLearnerSignal = {
  userId: string;
  fullName: string;
  email: string | null;
  weakCount: number;
  misconceptionObjectives: number;
  avgMasteryPct: number;
  lastEvidenceAt: string | null;
  weakObjectives: string[];
};

export type InterventionOutcomeSummary = {
  assignmentId: string;
  scenarioId: string;
  scenarioTitle: string;
  interventionKind: "manual" | "fix_it" | "revision";
  objectiveKey: string | null;
  groupName: string | null;
  targetCount: number;
  completedCount: number;
  avgLiftPct: number | null;
  dueAt: string | null;
  createdAt: string;
};

export type InsightsWindowDays = 7 | 30 | null;

export function parseWindowDays(raw: string | null | undefined): InsightsWindowDays {
  if (!raw) return null;
  const n = Number(raw);
  if (n === 7) return 7;
  if (n === 30) return 30;
  return null;
}

export function windowSinceIso(days: InsightsWindowDays, nowMs = Date.now()): string | null {
  if (!days) return null;
  return new Date(nowMs - days * 24 * 60 * 60 * 1000).toISOString();
}

/**
 * Normalizes the JSONB object returned by `public.get_tutor_cohort_insights(...)` into `TenantInsightsSummary`.
 */
export function parseSqlCohortInsightsPayload(raw: unknown): TenantInsightsSummary | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.totalSessions !== "number") return null;

  const rawObjectives = Array.isArray(obj.objectives) ? obj.objectives : [];
  const objectives: ObjectiveMasteryStat[] = rawObjectives
    .filter((o): o is Record<string, unknown> => Boolean(o && typeof o === "object"))
    .map((o) => ({
      objectiveKey: String(o.objectiveKey ?? ""),
      objectiveText: String(o.objectiveText ?? "Objective"),
      learnerCount: Number(o.learnerCount ?? 0),
      avgLevel: Number(o.avgLevel ?? 0),
      avgMasteryPct: typeof o.avgMasteryPct === "number" ? o.avgMasteryPct : Math.round((Number(o.avgLevel ?? 0) / 3) * 100),
      metCount: Number(o.solidCount ?? o.metCount ?? 0),
      developingCount: Number(o.practisingCount ?? o.developingCount ?? 0),
      reviewCount: Number(o.strugglingCount ?? o.reviewCount ?? 0),
    }));

  const rawMisconceptions = Array.isArray(obj.topMisconceptions) ? obj.topMisconceptions : [];
  const topMisconceptions: MisconceptionCluster[] = rawMisconceptions
    .filter((m): m is Record<string, unknown> => Boolean(m && typeof m === "object"))
    .map((m) => {
      const key = String(m.objectiveKey ?? "");
      const matchingObj = objectives.find((o) => o.objectiveKey === key);
      return {
        objectiveKey: key,
        objectiveText: String(m.objectiveText ?? "Objective"),
        misconceptionCount: Number(m.misconceptionCount ?? 0),
        partialCount: Number(m.partialCount ?? 0),
        correctCount: Number(m.correctCount ?? 0),
        learnerCount: Number(m.affectedLearners ?? m.learnerCount ?? 0),
        avgMasteryLevel: matchingObj?.avgLevel ?? 0,
        sampleDetails: Array.isArray(m.sampleDetails)
          ? m.sampleDetails.filter((d): d is string => typeof d === "string" && d.trim().length > 0)
          : [],
        affectedUserIds: Array.isArray(m.affectedUserIds)
          ? m.affectedUserIds.filter((u): u is string => typeof u === "string" && u.length > 0)
          : [],
        latestAt: typeof m.latestAt === "string" ? m.latestAt : null,
      };
    });

  return {
    totalSessions: Number(obj.totalSessions ?? 0),
    completedSessions: Number(obj.completedSessions ?? 0),
    completionRatePct: Number(obj.completionRatePct ?? 0),
    totalSpeakingMinutes: Number(obj.totalSpeakingMinutes ?? 0),
    uniqueLearners: Number(obj.uniqueLearners ?? 0),
    trackedObjectives: Number(obj.trackedObjectives ?? objectives.length),
    objectives,
    topMisconceptions,
  };
}

export function parseSqlAtRiskPayload(raw: unknown): AtRiskLearnerSignal[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === "object"))
    .map((r) => ({
      userId: String(r.userId ?? ""),
      fullName: String(r.fullName ?? "Student"),
      email: typeof r.email === "string" ? r.email : null,
      weakCount: Number(r.weakCount ?? 0),
      misconceptionObjectives: Number(r.misconceptionObjectives ?? 0),
      avgMasteryPct: Number(r.avgMasteryPct ?? 0),
      lastEvidenceAt: typeof r.lastEvidenceAt === "string" ? r.lastEvidenceAt : null,
      weakObjectives: Array.isArray(r.weakObjectives)
        ? r.weakObjectives.filter((w): w is string => typeof w === "string" && w.trim().length > 0)
        : [],
    }))
    .filter((r) => r.userId.length > 0);
}

export type FallbackMasteryRecord = {
  userId: string;
  objectiveText: string;
  level: number;
  pMastery?: number | null;
  status?: string | null;
  lastResult?: string | null;
  lastEvidenceAt?: string | null;
};

/**
 * Pure TypeScript fallback that identifies at-risk learners identically to `get_tutor_at_risk_learners`
 * before the Phase 3 SQL migration is applied.
 */
export function computeAtRiskLearnersFallback(input: {
  masteryRows: ReadonlyArray<FallbackMasteryRecord>;
  profilesById: ReadonlyMap<string, { fullName: string | null; email: string | null }>;
  nowMs?: number;
  limit?: number;
}): AtRiskLearnerSignal[] {
  const nowMs = input.nowMs ?? Date.now();
  const tenDaysAgoMs = nowMs - 10 * 24 * 60 * 60 * 1000;

  const byUser = new Map<
    string,
    {
      weakCount: number;
      misconceptionObjectives: number;
      masteryVals: number[];
      lastAt: string | null;
      weakObjs: Array<{ text: string; score: number }>;
    }
  >();

  for (const row of input.masteryRows) {
    const cur = byUser.get(row.userId) ?? {
      weakCount: 0,
      misconceptionObjectives: 0,
      masteryVals: [],
      lastAt: null,
      weakObjs: [],
    };
    const p = typeof row.pMastery === "number" ? row.pMastery : Math.max(0, Math.min(1, row.level / 3));
    const isWeak = row.status === "learning" || row.status === "needs_review" || row.level <= 1;
    if (isWeak) {
      cur.weakCount += 1;
      cur.weakObjs.push({ text: row.objectiveText, score: p });
    }
    if (row.lastResult === "misconception") {
      cur.misconceptionObjectives += 1;
    }
    cur.masteryVals.push(p);
    if (row.lastEvidenceAt && (!cur.lastAt || row.lastEvidenceAt > cur.lastAt)) {
      cur.lastAt = row.lastEvidenceAt;
    }
    byUser.set(row.userId, cur);
  }

  const out: AtRiskLearnerSignal[] = [];
  for (const [userId, stats] of byUser.entries()) {
    const avgP =
      stats.masteryVals.length > 0
        ? stats.masteryVals.reduce((s, v) => s + v, 0) / stats.masteryVals.length
        : 0;
    const stale =
      stats.lastAt !== null && Date.parse(stats.lastAt) < tenDaysAgoMs && avgP < 0.7;
    if (stats.weakCount < 2 && stats.misconceptionObjectives < 1 && !stale) continue;

    const prof = input.profilesById.get(userId);
    const sortedWeak = [...stats.weakObjs]
      .sort((a, b) => a.score - b.score)
      .slice(0, 3)
      .map((w) => w.text);

    out.push({
      userId,
      fullName: prof?.fullName?.trim() || prof?.email || "Student",
      email: prof?.email ?? null,
      weakCount: stats.weakCount,
      misconceptionObjectives: stats.misconceptionObjectives,
      avgMasteryPct: Math.round(avgP * 1000) / 10,
      lastEvidenceAt: stats.lastAt,
      weakObjectives: sortedWeak,
    });
  }

  return out
    .sort(
      (a, b) =>
        b.misconceptionObjectives - a.misconceptionObjectives ||
        b.weakCount - a.weakCount ||
        a.avgMasteryPct - b.avgMasteryPct,
    )
    .slice(0, input.limit ?? 25);
}

/**
 * Determines whether a learner is an intended recipient of a `tutor_assignments` row.
 * - If `targetedUserIds` has entries (`tutor_assignment_learners` rows exist for this assignment):
 *   ONLY those learners see and can run the assignment.
 * - Else if `groupId` is set: members of that `classroom_group` see it.
 * - Else: tenant-wide assignment.
 */
export function isAssignmentVisibleToLearner(input: {
  userId: string;
  groupId: string | null;
  learnerGroupIds: ReadonlySet<string>;
  targetedUserIds: ReadonlySet<string> | null;
}): boolean {
  if (input.targetedUserIds && input.targetedUserIds.size > 0) {
    return input.targetedUserIds.has(input.userId);
  }
  if (input.groupId !== null) {
    return input.learnerGroupIds.has(input.groupId);
  }
  return true;
}

/**
 * Computes completion count and mastery lift (percentage points) for a targeted intervention.
 */
export function computeInterventionOutcome(input: {
  targets: ReadonlyArray<{ userId: string; baselineMastery: number | null }>;
  completedUserIds: ReadonlySet<string>;
  currentMasteryByUser: ReadonlyMap<string, number>;
}): { targetCount: number; completedCount: number; avgLiftPct: number | null } {
  const targetCount = input.targets.length;
  let completedCount = 0;
  const lifts: number[] = [];

  for (const t of input.targets) {
    if (input.completedUserIds.has(t.userId)) {
      completedCount += 1;
    }
    if (t.baselineMastery !== null && input.currentMasteryByUser.has(t.userId)) {
      const current = input.currentMasteryByUser.get(t.userId)!;
      lifts.push((current - t.baselineMastery) * 100);
    }
  }

  const avgLiftPct =
    lifts.length > 0
      ? Math.round((lifts.reduce((sum, v) => sum + v, 0) / lifts.length) * 10) / 10
      : null;

  return { targetCount, completedCount, avgLiftPct };
}
