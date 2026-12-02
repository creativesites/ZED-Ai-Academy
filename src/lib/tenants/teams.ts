/** Pure helpers for company Teams (LAUNCH_PLAN §5.6). Safe in server, client and tests. */

export const TEAM_SIZE_BANDS = ["1-10", "11-50", "51-200", "201+"] as const;
export type TeamSizeBandValue = (typeof TEAM_SIZE_BANDS)[number];

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789"; // no 0/O/1/l/I

/** Random, unguessable invite code (default 16 chars ≈ 93 bits). */
export function generateInviteCode(length = 16, rand: (n: number) => Uint8Array = defaultRandom): string {
  const bytes = rand(length);
  let out = "";
  for (let i = 0; i < length; i++) out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  return out;
}

function defaultRandom(n: number): Uint8Array {
  const a = new Uint8Array(n);
  globalThis.crypto.getRandomValues(a);
  return a;
}

export function isValidInviteCode(code: string | null | undefined): code is string {
  return typeof code === "string" && /^[A-Za-z0-9]{10,32}$/.test(code);
}

export function validateTeamInput(input: { name: string; orgName?: string | null; sizeBand?: string | null }):
  | { ok: true; value: { name: string; orgName: string | null; sizeBand: TeamSizeBandValue | null } }
  | { ok: false; error: string } {
  const name = (input.name ?? "").replace(/\s+/g, " ").trim();
  if (name.length < 2) return { ok: false, error: "Give your team a name (at least 2 characters)." };
  if (name.length > 120) return { ok: false, error: "Team name is too long." };
  const orgName = (input.orgName ?? "").replace(/\s+/g, " ").trim().slice(0, 160) || null;
  const sizeBand = TEAM_SIZE_BANDS.includes(input.sizeBand as TeamSizeBandValue)
    ? (input.sizeBand as TeamSizeBandValue)
    : null;
  return { ok: true, value: { name, orgName, sizeBand } };
}

export interface MemberCourseProgress {
  enrolled: boolean;
  completedLessons: number;
  totalLessons: number;
  completed: boolean;
  certificate: boolean;
  /** Average best quiz score (0–100) across the course's quizzes the member attempted. */
  quizAverage: number | null;
}

export function progressPercent(p: Pick<MemberCourseProgress, "completedLessons" | "totalLessons" | "completed">): number {
  if (p.completed) return 100;
  if (p.totalLessons <= 0) return 0;
  return Math.min(100, Math.round((p.completedLessons / p.totalLessons) * 100));
}

/** Best score per quiz, then averaged. Scores are 0–100. */
export function averageBestQuizScore(attempts: { quiz_id: string; score: number }[]): number | null {
  if (!attempts.length) return null;
  const best = new Map<string, number>();
  for (const a of attempts) best.set(a.quiz_id, Math.max(best.get(a.quiz_id) ?? 0, Number(a.score) || 0));
  const vals = [...best.values()];
  return Math.round(vals.reduce((s, v) => s + v, 0) / vals.length);
}

function csvCell(v: string | number | null | undefined): string {
  const s = v == null ? "" : String(v);
  // Neutralise spreadsheet formula injection, then quote.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function toCsv(rows: (string | number | null | undefined)[][]): string {
  return rows.map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
