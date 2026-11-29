"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FlaskConical,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PersonaEvalResult, SimulationLabSummary } from "@/lib/tutor/eval/judges";
import type { StoredEvalRunOverview } from "@/lib/tutor/eval/server";

export type SimulationLabFlowInput = {
  companyId: string;
  courseId?: string | null;
  lessonId?: string | null;
  scenarioId?: string | null;
  title: string;
  goal: string;
  skillPack: string;
  level?: string | null;
  maxMinutes: number;
  beats: ReadonlyArray<{ id: string; goal: string }>;
  targetItems: ReadonlyArray<{ text: string; pron?: string; meaning?: string }>;
  objectives?: ReadonlyArray<{ id: string; text: string }>;
  personaName?: string;
  personalityPrompt?: string;
  languages?: readonly string[];
};

function RubricBar({ label, score }: { label: string; score: number }) {
  const pct = Math.max(0, Math.min(100, Math.round((score / 4) * 100)));
  const tone =
    score >= 3.2
      ? "bg-emerald-500"
      : score >= 2.5
        ? "bg-amber-500"
        : "bg-rose-500";
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-medium text-slate-600">{label}</span>
        <span className="font-bold tabular-nums text-ink">{score.toFixed(1)} / 4.0</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div className={`h-full rounded-full transition-all ${tone}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function SimulationLabPanel({
  flow,
  onGateEvaluated,
}: {
  flow: SimulationLabFlowInput;
  onGateEvaluated?: (info: { passedGate: boolean; evalRunId: string | null }) => void;
}) {
  const [running, setRunning] = useState(false);
  const [turnsPerPersona, setTurnsPerPersona] = useState<3 | 4>(3);
  const [summary, setSummary] = useState<SimulationLabSummary | null>(null);
  const [previousRuns, setPreviousRuns] = useState<StoredEvalRunOverview[]>([]);
  const [expandedPersona, setExpandedPersona] = useState<string | null>(null);

  useEffect(() => {
    if (!flow.scenarioId || !flow.companyId) return;
    let active = true;
    const qs = new URLSearchParams({
      companyId: flow.companyId,
      scenarioId: flow.scenarioId,
    });
    fetch(`/api/ai/teacher/eval?${qs.toString()}`, {
      credentials: "same-origin",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((raw) => {
        if (!active || !raw) return;
        const body = raw as {
          available?: boolean;
          runs?: StoredEvalRunOverview[];
        };
        const runs = Array.isArray(body.runs) ? body.runs : [];
        setPreviousRuns(runs);
        if (runs.length > 0) {
          const latest = runs[0];
          const hydrated: SimulationLabSummary = {
            runId: latest.id,
            passedGate: latest.passedGate,
            overallScore: latest.overallScore,
            overallPct: latest.overallPct,
            rubricSummary: latest.rubricSummary,
            criticalFailures: latest.criticalFailures,
            results: latest.results ?? [],
          };
          setSummary((prev) => prev ?? hydrated);
          onGateEvaluated?.({ passedGate: latest.passedGate, evalRunId: latest.passedGate ? latest.id : null });
        }
      })
      .catch(() => {
        // Best-effort history fetch
      });
    return () => {
      active = false;
    };
  }, [flow.companyId, flow.scenarioId, onGateEvaluated]);

  async function handleRunLab() {
    if (flow.title.trim().length < 2 || flow.goal.trim().length < 5) {
      toast.error("Enter a flow title and learner goal before running Simulation Lab.");
      return;
    }
    setRunning(true);
    try {
      const res = await fetch("/api/ai/teacher/eval", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          companyId: flow.companyId,
          courseId: flow.courseId ?? null,
          lessonId: flow.lessonId ?? null,
          scenarioId: flow.scenarioId ?? null,
          turnsPerPersona,
          title: flow.title.trim(),
          goal: flow.goal.trim(),
          skillPack: flow.skillPack,
          level: flow.level ?? null,
          maxMinutes: flow.maxMinutes,
          beats: flow.beats,
          targetItems: flow.targetItems,
          objectives: flow.objectives,
          personaName: flow.personaName,
          personalityPrompt: flow.personalityPrompt,
          languages: flow.languages,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        summary?: SimulationLabSummary;
        error?: string;
      } | null;
      if (!res.ok || !data?.summary) {
        throw new Error(data?.error ?? "Simulation Lab run failed");
      }
      setSummary(data.summary);
      const passedId = data.summary.passedGate ? (data.summary.runId ?? `local-${Date.now()}`) : null;
      onGateEvaluated?.({ passedGate: data.summary.passedGate, evalRunId: passedId });
      if (data.summary.passedGate) {
        toast.success(`Simulation Lab passed (${data.summary.overallScore.toFixed(1)}/4.0)! Ready to publish.`);
      } else {
        toast.warning("Simulation Lab flagged items to review before publishing.");
      }
      if (data.summary.runId) {
        const freshEntry: StoredEvalRunOverview = {
          id: data.summary.runId,
          scenarioId: flow.scenarioId ?? null,
          scenarioVersion: null,
          flowTitle: flow.title.trim(),
          model: "gemini",
          judgeModel: "gemini",
          turnsPerPersona,
          passedGate: data.summary.passedGate,
          overallScore: data.summary.overallScore,
          overallPct: data.summary.overallPct,
          rubricSummary: data.summary.rubricSummary,
          criticalFailures: data.summary.criticalFailures,
          createdAt: new Date().toISOString(),
          results: data.summary.results,
        };
        setPreviousRuns((prev) => [freshEntry, ...prev.filter((r) => r.id !== freshEntry.id)].slice(0, 5));
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not run Simulation Lab");
    } finally {
      setRunning(false);
    }
  }

  const prevDelta =
    summary && previousRuns.length >= 2
      ? Math.round((summary.overallScore - previousRuns[1].overallScore) * 100) / 100
      : null;

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <FlaskConical className="h-4 w-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-ink">Simulation Lab · Multi-Turn QA</h4>
            <p className="text-[11px] text-slate-500">
              Simulates 5 realistic student personas across multiple turns &amp; grades teaching quality.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={turnsPerPersona}
            onChange={(e) => setTurnsPerPersona(Number(e.target.value) === 4 ? 4 : 3)}
            disabled={running}
            aria-label="Turns per simulated persona"
            className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-semibold text-slate-700"
          >
            <option value={3}>3 turns / persona</option>
            <option value={4}>4 turns / persona</option>
          </select>
          <Button
            type="button"
            size="sm"
            disabled={running}
            onClick={() => void handleRunLab()}
            className="h-8 rounded-xl bg-ink px-3 text-xs font-bold text-white hover:bg-ink-hover"
          >
            {running ? (
              <>
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                Simulating…
              </>
            ) : (
              <>
                <ShieldCheck className="mr-1.5 h-3.5 w-3.5 text-emerald-400" />
                {summary ? "Re-run Lab" : "Run Simulation Lab"}
              </>
            )}
          </Button>
        </div>
      </div>

      {summary && (
        <div className="space-y-3 pt-1">
          {/* Gate verdict + 4 rubric bars */}
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {summary.passedGate ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                )}
                <span className="text-xs font-bold text-ink">
                  {summary.passedGate ? "Publish Gate Passed" : "Needs Educator Review"}
                </span>
                {prevDelta !== null && prevDelta !== 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      prevDelta > 0 ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                    }`}
                  >
                    {prevDelta > 0 ? `+${prevDelta}` : prevDelta} vs prev run
                  </span>
                )}
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                  summary.passedGate ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                }`}
              >
                {summary.overallScore.toFixed(2)} / 4.0 ({summary.overallPct}%)
              </span>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              <RubricBar label="Factual grounding" score={summary.rubricSummary.factualGrounding} />
              <RubricBar label="Scaffolding & board" score={summary.rubricSummary.scaffoldingQuality} />
              <RubricBar label="Diagnostic precision" score={summary.rubricSummary.diagnosticPrecision} />
              <RubricBar label="Tone & conciseness" score={summary.rubricSummary.toneSuitability} />
            </div>

            {summary.criticalFailures.length > 0 && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-[11px] text-rose-800 space-y-1">
                <p className="font-bold">Critical guardrails to fix:</p>
                <ul className="list-disc pl-4 space-y-0.5">
                  {summary.criticalFailures.map((fail, idx) => (
                    <li key={idx}>{fail}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Per-persona cards with expandable multi-turn transcripts */}
          {summary.results.length > 0 && (
            <div className="space-y-2">
              {summary.results.map((res: PersonaEvalResult) => {
                const isOpen = expandedPersona === res.personaId;
                const flaggedSet = new Set(res.flaggedTurns.map((f) => f.turnIdx));
                return (
                  <div
                    key={res.personaId}
                    className="overflow-hidden rounded-xl border border-slate-200 bg-white text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedPersona(isOpen ? null : res.personaId)}
                      className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left hover:bg-slate-50"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        {res.passed ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        ) : (
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                        )}
                        <span className="font-bold text-ink">{res.personaLabel}</span>
                        <span className="truncate text-[11px] text-slate-500">{res.rubric.rationale}</span>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {res.flaggedTurns.length > 0 && (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                            {res.flaggedTurns.length} flagged
                          </span>
                        )}
                        <span className="font-bold tabular-nums text-slate-700">
                          {res.rubricScore.toFixed(1)}/4
                        </span>
                        {isOpen ? (
                          <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                        )}
                      </div>
                    </button>

                    {isOpen && (
                      <div className="border-t border-slate-100 bg-slate-50/60 p-3 space-y-2.5">
                        <div className="flex flex-wrap gap-1.5">
                          {res.deterministic.map((chk) => (
                            <span
                              key={chk.id}
                              title={chk.note}
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                                chk.passed
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                  : "border-amber-200 bg-amber-50 text-amber-800"
                              }`}
                            >
                              {chk.passed ? "✓" : "!"} {chk.label}
                            </span>
                          ))}
                        </div>

                        <div className="space-y-2">
                          {res.transcript.map((turn) => {
                            const flagged = flaggedSet.has(turn.turnIdx);
                            const flagNote = res.flaggedTurns.find((f) => f.turnIdx === turn.turnIdx)?.reason;
                            return (
                              <div
                                key={turn.turnIdx}
                                className={`rounded-lg border p-2.5 text-[11px] space-y-1 ${
                                  flagged
                                    ? "border-amber-300 bg-amber-50/70"
                                    : "border-slate-200/80 bg-white"
                                }`}
                              >
                                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                  <span>
                                    {turn.turnIdx === 0 ? "Turn 0 · Opening" : `Turn ${turn.turnIdx}`}
                                    {turn.policyMove ? ` · Policy: ${turn.policyMove}` : ""}
                                  </span>
                                  <span>{turn.eventTypes.join(", ")}</span>
                                </div>
                                {turn.learnerText && (
                                  <p className="font-medium text-slate-700">
                                    <span className="font-bold text-brand-text">Student:</span> {turn.learnerText}
                                  </p>
                                )}
                                <p className="text-slate-600">
                                  <span className="font-bold text-ink">Teacher:</span>{" "}
                                  {turn.teacherText || "(no spoken text)"}
                                </p>
                                {flagNote && (
                                  <p className="pt-0.5 text-[10px] font-semibold text-amber-800">
                                    Flagged: {flagNote}
                                  </p>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
