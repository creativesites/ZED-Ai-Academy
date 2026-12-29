import "server-only";
import type { EntryDraft, EntryPage, T, TimetableEntry } from "../contract";
import { must, type Db } from "../db";
import { ApiError, conflict, notFound } from "../errors";
import { person, PROFILE, requireGroup, requireStaff, studentsOf, tellPeople, type Profile } from "../academy/members";
import { classKey, startingPlan } from "./rules";
import { occurrences, place, wallTime, weekOf, whenWords, type ScheduleRow } from "./occurrences";

/** The academy's side of the timetable: the entries themselves. Students see `timetable.ts`. */
const COLUMNS = `id, company_id, title, topics_covered, starts_at, ends_at, is_recurring, day_of_week, start_time_only, end_time_only, group_id, instructor_id,
  classroom_groups!group_id(name), profiles!class_schedules_instructor_id_fkey(${PROFILE})`;
type Row = ScheduleRow & { group_id: string | null; instructor_id: string | null; profiles: Profile | null };
const DAY = 86_400_000, AHEAD = 28 * DAY;

const read = (r: Record<string, unknown>) => ({ ...r, group: (r.classroom_groups as { name: string } | null)?.name ?? null }) as unknown as Row;
const weekly = (r: ScheduleRow) => !!(r.is_recurring && r.day_of_week && r.start_time_only && r.end_time_only);

/** Classes that were called off, by key. */
async function offKeys(db: Db, academyId: string, now: Date) {
  const rows = await must(db.from("live_classes").select("schedule_id, starts_at").eq("company_id", academyId).eq("status", "off").gte("ends_at", now.toISOString()));
  return new Set((rows ?? []).map((r) => classKey(r.schedule_id, r.starts_at)));
}

function shape(r: Row, off: Set<string>, now: Date): T<typeof TimetableEntry> {
  const again = weekly(r), start = wallTime(r.starts_at), end = wallTime(r.ends_at);
  return {
    id: r.id, title: r.title, topic: r.topics_covered, groupId: r.group_id, group: r.group, teacher: r.profiles && person(r.profiles),
    weekday: again ? r.day_of_week : null, date: again ? null : start.date,
    start: again ? r.start_time_only!.slice(0, 5) : start.time, end: again ? r.end_time_only!.slice(0, 5) : end.time,
    next: occurrences([r], now, new Date(again ? now.getTime() + AHEAD : Date.parse(r.ends_at) + 1)).find((c) => !off.has(c.key)) ?? null,
  };
}

/** People who can be a class's teacher. */
async function teachersOf(db: Db, academyId: string) {
  const [members, company] = await Promise.all([
    must(db.from("company_members").select(`profiles!inner(${PROFILE})`).eq("company_id", academyId).eq("status", "active").in("role", ["company_admin", "teacher", "instructor"])),
    must(db.from("companies").select("admin_id").eq("id", academyId).single()),
  ]);
  const all = new Map((members ?? []).map((m) => m.profiles as unknown as Profile).map((p) => [p.id, p]));
  if (company?.admin_id && !all.has(company.admin_id)) {
    const owner = await must(db.from("profiles").select(PROFILE).eq("id", company.admin_id).maybeSingle());
    if (owner) all.set(owner.id, owner as Profile);
  }
  return [...all.values()].map(person).sort((a, b) => a.name.localeCompare(b.name));
}

/** Every weekly class, and one-off classes that aren't over. */
export async function getEntries(db: Db, userId: string, academyId: string, now = new Date()) {
  await requireStaff(academyId, userId);
  const [rows, off, teachers] = await Promise.all([
    must(db.from("class_schedules").select(COLUMNS).eq("company_id", academyId).or(`is_recurring.eq.true,ends_at.gte.${now.toISOString()}`).limit(500)),
    offKeys(db, academyId, now), teachersOf(db, academyId),
  ]);
  const entries = ((rows ?? []) as unknown as Record<string, unknown>[]).map(read).filter((r) => weekly(r) || Date.parse(r.ends_at) > now.getTime()).map((r) => shape(r, off, now));
  const order = (e: T<typeof TimetableEntry>) => `${e.weekday ?? 8} ${e.date ?? ""} ${e.start} ${e.title}`;
  return { entries: entries.sort((a, b) => order(a).localeCompare(order(b))), teachers };
}

