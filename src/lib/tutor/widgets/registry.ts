import { z } from "zod";

// Interactive Teaching Board Widget Registry (Contract v4, Architecture §6.2).
// Pure module: no I/O, no "@/" imports, safe for node:test and browser bundles alike.

export const INTERACTIVE_WIDGET_KINDS = [
  "prompt_sandbox",
  "predict_output",
  "fix_the_bug",
  "editable_table",
  "homework_review",
] as const;

export type InteractiveWidgetKind = (typeof INTERACTIVE_WIDGET_KINDS)[number];

export function isInteractiveWidgetKind(kind: string): kind is InteractiveWidgetKind {
  return (INTERACTIVE_WIDGET_KINDS as readonly string[]).includes(kind);
}

// ---- 1. Prompt Sandbox ----

export const promptSandboxPayloadSchema = z.object({
  goal: z.string().min(1).max(600),
  context: z.string().max(1200).optional(),
  starterPrompt: z.string().max(1200).optional(),
  rubric: z
    .array(z.string().min(1).max(240))
    .min(1)
    .max(6)
    .default(["Clear role & task", "Concrete context", "Explicit output format"]),
  hint: z.string().max(300).optional(),
});

export type PromptSandboxPayload = z.infer<typeof promptSandboxPayloadSchema>;

// ---- 2. Predict Output ----

export const predictOutputPayloadSchema = z.object({
  code: z.string().min(1).max(2400),
  language: z.string().max(24).default("javascript"),
  prompt: z.string().max(300).default("What will this code print or return?"),
  hint: z.string().max(300).optional(),
});

export type PredictOutputPayload = z.infer<typeof predictOutputPayloadSchema>;

// ---- 3. Fix the Bug ----

export const fixTheBugPayloadSchema = z.object({
  buggyCode: z.string().min(1).max(2400),
  language: z.string().max(24).default("javascript"),
  goal: z.string().max(400).default("Fix the bug so the code produces the expected result."),
  expectedHint: z.string().max(300).optional(),
});

export type FixTheBugPayload = z.infer<typeof fixTheBugPayloadSchema>;

// ---- 4. Editable Table ----

export const editableTablePayloadSchema = z.object({
  headers: z.array(z.string().max(120)).min(1).max(6),
  rows: z.array(z.array(z.string().max(120)).min(1).max(6)).min(1).max(8),
  prompt: z.string().max(300).optional(),
  unit: z.string().max(24).optional(),
});

export type EditableTablePayload = z.infer<typeof editableTablePayloadSchema>;

export function isBlankTableCell(cell: string): boolean {
  const t = cell.trim();
  return t === "?" || /^_{2,}$/.test(t) || t.toLowerCase() === "[blank]";
}

export function countEditableTableBlanks(table: EditableTablePayload): number {
  let count = 0;
  for (const row of table.rows) {
    for (const cell of row) {
      if (isBlankTableCell(cell)) count++;
    }
  }
  return count;
}

// ---- 5. Camera Homework Review ----

export const homeworkReviewStepSchema = z.object({
  step: z.string().min(1).max(160),
  status: z.enum(["correct", "partial", "error", "hint"]),
  work: z.string().max(500).optional(),
  feedback: z.string().min(1).max(500),
});

export const homeworkReviewPayloadSchema = z.object({
  summary: z.string().max(400).optional(),
  steps: z.array(homeworkReviewStepSchema).min(1).max(10),
  nextAction: z.string().max(300).optional(),
});

export type HomeworkReviewStep = z.infer<typeof homeworkReviewStepSchema>;
export type HomeworkReviewPayload = z.infer<typeof homeworkReviewPayloadSchema>;

// ---- Unified parsed payload ----

export type ParsedWidget =
  | { kind: "prompt_sandbox"; data: PromptSandboxPayload }
  | { kind: "predict_output"; data: PredictOutputPayload }
  | { kind: "fix_the_bug"; data: FixTheBugPayload }
  | { kind: "editable_table"; data: EditableTablePayload }
  | { kind: "homework_review"; data: HomeworkReviewPayload };

export type BoardWidgetSource = {
  kind: string;
  title?: string;
  payload?: string;
  text?: string;
  items?: string[];
  rows?: string[][];
  language?: string;
};

function safeJsonParse(raw: string | undefined): unknown {
  if (!raw || !raw.trim()) return null;
  const trimmed = raw.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    // Strip markdown code fences if the model wrapped JSON inside `payload`.
    const unfenced = trimmed.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
    try {
      return JSON.parse(unfenced);
    } catch {
      return null;
    }
  }
}

/**
 * Parses a `show_board` event into a strongly typed interactive widget payload, falling back gracefully
 * to `text` / `items` / `rows` when the model omitted or partially formatted `payload`.
 */
