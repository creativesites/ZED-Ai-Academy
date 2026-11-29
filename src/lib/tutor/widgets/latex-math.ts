// Pure LaTeX-to-MathML AST parser for TeachingBoard equations and homework steps.
// Zero external dependencies, zero raw HTML injection (renders as safe React MathML elements),
// and deterministic under node:test.

export type MathNode =
  | { type: "row"; children: MathNode[] }
  | { type: "ident"; value: string; variant?: "normal" | "bold" }
  | { type: "num"; value: string }
  | { type: "op"; value: string }
  | { type: "text"; value: string }
  | { type: "space"; widthEm: number }
  | { type: "frac"; num: MathNode; den: MathNode }
  | { type: "sqrt"; body: MathNode; degree?: MathNode }
  | { type: "sup"; base: MathNode; sup: MathNode }
  | { type: "sub"; base: MathNode; sub: MathNode }
  | { type: "subsup"; base: MathNode; sub: MathNode; sup: MathNode }
  | { type: "underover"; base: MathNode; under?: MathNode; over?: MathNode }
  | { type: "accent"; base: MathNode; accent: string }
  | { type: "fenced"; open: string; close: string; body: MathNode }
  | { type: "matrix"; open: string; close: string; rows: MathNode[][] };

const GREEK_AND_SYMBOLS: Record<string, { kind: "ident" | "op"; value: string }> = {
  alpha: { kind: "ident", value: "α" },
  beta: { kind: "ident", value: "β" },
  gamma: { kind: "ident", value: "γ" },
  delta: { kind: "ident", value: "δ" },
  epsilon: { kind: "ident", value: "ϵ" },
  varepsilon: { kind: "ident", value: "ε" },
  zeta: { kind: "ident", value: "ζ" },
  eta: { kind: "ident", value: "η" },
  theta: { kind: "ident", value: "θ" },
  iota: { kind: "ident", value: "ι" },
  kappa: { kind: "ident", value: "κ" },
  lambda: { kind: "ident", value: "λ" },
  mu: { kind: "ident", value: "μ" },
  nu: { kind: "ident", value: "ν" },
  xi: { kind: "ident", value: "ξ" },
  pi: { kind: "ident", value: "π" },
  rho: { kind: "ident", value: "ρ" },
  sigma: { kind: "ident", value: "σ" },
  tau: { kind: "ident", value: "τ" },
  upsilon: { kind: "ident", value: "υ" },
  phi: { kind: "ident", value: "ϕ" },
  varphi: { kind: "ident", value: "φ" },
  chi: { kind: "ident", value: "χ" },
  psi: { kind: "ident", value: "ψ" },
  omega: { kind: "ident", value: "ω" },
  Gamma: { kind: "ident", value: "Γ" },
  Delta: { kind: "ident", value: "Δ" },
  Theta: { kind: "ident", value: "Θ" },
  Lambda: { kind: "ident", value: "Λ" },
  Xi: { kind: "ident", value: "Ξ" },
  Pi: { kind: "ident", value: "Π" },
  Sigma: { kind: "ident", value: "Σ" },
  Phi: { kind: "ident", value: "Φ" },
  Psi: { kind: "ident", value: "Ψ" },
  Omega: { kind: "ident", value: "Ω" },
  infty: { kind: "ident", value: "∞" },
  partial: { kind: "op", value: "∂" },
  nabla: { kind: "op", value: "∇" },
  forall: { kind: "op", value: "∀" },
  exists: { kind: "op", value: "∃" },
  in: { kind: "op", value: "∈" },
  notin: { kind: "op", value: "∉" },
  subset: { kind: "op", value: "⊂" },
  subseteq: { kind: "op", value: "⊆" },
  cup: { kind: "op", value: "∪" },
  cap: { kind: "op", value: "∩" },
  times: { kind: "op", value: "×" },
  cdot: { kind: "op", value: "·" },
  div: { kind: "op", value: "÷" },
  pm: { kind: "op", value: "±" },
  mp: { kind: "op", value: "∓" },
  le: { kind: "op", value: "≤" },
  leq: { kind: "op", value: "≤" },
  ge: { kind: "op", value: "≥" },
  geq: { kind: "op", value: "≥" },
  ne: { kind: "op", value: "≠" },
  neq: { kind: "op", value: "≠" },
  approx: { kind: "op", value: "≈" },
  equiv: { kind: "op", value: "≡" },
  propto: { kind: "op", value: "∝" },
  to: { kind: "op", value: "→" },
  rightarrow: { kind: "op", value: "→" },
  leftarrow: { kind: "op", value: "←" },
  Rightarrow: { kind: "op", value: "⇒" },
  Leftarrow: { kind: "op", value: "⇐" },
  iff: { kind: "op", value: "⇔" },
  Leftrightarrow: { kind: "op", value: "⇔" },
  sum: { kind: "op", value: "∑" },
  prod: { kind: "op", value: "∏" },
  int: { kind: "op", value: "∫" },
  therefore: { kind: "op", value: "∴" },
  because: { kind: "op", value: "∵" },
  dots: { kind: "op", value: "…" },
  ldots: { kind: "op", value: "…" },
  cdots: { kind: "op", value: "⋯" },
};