async function find(db: Db, userId: string, entryId: string) {
  const r = await must(db.from("class_schedules").select(COLUMNS).eq("id", entryId).maybeSingle());
  if (!r) throw notFound("That class");
  const row = read(r as unknown as Record<string, unknown>);
  await requireStaff(row.company_id, userId);
  return row;
}

async function page(db: Db, r: Row, now = new Date()): Promise<T<typeof EntryPage>> {
  const off = await offKeys(db, r.company_id, now);
  return {
    entry: shape(r, off, now),
    coming: weekly(r) ? occurrences([r], now, new Date(now.getTime() + AHEAD)).map((time) => ({ time, off: off.has(time.key) })) : [],
  };
}
export const getEntry = async (db: Db, userId: string, entryId: string) => page(db, await find(db, userId, entryId));

/** What the person typed, as the website's class_schedules keeps it. */
async function values(db: Db, academyId: string, d: T<typeof EntryDraft>, was?: Row) {
  await requireGroup(db, academyId, d.groupId);
  if ((d.weekday === null) === (d.date === null)) throw new ApiError(400, "bad_request", "Choose a day.");
  if (d.teacherId && d.teacherId !== was?.instructor_id && !(await teachersOf(db, academyId)).some((t) => t.id === d.teacherId)) throw conflict("not_a_teacher", "That person doesn't teach here.");
  const [starts, ends] = place(d.date ?? wallTime(new Date()).date, d.start, d.end);
  if (ends - starts > 8 * 3_600_000) throw conflict("too_long", "A class can be up to 8 hours long. Check when it ends.");
  if (d.date && ends < Date.now() && !(was && Date.parse(was.starts_at) === starts)) throw conflict("past", "That time has already passed.");
  return {
    title: d.title, topics_covered: d.topic || null, group_id: d.groupId, instructor_id: d.teacherId,
    is_recurring: d.weekday !== null, day_of_week: d.weekday, start_time_only: d.weekday ? d.start : null, end_time_only: d.weekday ? d.end : null,
    starts_at: new Date(starts).toISOString(), ends_at: new Date(ends).toISOString(),
  };
}

async function tell(db: Db, userId: string, r: Row, title: string, body: string) {
  const [students, academy] = await Promise.all([studentsOf(db, r.company_id, r.group_id), must(db.from("companies").select("slug").eq("id", r.company_id).single())]);
  await tellPeople(db, students.map((p) => p.id).filter((id) => id !== userId), {
    type: "class_schedule", title, body, data: { schedule_id: r.id, company_id: r.company_id, company_slug: academy?.slug, url: `/academy/${academy?.slug}/classroom/schedule` },
  });
}

export async function addEntry(db: Db, userId: string, academyId: string, d: T<typeof EntryDraft>) {
  await requireStaff(academyId, userId);
  const row = await values(db, academyId, d);
  const saved = read((await must(db.from("class_schedules").insert({ ...row, company_id: academyId, schedule_type: "live_session" }).select(COLUMNS).single())) as unknown as Record<string, unknown>);
  await tell(db, userId, saved, `New class: ${saved.title}`, `${whenWords(saved)}.`);
  return page(db, saved);
}

export async function changeEntry(db: Db, userId: string, entryId: string, d: T<typeof EntryDraft>) {
  const was = await find(db, userId, entryId);
  const row = await values(db, was.company_id, d, was);
  const saved = read((await must(db.from("class_schedules").update(row).eq("id", entryId).select(COLUMNS).single())) as unknown as Record<string, unknown>);
  await movePlans(db, saved);
  if (was.group_id !== saved.group_id) await tell(db, userId, saved, `New class: ${saved.title}`, `${whenWords(saved)}.`);
  else if (whenWords(was) !== whenWords(saved)) await tell(db, userId, saved, `${saved.title} has moved`, `Now ${whenWords(saved).replace(/^Every/, "every")}.`);
  return page(db, saved);
}