export function parseBoardWidget(board: BoardWidgetSource): ParsedWidget | null {
  const json = safeJsonParse(board.payload);

  switch (board.kind) {
    case "prompt_sandbox": {
      if (json && typeof json === "object") {
        const parsed = promptSandboxPayloadSchema.safeParse(json);
        if (parsed.success) return { kind: "prompt_sandbox", data: parsed.data };
      }
      const goal = board.text?.trim() || board.title?.trim();
      if (!goal) return null;
      const rubric =
        board.items && board.items.length > 0
          ? board.items.slice(0, 6)
          : ["Clear role & task", "Relevant context", "Specific output constraints"];
      return {
        kind: "prompt_sandbox",
        data: { goal, rubric },
      };
    }

    case "predict_output": {
      if (json && typeof json === "object") {
        const parsed = predictOutputPayloadSchema.safeParse({
          language: board.language ?? "javascript",
          ...(json as Record<string, unknown>),
        });
        if (parsed.success) return { kind: "predict_output", data: parsed.data };
      }
      if (board.text && board.text.trim()) {
        return {
          kind: "predict_output",
          data: {
            code: board.text.trim(),
            language: board.language || "javascript",
            prompt: board.items?.[0] || "What will this code print or return?",
          },
        };
      }
      return null;
    }

    case "fix_the_bug": {
      if (json && typeof json === "object") {
        const rawObj = json as Record<string, unknown>;
        const candidate = {
          language: board.language ?? "javascript",
          buggyCode: typeof rawObj.buggyCode === "string" ? rawObj.buggyCode : rawObj.code,
          goal: rawObj.goal ?? rawObj.prompt,
          expectedHint: rawObj.expectedHint ?? rawObj.hint,
        };
        const parsed = fixTheBugPayloadSchema.safeParse(candidate);
        if (parsed.success) return { kind: "fix_the_bug", data: parsed.data };
      }
      if (board.text && board.text.trim()) {
        return {
          kind: "fix_the_bug",
          data: {
            buggyCode: board.text.trim(),
            language: board.language || "javascript",
            goal: board.items?.[0] || "Fix the bug so the code produces the expected result.",
          },
        };
      }
      return null;
    }

    case "editable_table": {
      if (json && typeof json === "object") {
        const parsed = editableTablePayloadSchema.safeParse(json);
        if (parsed.success) return { kind: "editable_table", data: parsed.data };
      }
      if (board.rows && board.rows.length >= 2) {
        const [headers, ...rows] = board.rows;
        const parsed = editableTablePayloadSchema.safeParse({
          headers,
          rows,
          prompt: board.text?.trim() || undefined,
        });
        if (parsed.success) return { kind: "editable_table", data: parsed.data };
      }
      return null;
    }

    case "homework_review": {
      if (json && typeof json === "object") {
        const parsed = homeworkReviewPayloadSchema.safeParse(json);
        if (parsed.success) return { kind: "homework_review", data: parsed.data };
      }
      if (board.items && board.items.length > 0) {
        return {
          kind: "homework_review",
          data: {
            summary: board.text?.trim() || undefined,
            steps: board.items.slice(0, 8).map((item, i) => ({
              step: `Step ${i + 1}`,
              status: "hint" as const,
              feedback: item,
            })),
          },
        };
      }
      return null;
    }

    default:
      return null;
  }
}

/**
 * Plain-text / low-bandwidth fallback summary for `lite` mode or compact card previews.
 */
export function widgetLiteFallback(widget: ParsedWidget): { heading: string; lines: string[] } {
  switch (widget.kind) {
    case "prompt_sandbox":
      return {
        heading: `Prompt Challenge: ${widget.data.goal}`,
        lines: widget.data.rubric.map((r) => `• Rubric: ${r}`),
      };
    case "predict_output":
      return {
        heading: widget.data.prompt,
        lines: [widget.data.code],
      };
    case "fix_the_bug":
      return {
        heading: widget.data.goal,
        lines: [widget.data.buggyCode],
      };
    case "editable_table":
      return {
        heading: widget.data.prompt ?? "Complete the missing table values (?)",
        lines: [
          widget.data.headers.join(" | "),
          ...widget.data.rows.map((r) => r.join(" | ")),
        ],
      };
    case "homework_review":
      return {
        heading: widget.data.summary ?? "Homework step-by-step feedback",
        lines: widget.data.steps.map((s) => `[${s.status.toUpperCase()}] ${s.step}: ${s.feedback}`),
      };
  }
}

// ---- Deterministic Server-Side Grading for Answerable Board Widgets ----

