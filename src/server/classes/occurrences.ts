import type { ClassTime, T } from "../contract";
import { classKey } from "./rules.ts";

/** Zambia is two hours ahead of UTC all year, with no clock changes. */
const OFFSET = "+02:00";
const DAY = 86_400_000;

export type ScheduleRow = {
  id: string; company_id: string; title: string; topics_covered: string | null;
  starts_at: string; ends_at: string; is_recurring: boolean | null;
  /** 1 = Monday to 7 = Sunday. */
  day_of_week: number | null; start_time_only: string | null; end_time_only: string | null;
  group: string | null;
};

/** Turns weekly and one-off entries into real class times that overlap [from, to), earliest first. */
export function occurrences(rows: ScheduleRow[], from: Date, to: Date): T<typeof ClassTime>[] {
  const out: T<typeof ClassTime>[] = [];
  const add = (r: ScheduleRow, start: number, end: number) => {
    if (end <= start) end += DAY; // ends after midnight
    if (end > from.getTime() && start < to.getTime()) {
      out.push({ id: r.id, title: r.title, academyId: r.company_id, group: r.group, topic: r.topics_covered,
        startsAt: new Date(start).toISOString(), endsAt: new Date(end).toISOString(),
        key: classKey(r.id, start), state: "planned" });
    }
  };
  for (const r of rows) {
    if (!(r.is_recurring && r.day_of_week && r.start_time_only && r.end_time_only)) {
      add(r, Date.parse(r.starts_at), Date.parse(r.ends_at));
      continue;
    }
    // Start a day early, for a class already running that began before midnight.
    for (let t = from.getTime() - DAY; t < to.getTime() + DAY; t += DAY) {
      const local = new Date(t + 2 * 3_600_000);
      if ((local.getUTCDay() || 7) !== r.day_of_week) continue;
      const date = local.toISOString().slice(0, 10);
      add(r, Date.parse(`${date}T${r.start_time_only.slice(0, 5)}:00${OFFSET}`), Date.parse(`${date}T${r.end_time_only.slice(0, 5)}:00${OFFSET}`));
    }
  }
  return out.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}

/** Midnight to midnight in Zambia. */
export function dayOf(now: Date): [Date, Date] {
  const start = Date.parse(`${new Date(now.getTime() + 2 * 3_600_000).toISOString().slice(0, 10)}T00:00:00${OFFSET}`);
  return [new Date(start), new Date(start + DAY)];
}