const FUNCTION_NAMES = new Set([
  "sin",
  "cos",
  "tan",
  "cot",
  "sec",
  "csc",
  "arcsin",
  "arccos",
  "arctan",
  "sinh",
  "cosh",
  "tanh",
  "log",
  "ln",
  "exp",
  "lim",
  "max",
  "min",
  "sup",
  "inf",
  "det",
  "gcd",
  "mod",
]);

const UNDEROVER_COMMANDS = new Set(["sum", "prod", "lim", "max", "min"]);

const ACCENT_COMMANDS: Record<string, string> = {
  hat: "^",
  bar: "¯",
  overline: "¯",
  vec: "→",
  tilde: "~",
  dot: "˙",
};

class LatexParser {
  private pos = 0;
  private readonly src: string;

  constructor(src: string) {
    this.src = src;
  }

  private peek(): string {
    return this.src[this.pos] ?? "";
  }

  private skipSpaces(): void {
    while (this.pos < this.src.length && /\s/.test(this.src[this.pos]!)) {
      this.pos++;
    }
  }

  parseExpression(stopTokens: readonly string[] = []): MathNode {
    const items: MathNode[] = [];
    while (this.pos < this.src.length) {
      this.skipSpaces();
      if (this.pos >= this.src.length) break;

      if (stopTokens.some((tok) => this.src.startsWith(tok, this.pos))) {
        break;
      }
      const ch = this.peek();
      if (ch === "}") break;

      const atom = this.parseScriptedAtom();
      if (!atom) break;
      items.push(atom);
    }
    if (items.length === 1) return items[0]!;
    return { type: "row", children: items };
  }

  private parseGroupOrAtom(): MathNode {
    this.skipSpaces();
    if (this.peek() === "{") {
      this.pos++; // consume '{'
      const inner = this.parseExpression();
      this.skipSpaces();
      if (this.peek() === "}") this.pos++;
      return inner;
    }
    return this.parsePrimaryAtom() ?? { type: "row", children: [] };
  }

  private parseOptionalBracket(): MathNode | undefined {
    this.skipSpaces();
    if (this.peek() !== "[") return undefined;
    this.pos++; // '['
    const inner = this.parseExpression(["]"]);
    if (this.peek() === "]") this.pos++;
    return inner;
  }

  private parseScriptedAtom(): MathNode | null {
    let isUnderOver = false;
    const saved = this.pos;
    if (this.peek() === "\\") {
      const cmdMatch = /^\\([A-Za-z]+)/.exec(this.src.slice(saved));
      if (cmdMatch && UNDEROVER_COMMANDS.has(cmdMatch[1]!)) {
        isUnderOver = true;
      }
    }

    const base = this.parsePrimaryAtom();
    if (!base) return null;

    let sub: MathNode | undefined;
    let sup: MathNode | undefined;

    for (let i = 0; i < 2; i++) {
      this.skipSpaces();
      const ch = this.peek();
      if (ch === "_" && !sub) {
        this.pos++;
        sub = this.parseGroupOrAtom();
      } else if (ch === "^" && !sup) {
        this.pos++;
        sup = this.parseGroupOrAtom();
      } else if (ch === "'" && !sup) {
        let primes = "";
        while (this.peek() === "'") {
          primes += "′";
          this.pos++;
        }
        sup = { type: "op", value: primes };
      } else {
        break;
      }
    }

    if (!sub && !sup) return base;
    if (isUnderOver) {
      return { type: "underover", base, under: sub, over: sup };
    }
    if (sub && sup) return { type: "subsup", base, sub, sup };
    if (sup) return { type: "sup", base, sup };
    return { type: "sub", base, sub: sub! };
  }