export type WidgetAnswerSpec =
  | { widgetKind: "predict_output"; expectedOutputs: string[] }
  | {
      widgetKind: "fix_the_bug";
      expectedOutputs: string[];
      mustContain?: string[];
      mustNotContain?: string[];
    }
  | { widgetKind: "editable_table"; cells: string[]; tolerance?: number };

function splitPipeAlternatives(raw: string): string[] {
  return raw
    .split("|")
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Parses the model's `widgetAnswer` string (JSON or plain string) into a `WidgetAnswerSpec`
 * held in `tutor_pending_checks`. Returns null if the widget kind is not deterministically gradable
 * or the key is empty.
 */
export function parseWidgetAnswerKey(boardKind: string, rawKey: string | undefined): WidgetAnswerSpec | null {
  if (!rawKey || !rawKey.trim()) return null;
  const parsed = safeJsonParse(rawKey);

  if (boardKind === "predict_output") {
    if (typeof parsed === "string" || typeof parsed === "number" || typeof parsed === "boolean") {
      return { widgetKind: "predict_output", expectedOutputs: [String(parsed)] };
    }
    if (Array.isArray(parsed) && parsed.every((x) => typeof x === "string" || typeof x === "number")) {
      const list = parsed.map((x) => String(x).trim()).filter(Boolean);
      return list.length > 0 ? { widgetKind: "predict_output", expectedOutputs: list } : null;
    }
    if (parsed && typeof parsed === "object") {
      const obj = parsed as Record<string, unknown>;
      const primary =
        typeof obj.expectedOutput === "string"
          ? obj.expectedOutput
          : typeof obj.expected === "string"
            ? obj.expected
            : typeof obj.output === "string"
              ? obj.output
              : null;
      const alts = Array.isArray(obj.alternatives)
        ? obj.alternatives.filter((x): x is string => typeof x === "string")
        : [];
      const all = [...(primary ? [primary] : []), ...alts].map((s) => s.trim()).filter(Boolean);
      if (all.length > 0) return { widgetKind: "predict_output", expectedOutputs: all };
    }
    const alts = splitPipeAlternatives(rawKey);
    return alts.length > 0 ? { widgetKind: "predict_output", expectedOutputs: alts } : null;
  }

  if (boardKind === "fix_the_bug") {
    if (typeof parsed === "string" || typeof parsed === "number") {
      return { widgetKind: "fix_the_bug", expectedOutputs: [String(parsed)] };
    }
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const obj = parsed as Record<string, unknown>;
      const expectedOutputs: string[] = [];
      if (typeof obj.expectedOutput === "string" && obj.expectedOutput.trim()) {
        expectedOutputs.push(obj.expectedOutput.trim());
      } else if (typeof obj.expected === "string" && obj.expected.trim()) {
        expectedOutputs.push(obj.expected.trim());
      }
      if (Array.isArray(obj.alternatives)) {
        for (const a of obj.alternatives) {
          if (typeof a === "string" && a.trim()) expectedOutputs.push(a.trim());
        }
      }
      const mustContain = Array.isArray(obj.mustContain)
        ? obj.mustContain.filter((x): x is string => typeof x === "string" && x.trim().length > 0)
        : undefined;
      const mustNotContain = Array.isArray(obj.mustNotContain)
        ? obj.mustNotContain.filter((x): x is string => typeof x === "string" && x.trim().length > 0)
        : undefined;
      if (expectedOutputs.length > 0 || (mustContain && mustContain.length > 0)) {
        return {
          widgetKind: "fix_the_bug",
          expectedOutputs,
          ...(mustContain?.length ? { mustContain } : {}),
          ...(mustNotContain?.length ? { mustNotContain } : {}),
        };
      }
    }
    const alts = splitPipeAlternatives(rawKey);
    return alts.length > 0 ? { widgetKind: "fix_the_bug", expectedOutputs: alts } : null;
  }

  if (boardKind === "editable_table") {
    if (Array.isArray(parsed)) {
      const cells = parsed.map((x) => String(x).trim()).filter(Boolean);
      return cells.length > 0 ? { widgetKind: "editable_table", cells } : null;
    }
    if (parsed && typeof parsed === "object") {
      const obj = parsed as Record<string, unknown>;
      const rawCells = Array.isArray(obj.cells) ? obj.cells : Array.isArray(obj.answers) ? obj.answers : null;
      if (rawCells) {
        const cells = rawCells.map((x) => String(x).trim()).filter(Boolean);
        const tolerance = typeof obj.tolerance === "number" && obj.tolerance >= 0 ? obj.tolerance : undefined;
        if (cells.length > 0) {
          return { widgetKind: "editable_table", cells, ...(tolerance !== undefined ? { tolerance } : {}) };
        }
      }
    }
    const cells = rawKey
      .split(/\s*[,;]\s*/)
      .map((s) => s.trim())
      .filter(Boolean);
    return cells.length > 0 ? { widgetKind: "editable_table", cells } : null;
  }

  return null;
}

