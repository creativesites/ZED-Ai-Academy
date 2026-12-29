import "server-only";
import type { ClassList, ClassTime, T } from "../contract";
import { must, type Db } from "../db";
import { dayOf, occurrences, type ScheduleRow } from "./occurrences";
import { classKey, FORGOTTEN_MS } from "./rules";
import { iso } from "../shapes";

const COLUMNS = "id, company_id, title, topics_covered, starts_at, ends_at, is_recurring, day_of_week, start_time_only, end_time_only, group_id, classroom_groups!group_id(name)";

export async function schedules(db: Db, companyIds: string[]) {
  if (!companyIds.length) return [];
  const rows = await must(db.from("class_schedules").select(COLUMNS).in("company_id", companyIds));
  return (rows ?? []).map((r) => ({
    ...(r as unknown as ScheduleRow), groupId: r.group_id as string | null,
    group: (r.classroom_groups as unknown as { name: string } | null)?.name ?? null,
  }));
}

const DAY = 86_400_000;
/** Puts what has happened into a list of times: which class is on, which are over. `mayOpen` leaves out other groups. */
export async function withLive(db: Db, companyIds: string[], times: T<typeof ClassTime>[], now: Date, mayOpen: (groupId: string | null) => boolean = () => true) {
  const rows = companyIds.length ? await must(db.from("live_classes")
    .select("schedule_id, company_id, title, topic, group_id, starts_at, ends_at, status, classroom_groups(name)")
    .in("company_id", companyIds).neq("status", "planned").gte("starts_at", new Date(now.getTime() - 14 * DAY).toISOString())
    .order("starts_at", { ascending: false }).limit(200)) : [];
  const started = (rows ?? []).filter((r) => mayOpen(r.group_id)).map((r): T<typeof ClassTime> => ({
    id: r.schedule_id, key: classKey(r.schedule_id, r.starts_at), title: r.title, topic: r.topic, academyId: r.company_id,
    group: (r.classroom_groups as unknown as { name: string } | null)?.name ?? null, startsAt: iso(r.starts_at), endsAt: iso(r.ends_at),
    // Nobody ended it. It is put right the next time someone opens it.
    state: r.status === "on" && now.getTime() > Date.parse(r.ends_at) + FORGOTTEN_MS ? "ended" : r.status,
  }));
  const touched = new Set(started.map((c) => c.key)), state = (s: string) => started.filter((c) => c.state === s);
  return {
    // A class that runs over its time is still on.
    classes: [...times.filter((t) => !touched.has(t.key) && Date.parse(t.endsAt) > now.getTime()), ...state("on")].sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
    ended: state("ended"), done: state("done"),
  };
}

/** Classes for everyone in the student's academies, and for groups they are in. Never another group's. */
export async function getTimetable(db: Db, userId: string, now = new Date()): Promise<T<typeof ClassList>> {
  const [members, groups] = await Promise.all([
    must(db.from("company_members").select("company_id, companies!inner(status)").eq("profile_id", userId).eq("status", "active")),
    must(db.from("classroom_group_members").select("group_id").eq("profile_id", userId)),
  ]);
  const mine = new Set((groups ?? []).map((g) => g.group_id as string));
  const live = (members ?? []).filter((m) => (m.companies as unknown as { status: string }).status !== "suspended");
  const ids = live.map((m) => m.company_id as string), open = (groupId: string | null) => !groupId || mine.has(groupId);
  const rows = (await schedules(db, ids)).filter((r) => open(r.groupId));
  const { classes, done } = await withLive(db, ids, occurrences(rows, now, new Date(dayOf(now)[0].getTime() + 7 * DAY)), now, open);
  return { classes, recaps: done };
}
