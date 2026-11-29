"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  RefreshCw,
  Send,
  Sparkles,
  TrendingUp,
  UserCheck,
  Users,
} from "lucide-react";
import {
  createFixItFlowFromMisconception,
  deployTargetedFixItIntervention,
} from "@/actions/tutor-authoring";
import type {
  AtRiskLearnerSignal,
  CohortGroupOption,
  InsightsWindowDays,
  InterventionOutcomeSummary,
} from "@/lib/tutor/insights/cohort";
import type { MisconceptionCluster, TenantInsightsSummary } from "@/lib/tutor/insights/misconceptions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function TeacherInsightsPanel({
  companyId,
  courseId,
}: {
  companyId: string;
  courseId?: string;
}) {
  const [summary, setSummary] = useState<TenantInsightsSummary | null>(null);
  const [groups, setGroups] = useState<CohortGroupOption[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<string>("");
  const [windowDays, setWindowDays] = useState<InsightsWindowDays>(30);
  const [atRiskLearners, setAtRiskLearners] = useState<AtRiskLearnerSignal[]>([]);
  const [interventions, setInterventions] = useState<InterventionOutcomeSummary[]>([]);
  const [masteryAvailable, setMasteryAvailable] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Draft Fix-It state
  const [creatingKey, setCreatingKey] = useState<string | null>(null);
  const [createdFlows, setCreatedFlows] = useState<Record<string, { id: string; title: string }>>({});

  // Multi-select at-risk learners
  const [selectedRiskIds, setSelectedRiskIds] = useState<Set<string>>(new Set());

  // Targeted Intervention Dialog state
  const [interventionTarget, setInterventionTarget] = useState<{
    objectiveKey: string;
    objectiveText: string;
    sampleDetails: string[];
    misconceptionCount: number;
    partialCount: number;
    userIds: string[];
  } | null>(null);
  const [assignScope, setAssignScope] = useState<"learners" | "cohort">("learners");
  const [assignGroupId, setAssignGroupId] = useState<string>("");
  const [assignDueAt, setAssignDueAt] = useState<string>("");
  const [deployingIntervention, setDeployingIntervention] = useState(false);

  const fetchInsights = useCallback(async () => {
    const params = new URLSearchParams({ companyId });
    if (courseId) params.set("courseId", courseId);
    if (selectedGroupId) params.set("groupId", selectedGroupId);
    if (windowDays) params.set("windowDays", String(windowDays));
    const res = await fetch(`/api/tutor/insights?${params.toString()}`, {
      credentials: "same-origin",
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(data?.error ?? "Could not load insights");
    }
    return data as {
      summary: TenantInsightsSummary;
      masteryAvailable: boolean;
      groups?: CohortGroupOption[];
      atRiskLearners?: AtRiskLearnerSignal[];
      interventions?: InterventionOutcomeSummary[];
    };
  }, [companyId, courseId, selectedGroupId, windowDays]);

  useEffect(() => {
    let active = true;
    fetchInsights()
      .then((data) => {
        if (!active) return;
        setSummary(data.summary);
        setMasteryAvailable(Boolean(data.masteryAvailable));
        if (Array.isArray(data.groups)) setGroups(data.groups);
        setAtRiskLearners(Array.isArray(data.atRiskLearners) ? data.atRiskLearners : []);
        setInterventions(Array.isArray(data.interventions) ? data.interventions : []);
        setSelectedRiskIds(new Set());
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Could not load insights");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchInsights]);

  async function handleRefresh() {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchInsights();
      setSummary(data.summary);
      setMasteryAvailable(Boolean(data.masteryAvailable));
      if (Array.isArray(data.groups)) setGroups(data.groups);
      setAtRiskLearners(Array.isArray(data.atRiskLearners) ? data.atRiskLearners : []);
      setInterventions(Array.isArray(data.interventions) ? data.interventions : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load insights");
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateDraftFixIt(item: MisconceptionCluster) {
    if (creatingKey) return;
    setCreatingKey(item.objectiveKey);
    try {
      const created = await createFixItFlowFromMisconception({
        companyId,
        courseId: courseId ?? null,
        objectiveText: item.objectiveText,
        sampleDetails: item.sampleDetails,
        misconceptionCount: item.misconceptionCount,
        partialCount: item.partialCount,
      });
      setCreatedFlows((prev) => ({ ...prev, [item.objectiveKey]: created }));
      toast.success(`Drafted "${created.title}" in Studio for review`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create Fix-It draft");
    } finally {
      setCreatingKey(null);
    }
  }

  async function handleDeployIntervention() {
    if (!interventionTarget || deployingIntervention) return;
    setDeployingIntervention(true);
    try {
      const res = await deployTargetedFixItIntervention({
        companyId,
        courseId: courseId ?? null,
        objectiveKey: interventionTarget.objectiveKey,
        objectiveText: interventionTarget.objectiveText,
        sampleDetails: interventionTarget.sampleDetails,
        misconceptionCount: interventionTarget.misconceptionCount,
        partialCount: interventionTarget.partialCount,
        groupId: assignScope === "cohort" ? assignGroupId || null : null,
        targetUserIds: assignScope === "learners" ? interventionTarget.userIds : [],
        dueAt: assignDueAt || null,
      });
      toast.success(
        res.targetCount > 0
          ? `Assigned "${res.scenarioTitle}" to ${res.targetCount} learner(s)!`
          : `Assigned "${res.scenarioTitle}" to cohort!`,
      );
      setInterventionTarget(null);
      setSelectedRiskIds(new Set());
      void handleRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not deploy intervention");
    } finally {
      setDeployingIntervention(false);
    }
  }

  if (loading && !summary) {
    return (
      <div className="flex items-center justify-center rounded-3xl border border-slate-200 bg-white p-12 text-xs text-slate-500">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-brand-text" />
        Loading cohort mastery &amp; misconceptions...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-3xl border border-red-200 bg-red-50/70 p-6 text-sm text-red-700">
        {error}
      </div>
    );
  }

  if (!summary) return null;

  return (
    <div className="space-y-6">
      {/* Header + Cohort & Time Window Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <h2 className="text-base font-bold text-ink">Cohort Insights &amp; Interventions</h2>
          <p className="text-xs text-slate-500">
            Exact SQL mastery distributions, recurring misconceptions, and targeted learner interventions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {groups.length > 0 && (
            <select
              value={selectedGroupId}
              onChange={(e) => {
                setLoading(true);
                setSelectedGroupId(e.target.value);
              }}
              aria-label="Filter insights by classroom cohort"
              className="h-9 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-ink"
            >
              <option value="">All cohorts / classes</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  Cohort: {g.name}
                </option>
              ))}
            </select>
          )}

          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-bold">
            {(
              [
                { label: "7d", val: 7 as InsightsWindowDays },
                { label: "30d", val: 30 as InsightsWindowDays },
                { label: "All", val: null as InsightsWindowDays },
              ] as const
            ).map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => {
                  if (windowDays !== opt.val) setLoading(true);
                  setWindowDays(opt.val);
                }}
                className={`rounded-lg px-2.5 py-1 transition ${
                  windowDays === opt.val ? "bg-white text-ink shadow-xs" : "text-slate-500 hover:text-ink"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loading}
            onClick={() => void handleRefresh()}
            className="h-9 rounded-xl text-xs font-bold"
          >
            {loading ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            )}
            Refresh
          </Button>
        </div>
      </div>

      {!masteryAvailable && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900">
          Objective mastery tables (<code className="font-mono">learner_mastery</code> /{" "}
          <code className="font-mono">learner_evidence</code>) are not applied to this database yet.
        </div>
      )}

      {/* Top KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <BarChart3 className="h-4 w-4 text-brand-text" />
            Sessions run
          </div>
          <p className="mt-2 text-2xl font-black text-ink">{summary.totalSessions}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {summary.completedSessions} completed ({summary.completionRatePct}%)
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Users className="h-4 w-4 text-emerald-600" />
            Active learners
          </div>
          <p className="mt-2 text-2xl font-black text-ink">{summary.uniqueLearners}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            Across {summary.trackedObjectives} tracked objectives
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Clock className="h-4 w-4 text-sky-600" />
            Speaking time
          </div>
          <p className="mt-2 text-2xl font-black text-ink">{summary.totalSpeakingMinutes} min</p>
          <p className="mt-0.5 text-[11px] text-slate-400">Combined teacher &amp; learner turns</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            Learners needing support
          </div>
          <p className="mt-2 text-2xl font-black text-ink">{atRiskLearners.length}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {summary.topMisconceptions.length} misconception clusters
          </p>
        </div>
      </div>

      {/* Students Needing Support + 1-Click Targeted Intervention */}
      {atRiskLearners.length > 0 && (
        <div className="rounded-3xl border border-amber-200/80 bg-white p-5 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-amber-600" />
              <div>
                <h3 className="text-sm font-bold text-ink">Students Needing Support ({atRiskLearners.length})</h3>
                <p className="text-[11px] text-slate-500">
                  Learners with repeated misconceptions, weak mastery, or stalled review items.
                </p>
              </div>
            </div>

            {selectedRiskIds.size > 0 && (
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  const primaryTopic =
                    atRiskLearners.find((l) => selectedRiskIds.has(l.userId))?.weakObjectives[0] ??
                    summary.objectives[0]?.objectiveText ??
                    "Core course concepts";
                  setAssignScope("learners");
                  setInterventionTarget({
                    objectiveKey: summary.objectives[0]?.objectiveKey ?? "targeted-support",
                    objectiveText: primaryTopic,
                    sampleDetails: [],
                    misconceptionCount: selectedRiskIds.size,
                    partialCount: 0,
                    userIds: [...selectedRiskIds],
                  });
                }}
                className="h-8 rounded-xl bg-ink text-xs font-bold text-white hover:bg-ink-hover"
              >
                <Send className="mr-1.5 h-3 w-3 text-brand-electric" />
                Assign Fix-It to {selectedRiskIds.size} selected
              </Button>
            )}
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {atRiskLearners.slice(0, 9).map((student) => {
              const checked = selectedRiskIds.has(student.userId);
              return (
                <label
                  key={student.userId}
                  className={`flex cursor-pointer items-start gap-2.5 rounded-2xl border p-3 text-xs transition ${
                    checked
                      ? "border-brand bg-brand-soft/40"
                      : "border-slate-200/80 bg-slate-50/60 hover:bg-white"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => {
                      setSelectedRiskIds((prev) => {
                        const next = new Set(prev);
                        if (e.target.checked) next.add(student.userId);
                        else next.delete(student.userId);
                        return next;
                      });
                    }}
                    className="mt-0.5"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-bold text-ink">{student.fullName}</span>
                      <span className="shrink-0 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                        {student.avgMasteryPct}% mastery
                      </span>
                    </div>
                    {student.weakObjectives.length > 0 && (
                      <p className="line-clamp-2 text-[11px] text-slate-600">
                        Stuck on: {student.weakObjectives.join(" · ")}
                      </p>
                    )}
                    <p className="text-[10px] text-slate-400">
                      {student.weakCount} weak objective(s)
                      {student.misconceptionObjectives > 0
                        ? ` · ${student.misconceptionObjectives} misconception(s)`
                        : ""}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* Misconceptions + Objective Mastery Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-ink">Top Recurring Misconceptions</h3>
            <span className="text-[11px] font-semibold text-slate-400">Staff-visible evidence only</span>
          </div>

          {summary.topMisconceptions.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
              No misconceptions recorded in this window.
            </div>
          ) : (
            <ul className="space-y-3">
              {summary.topMisconceptions.map((item) => (
                <li
                  key={item.objectiveKey}
                  className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="text-sm font-bold text-ink">{item.objectiveText}</p>
                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase">
                      {item.misconceptionCount > 0 && (
                        <span className="rounded-full bg-rose-50 px-2 py-0.5 text-rose-700">
                          {item.misconceptionCount} misconceptions
                        </span>
                      )}
                      {item.partialCount > 0 && (
                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-amber-700">
                          {item.partialCount} partial
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Seen across {item.learnerCount} {item.learnerCount === 1 ? "learner" : "learners"} · Avg mastery{" "}
                    {item.avgMasteryLevel}/3
                  </p>
                  {item.sampleDetails.length > 0 && (
                    <ul className="mt-2.5 space-y-1 border-t border-slate-200/70 pt-2 text-xs text-slate-600">
                      {item.sampleDetails.map((detail, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                          <span>{detail}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-200/60 pt-2.5">
                    {createdFlows[item.objectiveKey] ? (
                      <Link
                        href={`/practice/${createdFlows[item.objectiveKey].id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-800 transition hover:bg-emerald-100"
                      >
                        <ExternalLink className="h-3 w-3" />
                        Draft saved: {createdFlows[item.objectiveKey].title}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        disabled={creatingKey !== null}
                        onClick={() => void handleCreateDraftFixIt(item)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3 py-1 text-[11px] font-bold text-ink transition hover:bg-slate-100 disabled:opacity-50"
                      >
                        {creatingKey === item.objectiveKey ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Sparkles className="h-3 w-3 text-brand-text" />
                        )}
                        Draft Fix-It
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        const targetUsers = item.affectedUserIds ?? [];
                        setAssignScope(targetUsers.length > 0 ? "learners" : "cohort");
                        setAssignGroupId(selectedGroupId || groups[0]?.id || "");
                        setInterventionTarget({
                          objectiveKey: item.objectiveKey,
                          objectiveText: item.objectiveText,
                          sampleDetails: item.sampleDetails,
                          misconceptionCount: item.misconceptionCount,
                          partialCount: item.partialCount,
                          userIds: targetUsers,
                        });
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-brand/30 bg-brand-tint px-3 py-1 text-[11px] font-bold text-brand-hover transition hover:bg-[#ffe5d4]"
                    >
                      <Send className="h-3 w-3" />
                      Assign Intervention
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Objective Mastery Breakdown */}
        <div className="space-y-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-ink">Objective Mastery Breakdown</h3>
            <span className="text-[11px] font-semibold text-slate-400">Weakest first</span>
          </div>

          {summary.objectives.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
              No objective mastery records yet.
            </div>
          ) : (
            <ul className="space-y-3">
              {summary.objectives.map((obj) => {
                const pct =
                  typeof obj.avgMasteryPct === "number"
                    ? Math.min(100, Math.round(obj.avgMasteryPct))
                    : Math.min(100, Math.round((obj.avgLevel / 3) * 100));
                return (
                  <li
                    key={obj.objectiveKey}
                    className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-bold text-ink">{obj.objectiveText}</p>
                      <span className="shrink-0 text-[11px] font-bold text-slate-600 tabular-nums">
                        {pct}% ({obj.avgLevel}/3)
                      </span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-brand to-emerald-600"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" /> {obj.metCount} secure
                      </span>
                      <span>{obj.developingCount} practising</span>
                      <span className="text-rose-600">{obj.reviewCount} struggling</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* Active Targeted Interventions & Mastery Lift */}
      {interventions.length > 0 && (
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-emerald-600" />
            <h3 className="text-sm font-bold text-ink">Targeted Interventions &amp; Mastery Lift</h3>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {interventions.map((iv) => (
              <div
                key={iv.assignmentId}
                className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-bold text-ink">{iv.scenarioTitle}</span>
                  {iv.avgLiftPct !== null && (
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                        iv.avgLiftPct >= 0
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {iv.avgLiftPct >= 0 ? `+${iv.avgLiftPct}` : iv.avgLiftPct} pts lift
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-600">
                  {iv.completedCount} of {iv.targetCount || "cohort"} completed
                  {iv.groupName ? ` · ${iv.groupName}` : " · Targeted learners"}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Targeted Intervention Confirmation Dialog */}
      <Dialog open={Boolean(interventionTarget)} onOpenChange={(open) => !open && setInterventionTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-black text-ink">
              Assign Targeted Fix-It Intervention
            </DialogTitle>
            <DialogDescription>
              Generates a 3-minute AI Fix-It coaching session and places it at the top of the recipients&apos; Up-Next plan.
            </DialogDescription>
          </DialogHeader>

          {interventionTarget && (
            <div className="space-y-4 pt-1 text-xs">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Target Objective</p>
                <p className="mt-0.5 font-bold text-ink">{interventionTarget.objectiveText}</p>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-bold text-slate-600">Who should receive this intervention?</Label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={interventionTarget.userIds.length === 0}
                    onClick={() => setAssignScope("learners")}
                    className={`rounded-xl border p-2.5 text-left transition disabled:opacity-40 ${
                      assignScope === "learners"
                        ? "border-brand bg-brand-soft/60 font-bold text-ink"
                        : "border-slate-200 bg-white text-slate-600"
                    }`}
                  >
                    Affected learners ({interventionTarget.userIds.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setAssignScope("cohort")}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      assignScope === "cohort"
                        ? "border-brand bg-brand-soft/60 font-bold text-ink"
                        : "border-slate-200 bg-white text-slate-600"
                    }`}
                  >
                    Class cohort / academy
                  </button>
                </div>
              </div>

              {assignScope === "cohort" && groups.length > 0 && (
                <div className="space-y-1">
                  <Label className="text-xs font-bold text-slate-600">Select Cohort</Label>
                  <select
                    value={assignGroupId}
                    onChange={(e) => setAssignGroupId(e.target.value)}
                    className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold"
                  >
                    <option value="">Entire Academy</option>
                    {groups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-600">Optional Due Date</Label>
                <Input
                  type="date"
                  value={assignDueAt}
                  onChange={(e) => setAssignDueAt(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setInterventionTarget(null)}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  disabled={deployingIntervention}
                  onClick={() => void handleDeployIntervention()}
                  className="rounded-xl bg-ink font-bold text-white hover:bg-ink-hover"
                >
                  {deployingIntervention ? (
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="mr-1.5 h-3.5 w-3.5 text-brand-electric" />
                  )}
                  Publish &amp; Assign
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