  private parsePrimaryAtom(): MathNode | null {
    this.skipSpaces();
    if (this.pos >= this.src.length) return null;
    const ch = this.peek();

    if (ch === "{") {
      return this.parseGroupOrAtom();
    }
    if (ch === "}") {
      return null;
    }

    if (ch === "\\") {
      return this.parseCommand();
    }

    // Numbers (e.g., 42, 3.14)
    const numMatch = /^\d+(?:\.\d+)?/.exec(this.src.slice(this.pos));
    if (numMatch) {
      this.pos += numMatch[0].length;
      return { type: "num", value: numMatch[0] };
    }

    // Two-character ASCII relational/arrow operators
    const twoChar = this.src.slice(this.pos, this.pos + 2);
    if (twoChar === "<=") {
      this.pos += 2;
      return { type: "op", value: "≤" };
    }
    if (twoChar === ">=") {
      this.pos += 2;
      return { type: "op", value: "≥" };
    }
    if (twoChar === "!=") {
      this.pos += 2;
      return { type: "op", value: "≠" };
    }
    if (twoChar === "->") {
      this.pos += 2;
      return { type: "op", value: "→" };
    }

    // Letters
    if (/[A-Za-z]/.test(ch)) {
      this.pos++;
      return { type: "ident", value: ch };
    }

    // Operators & punctuation
    this.pos++;
    if (ch === "-") return { type: "op", value: "−" };
    if (ch === "*") return { type: "op", value: "·" };
    return { type: "op", value: ch };
  }

  private parseRawBraceText(): string {
    this.skipSpaces();
    if (this.peek() !== "{") return "";
    this.pos++;
    let depth = 1;
    let out = "";
    while (this.pos < this.src.length && depth > 0) {
      const c = this.src[this.pos++]!;
      if (c === "{") {
        depth++;
        out += c;
      } else if (c === "}") {
        depth--;
        if (depth > 0) out += c;
      } else {
        out += c;
      }
    }
    return out;
  }

  private parseCommand(): MathNode {
    this.pos++; // consume '\'
    if (this.pos >= this.src.length) return { type: "op", value: "\\" };

    const first = this.peek();
    // Escaped single symbols: \{, \}, \%, \$, \_, \, \; \quad
    if (!/[A-Za-z]/.test(first)) {
      this.pos++;
      if (first === ",") return { type: "space", widthEm: 0.17 };
      if (first === ";") return { type: "space", widthEm: 0.28 };
      if (first === "!") return { type: "space", widthEm: 0 };
      if (first === " ") return { type: "space", widthEm: 0.25 };
      return { type: "op", value: first };
    }

    const match = /^[A-Za-z]+/.exec(this.src.slice(this.pos));
    const cmd = match ? match[0] : "";
    this.pos += cmd.length;

    if (cmd === "quad") return { type: "space", widthEm: 1 };
    if (cmd === "qquad") return { type: "space", widthEm: 2 };

    if (cmd === "frac" || cmd === "dfrac" || cmd === "tfrac") {
      const num = this.parseGroupOrAtom();
      const den = this.parseGroupOrAtom();
      return { type: "frac", num, den };
    }

    if (cmd === "sqrt") {
      const degree = this.parseOptionalBracket();
      const body = this.parseGroupOrAtom();
      return { type: "sqrt", body, ...(degree ? { degree } : {}) };
    }

    if (cmd === "text" || cmd === "textrm" || cmd === "textit" || cmd === "mbox") {
      return { type: "text", value: this.parseRawBraceText() };
    }

    if (cmd === "mathrm" || cmd === "operatorname") {
      return { type: "ident", value: this.parseRawBraceText(), variant: "normal" };
    }

    if (cmd === "mathbf" || cmd === "boldsymbol" || cmd === "bf") {
      return { type: "ident", value: this.parseRawBraceText(), variant: "bold" };
    }

    if (cmd in ACCENT_COMMANDS) {
      const base = this.parseGroupOrAtom();
      return { type: "accent", base, accent: ACCENT_COMMANDS[cmd]! };
    }

    if (cmd === "left") {
      const open = this.readDelimiter();
      const body = this.parseExpression(["\\right"]);
      let close = "";
      if (this.src.startsWith("\\right", this.pos)) {
        this.pos += 6;
        close = this.readDelimiter();
      }
      return { type: "fenced", open, close, body };
    }

    if (cmd === "begin") {
      const env = this.parseRawBraceText().trim();
      return this.parseEnvironment(env);
    }

    if (FUNCTION_NAMES.has(cmd)) {
      return { type: "ident", value: cmd, variant: "normal" };
    }

    const mapped = GREEK_AND_SYMBOLS[cmd];
    if (mapped) {
      return mapped.kind === "ident"
        ? { type: "ident", value: mapped.value }
        : { type: "op", value: mapped.value };
    }

    return { type: "ident", value: cmd, variant: "normal" };
  }

