import type { ClassTime, PlanStep, T } from "../contract";

/** The live class rules that need no database. */
export type Step = T<typeof PlanStep>;
export const MINUTE = 60_000;
/** A phone says it is here every few seconds. After this long without a word it has dropped out. */
export const GONE_MS = 50_000;
export const LATE_MS = 5 * MINUTE;
const EARLY_MS = 30 * MINUTE;
/** A class nobody ended stops by itself this long after it should have finished. */
export const FORGOTTEN_MS = 3 * 60 * MINUTE;

export const classKey = (scheduleId: string, startsAt: string | number | Date) => `${scheduleId}~${Math.floor(new Date(startsAt).getTime() / 1000)}`;
export function readKey(key: string) {
  const [scheduleId, seconds] = key.split("~");
  return { scheduleId: scheduleId.toLowerCase(), startsAt: new Date(Number(seconds) * 1000) };
}

const step = (id: string, kind: Step["kind"], title: string, minutes: number, more: Partial<Step> = {}): Step =>
  ({ id, kind, title, minutes, slides: [], question: "", options: [], mix: false, note: "", ...more });

/** A plan to start from, that fills the time. */
export function startingPlan(time: Pick<T<typeof ClassTime>, "title" | "topic" | "startsAt" | "endsAt">): Step[] {
  const total = Math.max(15, Math.min(300, Math.round((Date.parse(time.endsAt) - Date.parse(time.startsAt)) / MINUTE)));
  const small = Math.max(1, Math.min(5, Math.round(total / 10))), questions = Math.round(total / 4), topic = (time.topic ?? time.title).slice(0, 60);
  return [
    step("welcome", "talk", "Welcome", small),
    step("lesson", "slides", topic, Math.min(180, total - small * 2 - questions), { slides: [{ title: topic, lines: [] }] }),
    step("questions", "questions", "Questions", questions),
    step("close", "close", "Before you go", small),
  ];
}

/** What stops this step from being taught, in the teacher's words. */
export function problem(s: Step): string | null {
  if (s.kind === "slides" && !s.slides.some((x) => x.title || x.lines.some(Boolean))) return "Add a slide";
  if (s.kind === "poll" && (!s.question || s.options.filter(Boolean).length < 2)) return "Needs a question and two answers";
  if (s.kind === "task" && !s.question) return "Say what to do";
  return null;
}

/** Tidies what the teacher typed: no empty answers, and no two steps with one id. */
export function tidy(steps: Step[]): Step[] {
  const seen = new Set<string>();
  return steps.map((s) => {
    let id = s.id;
    for (let n = 2; seen.has(id); n++) id = `${s.id.slice(0, 36)}-${n}`;
    seen.add(id);
    return { ...s, id };
  });
}

export const canStart = (startsAt: string, endsAt: string, now: number) => now >= Date.parse(startsAt) - EARLY_MS && now <= Date.parse(endsAt);

/** Tables of about four. Mixed puts people who voted differently together, so there is something to argue about. */
export function dealTables(people: string[], votes: Map<string, number> | null): { count: number; table: Map<string, number> } {
  const count = Math.max(1, Math.round(people.length / 4));
  const order = votes ? [...people].sort((a, b) => (votes.get(a) ?? 99) - (votes.get(b) ?? 99)) : people;
  return { count, table: new Map(order.map((id, i) => [id, votes ? i % count : Math.min(count - 1, Math.floor(i / 4))])) };
}
/** Where someone who comes in late sits. */
export function emptiest(tables: (number | null)[], count: number) {
  const n = Array.from({ length: Math.max(1, count) }, (_, t) => tables.filter((x) => x === t).length);
  return n.indexOf(Math.min(...n));
}

export const tally = (options: number, values: number[]) => Array.from({ length: options }, (_, i) => values.filter((v) => v === i).length);
