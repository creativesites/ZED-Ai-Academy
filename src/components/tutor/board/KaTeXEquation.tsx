"use client";

import { createElement, useMemo, type ReactNode } from "react";
import {
  parseLatexLines,
  splitMixedMathSegments,
  type MathNode,
} from "@/lib/tutor/widgets/latex-math";
import { formatEquationDisplay } from "@/lib/tutor/board-visuals";

// Native W3C MathML renderer for LaTeX equations on TeachingBoard and HomeworkReview.
// Uses React.createElement for MathML tags (<math>, <mfrac>, <msqrt>, <msubsup>, etc.) so TypeScript
// JSX IntrinsicElements stays strict with zero `dangerouslySetInnerHTML` XSS surface.

const MATHML_NS = "http://www.w3.org/1998/Math/MathML";

function mathEl(tag: string, props: Record<string, unknown> | null, ...children: ReactNode[]): ReactNode {
  return createElement(tag, props, ...children);
}

function renderMathNode(node: MathNode, key: string | number): ReactNode {
  switch (node.type) {
    case "row":
      return mathEl(
        "mrow",
        { key },
        ...node.children.map((child, idx) => renderMathNode(child, idx)),
      );
    case "ident":
      return mathEl(
        "mi",
        {
          key,
          ...(node.variant === "normal"
            ? { mathvariant: "normal" }
            : node.variant === "bold"
              ? { mathvariant: "bold" }
              : {}),
        },
        node.value,
      );
    case "num":
      return mathEl("mn", { key }, node.value);
    case "op":
      return mathEl("mo", { key }, node.value);
    case "text":
      return mathEl("mtext", { key }, node.value);
    case "space":
      return mathEl("mspace", { key, width: `${node.widthEm}em` });
    case "frac":
      return mathEl(
        "mfrac",
        { key },
        renderMathNode(node.num, "num"),
        renderMathNode(node.den, "den"),
      );
    case "sqrt":
      if (node.degree) {
        return mathEl(
          "mroot",
          { key },
          renderMathNode(node.body, "body"),
          renderMathNode(node.degree, "deg"),
        );
      }
      return mathEl("msqrt", { key }, renderMathNode(node.body, "body"));
    case "sup":
      return mathEl(
        "msup",
        { key },
        renderMathNode(node.base, "base"),
        renderMathNode(node.sup, "sup"),
      );
    case "sub":
      return mathEl(
        "msub",
        { key },
        renderMathNode(node.base, "base"),
        renderMathNode(node.sub, "sub"),
      );
    case "subsup":
      return mathEl(
        "msubsup",
        { key },
        renderMathNode(node.base, "base"),
        renderMathNode(node.sub, "sub"),
        renderMathNode(node.sup, "sup"),
      );
    case "underover":
      if (node.under && node.over) {
        return mathEl(
          "munderover",
          { key },
          renderMathNode(node.base, "base"),
          renderMathNode(node.under, "under"),
          renderMathNode(node.over, "over"),
        );
      }
      if (node.under) {
        return mathEl(
          "munder",
          { key },
          renderMathNode(node.base, "base"),
          renderMathNode(node.under, "under"),
        );
      }
      if (node.over) {
        return mathEl(
          "mover",
          { key },
          renderMathNode(node.base, "base"),
          renderMathNode(node.over, "over"),
        );
      }
      return renderMathNode(node.base, key);
    case "accent":
      return mathEl(
        "mover",
        { key, accent: "true" },
        renderMathNode(node.base, "base"),
        mathEl("mo", { key: "acc" }, node.accent),
      );
    case "fenced":
      return mathEl(
        "mrow",
        { key },
        node.open ? mathEl("mo", { key: "open", stretchy: "true" }, node.open) : null,
        renderMathNode(node.body, "body"),
        node.close ? mathEl("mo", { key: "close", stretchy: "true" }, node.close) : null,
      );
    case "matrix":
      return mathEl(
        "mrow",
        { key },
        node.open ? mathEl("mo", { key: "open", stretchy: "true" }, node.open) : null,
        mathEl(
          "mtable",
          { key: "table", columnspacing: "0.8em", rowspacing: "0.35em" },
          ...node.rows.map((row, rIdx) =>
            mathEl(
              "mtr",
              { key: rIdx },
              ...row.map((cell, cIdx) => mathEl("mtd", { key: cIdx }, renderMathNode(cell, cIdx))),
            ),
          ),
        ),
        node.close ? mathEl("mo", { key: "close", stretchy: "true" }, node.close) : null,
      );
  }
}

export function KaTeXEquation({
  latex,
  displayMode = true,
  className = "",
}: {
  latex: string;
  displayMode?: boolean;
  className?: string;
}) {
  const lines = useMemo(() => parseLatexLines(latex), [latex]);

  if (lines.length === 0) {
    return <span className={className}>{formatEquationDisplay(latex)}</span>;
  }

  if (!displayMode && lines.length === 1) {
    return (
      <span className={`inline-flex items-baseline overflow-x-auto align-middle ${className}`}>
        {mathEl(
          "math",
          { xmlns: MATHML_NS, display: "inline", className: "font-serif text-[1.05em] text-[var(--ink)]" },
          renderMathNode(lines[0]!, 0),
        )}
      </span>
    );
  }

  return (
    <div
      role="math"
      aria-label={formatEquationDisplay(latex)}
      className={`grid gap-2 overflow-x-auto py-1 text-[var(--ink)] ${className}`}
    >
      {lines.map((ast, idx) =>
        mathEl(
          "math",
          {
            key: idx,
            xmlns: MATHML_NS,
            display: "block",
            className: "mx-auto text-lg font-medium leading-relaxed sm:text-xl",
          },
          renderMathNode(ast, idx),
        ),
      )}
    </div>
  );
}

/**
 * Renders prose mixed with `$...$` / `$$...$$` / `\(...\)` math expressions cleanly.
 */
export function MathProse({ text, className = "" }: { text: string; className?: string }) {
  const segments = useMemo(() => splitMixedMathSegments(text), [text]);
  if (segments.length === 1 && segments[0]?.kind === "text") {
    return <span className={className}>{text}</span>;
  }
  return (
    <span className={className}>
      {segments.map((seg, idx) =>
        seg.kind === "text" ? (
          <span key={idx}>{seg.value}</span>
        ) : (
          <KaTeXEquation key={idx} latex={seg.latex} displayMode={seg.display} />
        ),
      )}
    </span>
  );
}
