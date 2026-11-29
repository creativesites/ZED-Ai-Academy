import { test } from "node:test";
import assert from "node:assert/strict";
import { prepareAnswerableEvents } from "../runtime/interactions.ts";
import { parseLatexLines, splitMixedMathSegments } from "./latex-math.ts";
import {
  countEditableTableBlanks,
  gradeWidgetSubmission,
  parseBoardWidget,
  parseWidgetAnswerKey,
  widgetLiteFallback,
} from "./registry.ts";

test("parseBoardWidget parses JSON payloads and falls back cleanly to text/rows/items", () => {
  const promptWidget = parseBoardWidget({
    kind: "prompt_sandbox",
    payload: JSON.stringify({
      goal: "Draft a customer refund email prompt",
      rubric: ["Polite tone", "Mentions refund timeline"],
    }),
  });
  assert.equal(promptWidget?.kind, "prompt_sandbox");
  assert.equal(promptWidget?.data.rubric.length, 2);

  const tableFallback = parseBoardWidget({
    kind: "editable_table",
    rows: [
      ["Item", "Revenue", "Margin"],
      ["Maize bag", "K200", "?"],
    ],
  });
  assert.equal(tableFallback?.kind, "editable_table");
  if (tableFallback?.kind === "editable_table") {
    assert.equal(countEditableTableBlanks(tableFallback.data), 1);
    assert.match(widgetLiteFallback(tableFallback).heading, /Complete/);
  }
});

test("parseWidgetAnswerKey and gradeWidgetSubmission score predict_output, fix_the_bug, and editable_table", () => {
  const predSpec = parseWidgetAnswerKey("predict_output", '{"expectedOutput":"[2, 4, 6]"}');
  assert.ok(predSpec);
  const predGrade = gradeWidgetSubmission(predSpec, " [2, 4, 6] ");
  assert.ok(!("error" in predGrade));
  assert.equal(predGrade.result, "correct");

  const bugSpec = parseWidgetAnswerKey(
    "fix_the_bug",
    JSON.stringify({ expectedOutput: "15", mustContain: ["i < nums.length"] }),
  );
  assert.ok(bugSpec);
  const bugGrade = gradeWidgetSubmission(
    bugSpec,
    JSON.stringify({ code: "for (let i = 0; i < nums.length; i++) sum += nums[i];", output: "15" }),
  );
  assert.ok(!("error" in bugGrade));
  assert.equal(bugGrade.score, 1);

  const tableSpec = parseWidgetAnswerKey("editable_table", JSON.stringify({ cells: ["80", "40%"], tolerance: 0.5 }));
  assert.ok(tableSpec);
  const tableGrade = gradeWidgetSubmission(tableSpec, ["80", "40%"]);
  assert.ok(!("error" in tableGrade));
  assert.equal(tableGrade.result, "correct");
});

test("prepareAnswerableEvents attaches checkId to gradable show_board and strips widgetAnswer", () => {
  const prepared = prepareAnswerableEvents(
    [
      {
        type: "show_board",
        kind: "predict_output",
        title: "Loop trace",
        payload: '{"code":"console.log(3 * 4)"}',
        widgetAnswer: "12",
        objective: "obj-loops",
      },
      {
        type: "show_board",
        kind: "bullets",
        items: ["Plain visual board should not count as ungraded"],
      },
    ],
    2,
  );
  assert.equal(prepared.checks.length, 1);
  assert.equal(prepared.ungraded, 0);
  const clientBoard = prepared.client[0] as Record<string, unknown>;
  assert.equal(clientBoard.checkId, "t2-0");
  assert.equal("widgetAnswer" in clientBoard, false);
});

test("parseLatexLines and splitMixedMathSegments build structured MathML ASTs", () => {
  const astLines = parseLatexLines("$$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$$");
  assert.equal(astLines.length, 1);
  assert.equal(astLines[0]?.type, "row");

  const segments = splitMixedMathSegments("You wrote $2x + 4 = 10$, so $x = 3$.");
  assert.equal(segments.filter((s) => s.kind === "math").length, 2);
});