  private readDelimiter(): string {
    this.skipSpaces();
    if (this.pos >= this.src.length) return "";
    if (this.src.startsWith("\\{", this.pos) || this.src.startsWith("\\}", this.pos)) {
      const d = this.src[this.pos + 1]!;
      this.pos += 2;
      return d;
    }
    if (this.src.startsWith("\\|", this.pos)) {
      this.pos += 2;
      return "‖";
    }
    const ch = this.src[this.pos++]!;
    return ch === "." ? "" : ch;
  }

  private parseEnvironment(env: string): MathNode {
    const endTag = `\\end{${env}}`;
    const endIdx = this.src.indexOf(endTag, this.pos);
    const content = endIdx >= 0 ? this.src.slice(this.pos, endIdx) : this.src.slice(this.pos);
    this.pos = endIdx >= 0 ? endIdx + endTag.length : this.src.length;

    const rawRows = content
      .split(/\\\\/)
      .map((r) => r.trim())
      .filter(Boolean);
    const rows: MathNode[][] = rawRows.map((rowStr) =>
      rowStr.split("&").map((cellStr) => new LatexParser(cellStr.trim()).parseExpression()),
    );

    const open = env === "pmatrix" ? "(" : env === "bmatrix" ? "[" : env === "vmatrix" ? "|" : env === "cases" ? "{" : "";
    const close = env === "pmatrix" ? ")" : env === "bmatrix" ? "]" : env === "vmatrix" ? "|" : "";
    return {
      type: "matrix",
      open,
      close,
      rows: rows.length > 0 ? rows : [[{ type: "row", children: [] }]],
    };
  }
}

function stripOuterMathDelimiters(raw: string): string {
  const t = raw.trim();
  if (t.startsWith("$$") && t.endsWith("$$") && t.length > 4) return t.slice(2, -2).trim();
  if (t.startsWith("$") && t.endsWith("$") && t.length > 2) return t.slice(1, -1).trim();
  if (t.startsWith("\\[") && t.endsWith("\\]") && t.length > 4) return t.slice(2, -2).trim();
  if (t.startsWith("\\(") && t.endsWith("\\)") && t.length > 4) return t.slice(2, -2).trim();
  return t;
}

/**
 * Parses one or more lines of LaTeX / mathematical notation into clean MathML AST rows.
 */
export function parseLatexLines(raw: string): MathNode[] {
  const stripped = stripOuterMathDelimiters(raw);
  if (!stripped) return [];

  // Preserve \begin{...}...\end{...} blocks without splitting their internal `\\` row separators.
  const lines: string[] = [];
  let buf = "";
  let envDepth = 0;
  for (let i = 0; i < stripped.length; i++) {
    if (stripped.startsWith("\\begin{", i)) envDepth++;
    if (stripped.startsWith("\\end{", i)) envDepth = Math.max(0, envDepth - 1);
    if (envDepth === 0 && stripped.startsWith("\\\\", i)) {
      if (buf.trim()) lines.push(buf.trim());
      buf = "";
      i++; // skip second '\'
      continue;
    }
    if (envDepth === 0 && stripped[i] === "\n") {
      if (buf.trim()) lines.push(buf.trim());
      buf = "";
      continue;
    }
    buf += stripped[i];
  }
  if (buf.trim()) lines.push(buf.trim());

  return lines.map((line) => new LatexParser(line).parseExpression());
}

export type MixedMathSegment =
  | { kind: "text"; value: string }
  | { kind: "math"; latex: string; display: boolean };

/**
 * Splits prose containing `$...$`, `$$...$$`, `\(...\)`, or `\[...\]` into text and inline/display math segments.
 */
export function splitMixedMathSegments(input: string): MixedMathSegment[] {
  if (!input) return [];
  const pattern = /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$(?!\s)[^$\n]+?(?<!\s)\$)/g;
  const out: MixedMathSegment[] = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(input)) !== null) {
    if (match.index > lastIdx) {
      out.push({ kind: "text", value: input.slice(lastIdx, match.index) });
    }
    const token = match[0];
    const display = token.startsWith("$$") || token.startsWith("\\[");
    out.push({ kind: "math", latex: stripOuterMathDelimiters(token), display });
    lastIdx = match.index + token.length;
  }
  if (lastIdx < input.length) {
    out.push({ kind: "text", value: input.slice(lastIdx) });
  }
  return out;
}
