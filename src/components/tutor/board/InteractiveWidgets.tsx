"use client";

import { useState } from "react";
import {
  AlertCircle,
  Bug,
  Camera,
  CheckCircle2,
  HelpCircle,
  Loader2,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  Table2,
  Terminal,
} from "lucide-react";
import { tokenizeCodeLine, type CodeTokenKind } from "@/lib/tutor/board-visuals";
import { executeSandboxedJavaScript, type SandboxRunResult } from "@/lib/tutor/widgets/code-sandbox";
import {
  isBlankTableCell,
  widgetLiteFallback,
  type EditableTablePayload,
  type FixTheBugPayload,
  type HomeworkReviewPayload,
  type ParsedWidget,
  type PredictOutputPayload,
  type PromptSandboxPayload,
} from "@/lib/tutor/widgets/registry";
import { MathProse } from "./KaTeXEquation";

const CODE_TOKEN_CLASS: Record<CodeTokenKind, string> = {
  plain: "text-slate-100",
  keyword: "font-semibold text-sky-300",
  string: "text-emerald-300",
  comment: "italic text-slate-400",
  number: "text-amber-300",
};

export type WidgetSubmitHandler = (
  checkId: string | undefined,
  value: string | string[],
  summaryText: string,
) => void;

export function InteractiveBoardWidget({
  widget,
  checkId,
  sessionId,
  courseId,
  lite,
  disabled,
  onInteract,
  onAnswerWidget,
}: {
  widget: ParsedWidget;
  checkId?: string;
  sessionId?: string | null;
  courseId?: string | null;
  lite: boolean;
  disabled: boolean;
  onInteract?: (prompt: string) => void;
  onAnswerWidget?: WidgetSubmitHandler;
}) {
  if (lite && widget.kind !== "homework_review") {
    const fallback = widgetLiteFallback(widget);
    return (
      <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-xs text-[var(--ink)]">
        <p className="font-bold">{fallback.heading}</p>
        <pre className="whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-slate-700">
          {fallback.lines.join("\n")}
        </pre>
      </div>
    );
  }

  switch (widget.kind) {
    case "prompt_sandbox":
      return (
        <PromptSandboxWidgetView
          data={widget.data}
          sessionId={sessionId}
          courseId={courseId}
          disabled={disabled}
          onInteract={onInteract}
        />
      );
    case "predict_output":
      return (
        <PredictOutputWidgetView
          data={widget.data}
          checkId={checkId}
          disabled={disabled}
          onInteract={onInteract}
          onAnswerWidget={onAnswerWidget}
        />
      );
    case "fix_the_bug":
      return (
        <FixTheBugWidgetView
          data={widget.data}
          checkId={checkId}
          disabled={disabled}
          onInteract={onInteract}
          onAnswerWidget={onAnswerWidget}
        />
      );
    case "editable_table":
      return (
        <EditableTableWidgetView
          data={widget.data}
          checkId={checkId}
          disabled={disabled}
          onInteract={onInteract}
          onAnswerWidget={onAnswerWidget}
        />
      );
    case "homework_review":
      return (
        <HomeworkReviewWidgetView
          data={widget.data}
          disabled={disabled}
          onInteract={onInteract}
        />
      );
  }
}

// ---- 1. Prompt Sandbox ----

type PromptEvalResponse = {
  scorePct: number;
  result: "correct" | "partial" | "misconception";
  sampleOutput: string;
  strengths: string[];
  improvements: string[];
};