/** Plans made for coming classes follow the entry to its new time, so nobody's preparation is lost. */
async function movePlans(db: Db, r: Row, now = new Date()) {
  const plans = await must(db.from("live_classes").select("id, starts_at, status").eq("schedule_id", r.id).in("status", ["planned", "off"]).gte("ends_at", now.toISOString()).order("starts_at"));
  if (!plans?.length) return;
  const again = weekly(r), last = Math.max(Date.parse(plans.at(-1)!.starts_at), Date.parse(r.ends_at), now.getTime());
  const free = occurrences([r], now, new Date(last + AHEAD));
  const take = (fits: (startsAt: string) => boolean) => { const i = free.findIndex((t) => fits(t.startsAt)); return i < 0 ? null : free.splice(i, 1)[0]; };
  // First the class in the same week, then whatever comes next.
  const moves = plans.map((p) => ({ p, to: take((t) => weekOf(t) === weekOf(p.starts_at)) }));
  for (const m of moves) m.to ??= m.p.status === "planned" ? take(() => true) : null;
  const gone = moves.filter((m) => !m.to).map((m) => m.p.id);
  if (gone.length) await must(db.from("live_classes").delete().in("id", gone));
  for (const { p, to } of moves) {
    if (!to) continue;
    await must(db.from("live_classes").update({
      starts_at: to.startsAt, ends_at: to.endsAt, title: r.title, topic: r.topics_covered, group_id: r.group_id, leader_id: r.instructor_id,
      status: again ? p.status : "planned",
    }).eq("id", p.id));
  }
}

/** Takes it off the timetable. Classes that happened keep their registers and recaps. */
export async function removeEntry(db: Db, userId: string, entryId: string, now = new Date()) {
  const r = await find(db, userId, entryId);
  const on = await must(db.from("live_classes").select("id").eq("schedule_id", entryId).eq("status", "on").gte("ends_at", now.toISOString()).limit(1));
  if (on?.length) throw conflict("class_on", "This class is on now. End it first.");
  await must(db.from("class_schedules").delete().eq("id", entryId));
  await must(db.from("live_classes").delete().eq("schedule_id", entryId).in("status", ["planned", "off"]));
  if (weekly(r)) await tell(db, userId, r, `${r.title} has stopped`, `There are no more classes ${whenWords(r).replace(/^Every/, "every")}.`);
  else if (Date.parse(r.ends_at) > now.getTime()) await tell(db, userId, r, `${r.title} is off`, `It was going to be ${whenWords(r)}.`);
  return { ok: true };
}

/** Calls off one class, or puts it back. */
export async function setOff(db: Db, userId: string, key: string, off: boolean, now = new Date()) {
  const r = await find(db, userId, key.split("~")[0]);
  const time = occurrences([r], now, new Date(now.getTime() + 366 * DAY)).find((t) => t.key === key.toLowerCase());
  if (!time) throw conflict("past", "That class is over, or isn't on the timetable any more.");
  const mine = { schedule_id: r.id, starts_at: time.startsAt };
  const saved = await must(db.from("live_classes").select("id, status").match(mine).maybeSingle());
  if (saved && saved.status !== "off" && saved.status !== "planned") throw conflict("class_started", "This class has already started.");
  if ((saved?.status === "off") !== off) {
    if (saved) {
      // Only if nobody started it in the meantime.
      const done = await must(db.from("live_classes").update({ status: off ? "off" : "planned" }).eq("id", saved.id).eq("status", saved.status).select("id"));
      if (!done?.length) throw conflict("class_started", "This class has already started.");
    } else {
      await must(db.from("live_classes").insert({ ...mine, company_id: r.company_id, title: r.title, topic: r.topics_covered, group_id: r.group_id, leader_id: r.instructor_id, ends_at: time.endsAt, status: "off", plan: startingPlan(time) }));
    }
    const day = whenWords({ ...r, is_recurring: false, starts_at: time.startsAt, ends_at: time.endsAt });
    await tell(db, userId, r, off ? `No ${r.title} this time` : `${r.title} is back on`, off ? `The class on ${day} is off.` : `${day}.`);
  }
  return page(db, r, now);
}
