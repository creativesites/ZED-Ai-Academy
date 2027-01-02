import "server-only";
import type { PastRegister, PastRegisterPage, PersonAttendance, RegisterMarks, RegisterStatus, T } from "../contract";
import { must, type Db } from "../db";
import { conflict, notFound } from "../errors";
import { iso } from "../shapes";
import { person, PROFILE, requireStaff, studentsOf, type Profile } from "../academy/members";
import { classKey } from "./rules";
import { wallTime } from "./occurrences";

/** Registers live in the website's student_attendance, one set for each held class (classroom_sessions). */
type Status = T<typeof RegisterStatus>;
const SITE = { here: "present", late: "late", away: "absent" } as const;
export const fromSite = (s: string | undefined): Status | null => (s === "present" ? "here" : s === "late" ? "late" : s ? "away" : null);
const PAGE = 40, HALF_DAY = 12 * 3_600_000;

type Session = {
  id: string; company_id: string; schedule_id: string | null; cohort_id: string | null; title: string | null; started_at: string; ended_at: string | null;
  classroom_groups: { name: string } | null; student_attendance: { status: string }[];
};
const COLUMNS = "id, company_id, schedule_id, cohort_id, title, started_at, ended_at, classroom_groups!classroom_sessions_cohort_id_fkey(name), student_attendance(status)";

/** Classes taught in the apps whose teacher hasn't checked the register yet, by session. */
async function unfinished(db: Db, sessionIds: string[]) {
  const rows = sessionIds.length ? await must(db.from("live_classes").select("session_id, schedule_id, starts_at, status, leader_id").in("session_id", sessionIds)) : [];
  return new Map((rows ?? []).map((r) => [r.session_id as string, { key: r.status === "done" ? null : classKey(r.schedule_id, r.starts_at), leader: r.leader_id as string | null }]));
}

function shape(s: Session, finish: string | null): T<typeof PastRegister> {
  const n = (x: Status) => s.student_attendance.filter((a) => fromSite(a.status) === x).length;
  return { id: s.id, title: s.title ?? "Class", group: s.classroom_groups?.name ?? null, at: iso(s.started_at), here: n("here"), late: n("late"), away: n("away"), finish };
}

/** Classes that were held, newest first. */
export async function getRegisters(db: Db, userId: string, academyId: string, before?: string, now = Date.now()) {
  await requireStaff(academyId, userId);
  let q = db.from("classroom_sessions").select(COLUMNS).eq("company_id", academyId)
    // One the website never ended is over too.
    .or(`ended_at.not.is.null,started_at.lt.${new Date(now - HALF_DAY).toISOString()}`);
  if (before && !Number.isNaN(Date.parse(before))) q = q.lt("started_at", new Date(before).toISOString());
  const rows = ((await must(q.order("started_at", { ascending: false }).limit(PAGE + 1))) ?? []) as unknown as Session[];
  const some = rows.slice(0, PAGE), open = await unfinished(db, some.map((s) => s.id));
  return { registers: some.map((s) => shape(s, open.get(s.id)?.key ?? null)), more: rows.length > PAGE };
}

async function open(db: Db, userId: string, registerId: string) {
  const s = (await must(db.from("classroom_sessions").select(COLUMNS).eq("id", registerId).maybeSingle())) as unknown as Session | null;
  if (!s) throw notFound("That register");
  await requireStaff(s.company_id, userId);
  const live = (await unfinished(db, [s.id])).get(s.id);
  if (live?.key) throw conflict("not_finished", "Finish this class first.");
  const [marks, students] = await Promise.all([
    must(db.from("student_attendance").select(`status, profiles!inner(${PROFILE})`).eq("session_id", s.id).limit(2000)), studentsOf(db, s.company_id, s.cohort_id),
  ]);
  const people = new Map<string, { person: ReturnType<typeof person>; status: Status | null }>();
  // Someone who joined since is on the list too, with no mark.
  for (const p of students) if (p.id !== live?.leader) people.set(p.id, { person: person(p), status: null });
  for (const m of (marks ?? []) as unknown as { status: string; profiles: Profile }[]) people.set(m.profiles.id, { person: person(m.profiles), status: fromSite(m.status) });
  return { s, people };
}

const pageOf = ({ s, people }: Awaited<ReturnType<typeof open>>): T<typeof PastRegisterPage> => ({
  register: shape(s, null),
  people: [...people.values()].sort((a, b) => a.person.name.localeCompare(b.person.name) || a.person.id.localeCompare(b.person.id)),
});
export const getRegister = async (db: Db, userId: string, registerId: string) => pageOf(await open(db, userId, registerId));

export async function saveRegister(db: Db, userId: string, registerId: string, body: T<typeof RegisterMarks>) {
  const { s, people } = await open(db, userId, registerId);
  await writeMarks(db, { companyId: s.company_id, scheduleId: s.schedule_id, sessionId: s.id, date: wallTime(s.started_at).date },
    body.marks.filter((m) => people.has(m.personId) && people.get(m.personId)!.status !== m.status));
  return getRegister(db, userId, registerId);
}

/** Saves marks for one held class. `scheduleId` is null once the class is off the timetable. */
export async function writeMarks(db: Db, held: { companyId: string; scheduleId: string | null; sessionId: string; date: string }, marks: { personId: string; status: Status }[]) {
  const last = new Map(marks.map((m) => [m.personId, m.status]));
  const old = new Set(((await must(db.from("student_attendance").select("profile_id").eq("session_id", held.sessionId))) ?? []).map((r) => r.profile_id as string));
  for (const status of ["here", "late", "away"] as const) {
    const ids = [...last].filter(([id, x]) => x === status && old.has(id)).map(([id]) => id);
    for (let i = 0; i < ids.length; i += 100) await must(db.from("student_attendance").update({ status: SITE[status] }).eq("session_id", held.sessionId).in("profile_id", ids.slice(i, i + 100)));
  }
  const rows = [...last].filter(([id]) => !old.has(id)).map(([id, status]) => ({
    company_id: held.companyId, schedule_id: held.scheduleId, session_id: held.sessionId, profile_id: id, date: held.date, status: SITE[status],
  }));
  if (!rows.length) return;
  // The website can have marked the same day without saying which class it was.
  await must(held.scheduleId ? db.from("student_attendance").upsert(rows, { onConflict: "schedule_id,profile_id,date" }) : db.from("student_attendance").insert(rows));
}

/** How often one person came, and their latest classes. */
export async function attendanceOf(db: Db, academyId: string, personId: string): Promise<T<typeof PersonAttendance>> {
  const rows = ((await must(db.from("student_attendance").select("status, date, classroom_sessions(id, title, started_at), class_schedules(title)")
    .eq("company_id", academyId).eq("profile_id", personId).order("date", { ascending: false }).order("created_at", { ascending: false }).limit(1000))) ?? []) as unknown as {
    status: string; date: string; classroom_sessions: { id: string; title: string | null; started_at: string } | null; class_schedules: { title: string } | null;
  }[];
  const n = (x: Status) => rows.filter((r) => fromSite(r.status) === x).length;
  return {
    here: n("here"), late: n("late"), away: n("away"),
    latest: rows.slice(0, 8).map((r) => ({
      registerId: r.classroom_sessions?.id ?? null, title: r.classroom_sessions?.title ?? r.class_schedules?.title ?? "Class",
      at: r.classroom_sessions ? iso(r.classroom_sessions.started_at) : `${r.date}T12:00:00+02:00`, status: fromSite(r.status)!,
    })),
  };
}