function PromptSandboxWidgetView({
  data,
  sessionId,
  courseId,
  disabled,
  onInteract,
}: {
  data: PromptSandboxPayload;
  sessionId?: string | null;
  courseId?: string | null;
  disabled: boolean;
  onInteract?: (prompt: string) => void;
}) {
  const [draft, setDraft] = useState(data.starterPrompt ?? "");
  const [grading, setGrading] = useState(false);
  const [evalResult, setEvalResult] = useState<PromptEvalResponse | null>(null);
  const [evalError, setEvalError] = useState<string | null>(null);

  const handleGrade = async () => {
    const trimmed = draft.trim();
    if (trimmed.length < 3 || grading) return;
    setGrading(true);
    setEvalError(null);
    try {
      const res = await fetch("/api/tutor/board/grade-prompt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          ...(sessionId ? { sessionId } : {}),
          ...(courseId ? { courseId } : {}),
          goal: data.goal,
          ...(data.context ? { context: data.context } : {}),
          rubric: data.rubric,
          learnerPrompt: trimmed,
        }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        setEvalError(body.error ?? "Could not test prompt right now. You can still send it to your teacher.");
        return;
      }
      const graded = (await res.json()) as PromptEvalResponse;
      setEvalResult(graded);
    } catch {
      setEvalError("Network error while testing prompt.");
    } finally {
      setGrading(false);
    }
  };

  return (
    <div className="space-y-3 rounded-xl border border-indigo-200/80 bg-indigo-50/40 p-3">
      <div className="space-y-1">
        <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-indigo-800">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Live Prompt Sandbox
        </div>
        <p className="text-xs font-semibold leading-snug text-[var(--ink)] sm:text-sm">{data.goal}</p>
        {data.context && <p className="text-xs leading-relaxed text-slate-600">{data.context}</p>}
      </div>

      <div className="flex flex-wrap gap-1.5" aria-label="Prompt rubric criteria">
        {data.rubric.map((criterion, i) => (
          <span
            key={i}
            className="rounded-full border border-indigo-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-indigo-900"
          >
            ✓ {criterion}
          </span>
        ))}
      </div>

      <label className="block space-y-1">
        <span className="sr-only">Write your prompt</span>
        <textarea
          rows={3}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          disabled={disabled || grading}
          placeholder={data.hint ?? "Write your AI prompt here (include role, context, and output format)..."}
          className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs leading-relaxed text-[var(--ink)] shadow-xs focus:border-brand focus:outline-none sm:text-sm"
        />
      </label>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void handleGrade()}
          disabled={disabled || grading || draft.trim().length < 3}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-700 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-indigo-800 disabled:opacity-50"
        >
          {grading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
          {grading ? "Testing prompt…" : evalResult ? "Re-test prompt" : "Test & Grade Prompt"}
        </button>

        {onInteract && draft.trim().length >= 3 && (
          <button
            type="button"
            disabled={disabled || grading}
            onClick={() => {
              const scoreNote = evalResult ? ` (Sandbox score: ${evalResult.scorePct}%)` : "";
              onInteract(`Here is my prompt${scoreNote}:\n"${draft.trim()}"`);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-[var(--ink)] transition hover:bg-slate-50 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            Send to teacher
          </button>
        )}
      </div>

      {evalError && <p className="text-xs font-medium text-rose-700">{evalError}</p>}

      {evalResult && (
        <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-slate-700">Rubric Score</span>
            <span
              className={`rounded-full px-2.5 py-0.5 font-extrabold ${
                evalResult.result === "correct"
                  ? "bg-emerald-100 text-emerald-800"
                  : evalResult.result === "partial"
                    ? "bg-amber-100 text-amber-900"
                    : "bg-rose-100 text-rose-800"
              }`}
            >
              {evalResult.scorePct}% ·{" "}
              {evalResult.result === "correct"
                ? "Strong prompt"
                : evalResult.result === "partial"
                  ? "Getting closer"
                  : "Needs refinement"}
            </span>
          </div>

          <div className="rounded-lg bg-slate-50 p-2.5 text-slate-700">
            <p className="mb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
              Simulated AI Output
            </p>
            <p className="whitespace-pre-wrap leading-relaxed">{evalResult.sampleOutput}</p>
          </div>

          {evalResult.strengths.length > 0 && (
            <ul className="space-y-0.5 text-emerald-800">
              {evalResult.strengths.map((s, idx) => (
                <li key={idx}>✓ {s}</li>
              ))}
            </ul>
          )}

          {evalResult.improvements.length > 0 && (
            <ul className="space-y-0.5 text-amber-900">
              {evalResult.improvements.map((imp, idx) => (
                <li key={idx}>→ Tighten: {imp}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

// ---- 2. Predict Output ----

function PredictOutputWidgetView({
  data,
  checkId,
  disabled,
  onInteract,
  onAnswerWidget,
}: {
  data: PredictOutputPayload;
  checkId?: string;
  disabled: boolean;
  onInteract?: (prompt: string) => void;
  onAnswerWidget?: WidgetSubmitHandler;
}) {
  const [prediction, setPrediction] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [sandboxRun, setSandboxRun] = useState<SandboxRunResult | null>(null);
  const isJs = /^(js|javascript|ts|typescript)$/i.test(data.language);

  const submitPrediction = () => {
    const val = prediction.trim();
    if (!val || disabled || submitted) return;
    setSubmitted(true);
    const summary = `My predicted output: ${val}`;
    if (onAnswerWidget) {
      onAnswerWidget(checkId, val, summary);
    } else {
      onInteract?.(summary);
    }
  };

  const handleRunVerify = async () => {
    const res = await executeSandboxedJavaScript(data.code);
    setSandboxRun(res);
  };

  return (
    <div className="space-y-2.5">
      <p className="text-xs font-semibold text-[var(--ink)] sm:text-sm">{data.prompt}</p>

      <div className="overflow-hidden rounded-xl bg-[#0f172a]">
        <div className="flex items-center justify-between border-b border-slate-800 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          <span className="inline-flex items-center gap-1">
            <Terminal className="h-3 w-3" aria-hidden="true" />
            {data.language}
          </span>
          <span>Predict output</span>
        </div>
        <pre className="overflow-x-auto p-3 font-mono text-xs leading-relaxed text-slate-100">
          {data.code.split("\n").map((line, i) => (
            <div key={i} className="flex gap-2.5">
              <span className="w-4 shrink-0 select-none text-right text-[10px] text-slate-500">{i + 1}</span>
              <code>
                {tokenizeCodeLine(line).map((tok, ti) => (
                  <span key={ti} className={CODE_TOKEN_CLASS[tok.kind]}>
                    {tok.text}
                  </span>
                ))}
              </code>
            </div>
          ))}
        </pre>
      </div>

      {data.hint && <p className="text-[11px] text-slate-500">Hint: {data.hint}</p>}

      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={prediction}
          onChange={(e) => setPrediction(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              submitPrediction();
            }
          }}
          disabled={disabled || submitted}
          placeholder="Exact output (e.g. 42 or [1, 2, 3])"
          aria-label="Predicted output"
          className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-[var(--ink)] focus:border-brand focus:outline-none disabled:bg-slate-50 sm:text-sm"
        />
        <button
          type="button"
          onClick={submitPrediction}
          disabled={disabled || submitted || !prediction.trim()}
          className="rounded-xl bg-brand px-3.5 py-2 text-xs font-bold text-white transition hover:bg-brand-hover disabled:opacity-50"
        >
          {submitted ? "Submitted" : "Check prediction"}
        </button>
      </div>

      {submitted && isJs && !sandboxRun && (
        <button
          type="button"
          onClick={() => void handleRunVerify()}
          className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-text hover:underline"
        >
          <Play className="h-3 w-3" /> Run snippet in sandbox to verify
        </button>
      )}

      {sandboxRun && (
        <div className="rounded-xl bg-slate-900 px-3 py-2 font-mono text-xs text-emerald-300">
          <span className="text-[10px] uppercase tracking-wider text-slate-400">Sandbox console: </span>
          {sandboxRun.error ? (
            <span className="text-rose-300">{sandboxRun.error}</span>
          ) : (
            <span>{sandboxRun.output || "(no output)"}</span>
          )}
        </div>
      )}
    </div>
  );
}

// ---- 3. Fix the Bug ----

function FixTheBugWidgetView({
  data,
  checkId,
  disabled,
  onInteract,
  onAnswerWidget,
}: {
  data: FixTheBugPayload;
  checkId?: string;
  disabled: boolean;
  onInteract?: (prompt: string) => void;
  onAnswerWidget?: WidgetSubmitHandler;
}) {
  const [code, setCode] = useState(data.buggyCode);
  const [running, setRunning] = useState(false);
  const [runResult, setRunResult] = useState<SandboxRunResult | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const canRunLocally = /^(js|javascript)$/i.test(data.language);

  const handleRun = async () => {
    if (!canRunLocally || running) return;
    setRunning(true);
    try {
      const res = await executeSandboxedJavaScript(code);
      setRunResult(res);
    } finally {
      setRunning(false);
    }
  };

  const handleSubmit = async () => {
    if (disabled || submitted || !code.trim()) return;
    let latestOutput = runResult?.output ?? "";
    if (canRunLocally && !runResult) {
      setRunning(true);
      const res = await executeSandboxedJavaScript(code);
      setRunResult(res);
      latestOutput = res.output;
      setRunning(false);
    }
    setSubmitted(true);
    const compactOut = latestOutput.slice(0, 120);
    const compactCode = code.trim().slice(0, 240);
    const serialized = JSON.stringify({ code: compactCode, output: compactOut });
    const summary = latestOutput
      ? `Here is my fixed code (output: ${latestOutput}):\n\`\`\`${data.language}\n${code.trim()}\n\`\`\``
      : `Here is my fixed code:\n\`\`\`${data.language}\n${code.trim()}\n\`\`\``;
    if (onAnswerWidget) {
      onAnswerWidget(checkId, serialized, summary);
    } else {
      onInteract?.(summary);
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-start justify-between gap-2">
        <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)] sm:text-sm">
          <Bug className="h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
          <span>{data.goal}</span>
        </p>
        <button
          type="button"
          disabled={disabled || submitted || code === data.buggyCode}
          onClick={() => {
            setCode(data.buggyCode);
            setRunResult(null);
          }}
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-40"
        >
          <RotateCcw className="h-3 w-3" />
          Reset
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0f172a]">
        <div className="flex items-center justify-between border-b border-slate-800 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          <span>{data.language} · editable</span>
          {runResult && <span>{runResult.durationMs}ms</span>}
        </div>
        <textarea
          rows={Math.min(10, Math.max(4, code.split("\n").length + 1))}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          disabled={disabled || submitted}
          spellCheck={false}
          aria-label="Edit code to fix the bug"
          className="w-full resize-y bg-[#0f172a] p-3 font-mono text-xs leading-relaxed text-slate-100 focus:outline-none sm:text-[13px]"
        />
      </div>

      {data.expectedHint && <p className="text-[11px] text-slate-500">Expected: {data.expectedHint}</p>}

      {runResult && (
        <div
          role="status"
          className={`rounded-xl px-3 py-2 font-mono text-xs ${
            runResult.ok
              ? "border border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border border-rose-200 bg-rose-50 text-rose-900"
          }`}
        >
          <p className="text-[10px] font-extrabold uppercase tracking-wider opacity-75">
            {runResult.ok ? "Sandbox Output" : runResult.timedOut ? "Sandbox Timeout" : "Runtime Error"}
          </p>
          <pre className="mt-0.5 whitespace-pre-wrap">
            {runResult.ok ? runResult.output || "(ran cleanly with no console output)" : runResult.error}
          </pre>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {canRunLocally && (
          <button
            type="button"
            onClick={() => void handleRun()}
            disabled={disabled || running || submitted}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-[var(--ink)] transition hover:bg-slate-50 disabled:opacity-50"
          >
            {running ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5 text-emerald-600" />}
            Run in Sandbox
          </button>
        )}

        <button
          type="button"
          onClick={() => void handleSubmit()}
          disabled={disabled || running || submitted || !code.trim()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-brand-hover disabled:opacity-50"
        >
          <Send className="h-3.5 w-3.5" />
          {submitted ? "Fix submitted" : "Submit fix"}
        </button>
      </div>
    </div>
  );
}

// ---- 4. Editable Table ----

function EditableTableWidgetView({
  data,
  checkId,
  disabled,
  onInteract,
  onAnswerWidget,
}: {
  data: EditableTablePayload;
  checkId?: string;
  disabled: boolean;
  onInteract?: (prompt: string) => void;
  onAnswerWidget?: WidgetSubmitHandler;
}) {
  const blankCoords: Array<{ r: number; c: number; label: string }> = [];
  data.rows.forEach((row, r) => {
    row.forEach((cell, c) => {
      if (isBlankTableCell(cell)) {
        const rowName = row[0] && !isBlankTableCell(row[0]) ? row[0] : `Row ${r + 1}`;
        const colName = data.headers[c] ?? `Column ${c + 1}`;
        blankCoords.push({ r, c, label: `${rowName} — ${colName}` });
      }
    });
  });

  const [values, setValues] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const orderedValues = blankCoords.map(({ r, c }) => (values[`${r}:${c}`] ?? "").trim());
  const allFilled = blankCoords.length > 0 && orderedValues.every((v) => v.length > 0);

  const handleSubmit = () => {
    if (!allFilled || disabled || submitted) return;
    setSubmitted(true);
    const pairs = blankCoords.map((coord, idx) => `${coord.label} = ${orderedValues[idx]}${data.unit ? ` ${data.unit}` : ""}`);
    const summary = `My table answers: ${pairs.join("; ")}`;
    if (onAnswerWidget) {
      onAnswerWidget(checkId, orderedValues, summary);
    } else {
      onInteract?.(summary);
    }
  };

  return (
    <div className="space-y-2.5">
      {data.prompt && (
        <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)] sm:text-sm">
          <Table2 className="h-4 w-4 shrink-0 text-brand-text" aria-hidden="true" />
          <span>{data.prompt}</span>
        </p>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full border-collapse text-left text-xs text-[var(--ink)] sm:text-sm">
          <thead className="bg-slate-50">
            <tr>
              {data.headers.map((h, i) => (
                <th key={i} scope="col" className="border-b border-slate-200 px-2.5 py-2 font-bold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row, r) => (
              <tr key={r} className="border-b border-slate-100 last:border-b-0">
                {row.map((cell, c) => {
                  const isBlank = isBlankTableCell(cell);
                  const key = `${r}:${c}`;
                  if (!isBlank) {
                    return (
                      <td key={c} className="px-2.5 py-2">
                        {cell}
                      </td>
                    );
                  }
                  const rowLabel = row[0] && !isBlankTableCell(row[0]) ? row[0] : `Row ${r + 1}`;
                  const colLabel = data.headers[c] ?? `Column ${c + 1}`;
                  return (
                    <td key={c} className="px-2 py-1.5">
                      <div className="inline-flex items-center gap-1">
                        <input
                          type="text"
                          value={values[key] ?? ""}
                          onChange={(e) => setValues((prev) => ({ ...prev, [key]: e.target.value }))}
                          disabled={disabled || submitted}
                          placeholder="?"
                          aria-label={`${rowLabel} ${colLabel}`}
                          className="w-24 rounded-lg border border-brand/50 bg-brand-tint/30 px-2 py-1 font-mono text-xs font-bold text-[var(--ink)] focus:border-brand focus:bg-white focus:outline-none disabled:opacity-60"
                        />
                        {data.unit && <span className="text-[11px] text-slate-500">{data.unit}</span>}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {blankCoords.length > 0 && (
        <button
          type="button"
          onClick={handleSubmit}
          disabled={disabled || submitted || !allFilled}
          className="rounded-xl bg-brand px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-brand-hover disabled:opacity-50"
        >
          {submitted ? "Checked" : "Check table values"}
        </button>
      )}
    </div>
  );
}

// ---- 5. Camera Homework Review ----

const STEP_STYLE = {
  correct: {
    border: "border-emerald-200 bg-emerald-50/60",
    badge: "bg-emerald-100 text-emerald-800",
    label: "Correct",
    Icon: CheckCircle2,
  },
  partial: {
    border: "border-amber-200 bg-amber-50/60",
    badge: "bg-amber-100 text-amber-900",
    label: "Check this",
    Icon: HelpCircle,
  },
  error: {
    border: "border-rose-200 bg-rose-50/60",
    badge: "bg-rose-100 text-rose-800",
    label: "Needs fix",
    Icon: AlertCircle,
  },
  hint: {
    border: "border-sky-200 bg-sky-50/60",
    badge: "bg-sky-100 text-sky-800",
    label: "Next step",
    Icon: Sparkles,
  },
} as const;

function HomeworkReviewWidgetView({
  data,
  disabled,
  onInteract,
}: {
  data: HomeworkReviewPayload;
  disabled: boolean;
  onInteract?: (prompt: string) => void;
}) {
  const firstErrorStep = data.steps.find((s) => s.status === "error" || s.status === "partial");

  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
        <Camera className="h-3.5 w-3.5 text-brand-text" aria-hidden="true" />
        Step-by-Step Work Review
      </div>

      {data.summary && (
        <p className="text-xs font-medium leading-relaxed text-[var(--ink)] sm:text-sm">
          <MathProse text={data.summary} />
        </p>
      )}

      <div className="space-y-2">
        {data.steps.map((s, idx) => {
          const st = STEP_STYLE[s.status];
          const Icon = st.Icon;
          return (
            <div key={idx} className={`space-y-1 rounded-xl border p-2.5 text-xs ${st.border}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-bold text-[var(--ink)]">
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {s.step}
                </span>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${st.badge}`}>
                  {st.label}
                </span>
              </div>
              {s.work && (
                <div className="rounded-lg bg-white/85 px-2.5 py-1.5 font-mono text-[11px] text-slate-800">
                  <MathProse text={s.work} />
                </div>
              )}
              <p className="leading-relaxed text-slate-700">
                <MathProse text={s.feedback} />
              </p>
            </div>
          );
        })}
      </div>

      {data.nextAction && (
        <p className="rounded-lg bg-brand-tint/60 px-3 py-2 text-xs font-semibold text-brand-hover">
          Next: <MathProse text={data.nextAction} />
        </p>
      )}

      {onInteract && firstErrorStep && (
        <button
          type="button"
          disabled={disabled}
          onClick={() =>
            onInteract(`Can we work through "${firstErrorStep.step}" together so I can fix my mistake?`)
          }
          className="rounded-full border border-slate-300 bg-white px-3 py-1 text-[11px] font-bold text-[var(--ink)] transition hover:bg-slate-50 disabled:opacity-50"
        >
          Work through {firstErrorStep.step} together →
        </button>
      )}
    </div>
  );
}