function normalizeCodeOutput(raw: string): string {
  return raw
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .join("\n")
    .toLowerCase();
}

function parseSimpleNumber(raw: string): number | null {
  const cleaned = raw.replace(/[,$€£¥%\s]/g, "");
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

export function gradeWidgetSubmission(
  spec: WidgetAnswerSpec,
  value: unknown,
): { score: number; result: "correct" | "partial" | "misconception"; given: string; expected: string } | { error: string } {
  if (spec.widgetKind === "predict_output") {
    const rawStr = typeof value === "string" ? value : typeof value === "number" ? String(value) : null;
    if (rawStr === null || !rawStr.trim()) {
      return { error: "predict_output answer must be non-empty text" };
    }
    const normGiven = normalizeCodeOutput(rawStr);
    const matched = spec.expectedOutputs.some((exp) => normalizeCodeOutput(exp) === normGiven);
    return {
      score: matched ? 1 : 0,
      result: matched ? "correct" : "misconception",
      given: rawStr.trim().slice(0, 200),
      expected: spec.expectedOutputs[0] ?? "",
    };
  }

  if (spec.widgetKind === "fix_the_bug") {
    if (typeof value !== "string" || !value.trim()) {
      return { error: "fix_the_bug submission must be a string or JSON string" };
    }
    let submittedCode = "";
    let submittedOutput = value.trim();
    const parsed = safeJsonParse(value);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const obj = parsed as Record<string, unknown>;
      if (typeof obj.code === "string") submittedCode = obj.code;
      if (typeof obj.output === "string") submittedOutput = obj.output;
    }

    let checksTotal = 0;
    let checksPassed = 0;

    if (spec.expectedOutputs.length > 0) {
      checksTotal++;
      const normOut = normalizeCodeOutput(submittedOutput);
      if (spec.expectedOutputs.some((exp) => normalizeCodeOutput(exp) === normOut)) {
        checksPassed++;
      }
    }
    if (spec.mustContain && spec.mustContain.length > 0) {
      checksTotal++;
      const target = submittedCode || submittedOutput;
      if (spec.mustContain.every((token) => target.includes(token))) {
        checksPassed++;
      }
    }
    if (spec.mustNotContain && spec.mustNotContain.length > 0 && submittedCode) {
      checksTotal++;
      if (spec.mustNotContain.every((token) => !submittedCode.includes(token))) {
        checksPassed++;
      }
    }

    const score = checksTotal === 0 ? 0 : checksPassed / checksTotal;
    const result = score >= 1 ? "correct" : score >= 0.5 ? "partial" : "misconception";
    return {
      score,
      result,
      given: (submittedOutput || submittedCode).trim().slice(0, 200),
      expected: spec.expectedOutputs[0] ?? (spec.mustContain ? `code containing ${spec.mustContain.join(", ")}` : ""),
    };
  }

  if (spec.widgetKind === "editable_table") {
    const list: string[] = Array.isArray(value)
      ? value.map((v) => String(v).trim())
      : typeof value === "string" || typeof value === "number"
        ? String(value)
            .split(/\s*[,;|]\s*/)
            .map((s) => s.trim())
        : [];
    if (list.length === 0 || list.every((s) => !s)) {
      return { error: "editable_table value must provide cell values" };
    }

    let matched = 0;
    for (let i = 0; i < spec.cells.length; i++) {
      const expectedCell = spec.cells[i] ?? "";
      const givenCell = list[i] ?? "";
      if (!givenCell) continue;

      const alts = splitPipeAlternatives(expectedCell);
      const cellOk = alts.some((alt) => {
        const expNum = parseSimpleNumber(alt);
        const givNum = parseSimpleNumber(givenCell);
        if (expNum !== null && givNum !== null) {
          const tol = spec.tolerance ?? Math.max(1e-6, Math.abs(expNum) * 0.005);
          return Math.abs(expNum - givNum) <= tol;
        }
        return alt.trim().toLowerCase() === givenCell.trim().toLowerCase();
      });
      if (cellOk) matched++;
    }

    const score = spec.cells.length === 0 ? 0 : matched / spec.cells.length;
    const result = score >= 1 ? "correct" : score >= 0.5 ? "partial" : "misconception";
    return {
      score,
      result,
      given: list.slice(0, spec.cells.length).join(", "),
      expected: spec.cells.join(", "),
    };
  }

  return { error: "unsupported widget spec" };
}
