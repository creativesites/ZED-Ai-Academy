import "server-only";
import type { ClassList, T } from "../contract";
import { must, type Db } from "../db";
import { dayOf, occurrences, type ScheduleRow } from "./occurrences";

const COLUMNS = "id, company_id, title, topics_covered, starts_at, ends_at, is_recurring, day_of_week, start_time_only, end_time_only, group_id, classroom_groups!group_id(name)";

export async function schedules(db: Db, companyIds: string[]) {
  if (!companyIds.length) return [];
  const rows = await must(db.from("class_schedules").select(COLUMNS).in("company_id", companyIds));
  return (rows ?? []).map((r) => ({
    ...(r as unknown as ScheduleRow), groupId: r.group_id as string | null,
    group: (r.classroom_groups as unknown as { name: string } | null)?.name ?? null,
  }));
}

/** Classes for everyone in the student's academies, and for groups they are in. Never another group's. */
export async function getTimetable(db: Db, userId: string, now = new Date()): Promise<T<typeof ClassList>> {
  const [members, groups] = await Promise.all([
    must(db.from("company_members").select("company_id, companies!inner(status)").eq("profile_id", userId).eq("status", "active")),
    must(db.from("classroom_group_members").select("group_id").eq("profile_id", userId)),
  ]);
  const mine = new Set((groups ?? []).map((g) => g.group_id as string));
  const live = (members ?? []).filter((m) => (m.companies as unknown as { status: string }).status !== "suspended");
  const rows = (await schedules(db, live.map((m) => m.company_id as string))).filter((r) => !r.groupId || mine.has(r.groupId));
  return { classes: occurrences(rows, now, new Date(dayOf(now)[0].getTime() + 7 * 86_400_000)) };
}
