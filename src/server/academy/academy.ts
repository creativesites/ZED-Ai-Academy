import "server-only";
import { canInTenant } from "@/lib/authz/context-server";
import type { AcademyCourseList, PeoplePage, PersonDetail, PersonRef, PersonRow, T, Today } from "../contract";
import { must, type Db } from "../db";
import { conflict, notAllowed, notFound } from "../errors";
import { memberRole } from "../account/me";
import { dayOf, occurrences } from "../classes/occurrences";
import { schedules, withLive } from "../classes/timetable";
import { payment, PAYMENT_COLUMNS, priceOf } from "../shapes";

async function requireStaff(academyId: string, userId: string) {
  if (!(await canInTenant("tenant.run", academyId, userId))) throw notAllowed("You don't work at this academy.");
}

type Profile = { id: string; full_name: string | null; email: string | null; avatar_url: string | null };
const PROFILE = "id, full_name, email, avatar_url";
const person = (p: Profile): T<typeof PersonRef> => ({
  id: p.id, name: p.full_name?.trim() || p.email?.split("@")[0] || "No name yet", email: p.email, avatarUrl: p.avatar_url,
});

export async function getToday(db: Db, userId: string, academyId: string, now = new Date()): Promise<T<typeof Today>> {
  await requireStaff(academyId, userId);
  const money = await canInTenant("tenant.money", academyId, userId);
  const [orders, rows] = await Promise.all([
    money ? must(db.from("orders").select(`${PAYMENT_COLUMNS}, courses!inner(title), profiles!inner(${PROFILE})`)
      .eq("company_id", academyId).eq("status", "pending").eq("provider", "manual").order("created_at").limit(100)) : [],
    schedules(db, [academyId]),
  ]);
  const { classes, ended } = await withLive(db, [academyId], occurrences(rows, ...dayOf(now)), now);
  return {
    payments: ((orders ?? []) as unknown as (Parameters<typeof payment>[0] & { courses: { title: string }; profiles: Profile })[])
      .map((o) => ({ payment: payment(o), person: person(o.profiles), courseTitle: o.courses.title })),
    classes, toFinish: ended,
  };
}

export async function getAcademyCourses(db: Db, userId: string, academyId: string): Promise<T<typeof AcademyCourseList>> {
  await requireStaff(academyId, userId);
  const count = (status: string) => (es: { status: string }[]) => es.filter((e) => e.status === status).length;
  const rows = await must(db.from("courses").select("id, title, status, price_type, price_amount, modules(lessons(id)), enrollments(status)")
    .eq("company_id", academyId).order("title"));
  return {
    courses: (rows ?? []).map((c) => ({
      id: c.id, title: c.title, status: c.status, price: priceOf(c),
      lessonCount: (c.modules as { lessons: unknown[] }[]).reduce((n, m) => n + m.lessons.length, 0),
      studentCount: count("active")(c.enrollments), waitingCount: count("pending_payment")(c.enrollments),
    })),
  };
}

const PAGE = 50;
type MemberRow = { role: string; profile_id: string; profiles: Profile & { enrollments: { status: string; company_id: string }[] } };

async function ownerOf(db: Db, academyId: string) {
  return (await must(db.from("companies").select("admin_id").eq("id", academyId).maybeSingle()))?.admin_id as string | null | undefined;
}
const MEMBER = `role, profile_id, profiles!inner(${PROFILE}, enrollments(status, company_id))`;
const row = (m: MemberRow, academyId: string, owner?: string | null): T<typeof PersonRow> => ({
  person: person(m.profiles), role: memberRole(m.role, m.profile_id === owner),
  // Only this academy's courses. What someone studies elsewhere is theirs.
  courseCount: m.profiles.enrollments.filter((e) => e.company_id === academyId && e.status === "active").length,
});

export async function getPeople(db: Db, userId: string, academyId: string, q = "", skip = "0"): Promise<T<typeof PeoplePage>> {
  await requireStaff(academyId, userId);
  const from = Math.max(0, Math.floor(Number(skip)) || 0);
  let query = db.from("company_members").select(MEMBER, { count: "exact" }).eq("company_id", academyId).eq("status", "active");
  // Letters, numbers and email characters only: the rest has a meaning inside an or() filter.
  const words = q.replace(/[^\p{L}\p{N}@.\- ]/gu, " ").trim();
  if (words) query = query.or(`full_name.ilike."%${words}%",email.ilike."%${words}%"`, { referencedTable: "profiles" });
  const { data, count, error, status } = await query.order("profiles(full_name)").order("profile_id").range(from, from + PAGE - 1);
  if (error && status !== 416) throw new Error(error.message); // 416 is past the last page
  const owner = await ownerOf(db, academyId);
  return { people: ((data ?? []) as unknown as MemberRow[]).map((m) => row(m, academyId, owner)), total: count ?? 0 };
}

export async function getPerson(db: Db, userId: string, academyId: string, personId: string): Promise<T<typeof PersonDetail>> {
  await requireStaff(academyId, userId);
  const member = (await must(db.from("company_members").select(MEMBER).eq("company_id", academyId).eq("profile_id", personId)
    .eq("status", "active").maybeSingle())) as unknown as MemberRow | null;
  if (!member) throw notFound("That person");
  const [owner, enrolments, progress] = await Promise.all([
    ownerOf(db, academyId),
    must(db.from("enrollments").select("status, courses!inner(id, title, modules(lessons(id)))").eq("user_id", personId)
      .eq("company_id", academyId).in("status", ["active", "pending_payment"]).order("enrolled_at", { ascending: false })),
    must(db.from("lesson_progress").select("lesson_id, lessons!inner(modules!inner(courses!inner(company_id)))")
      .eq("user_id", personId).eq("completed", true).eq("lessons.modules.courses.company_id", academyId)),
  ]);
  const done = new Set((progress ?? []).map((p) => p.lesson_id as string));
  return {
    row: row(member, academyId, owner),
    courses: ((enrolments ?? []) as unknown as { status: string; courses: { id: string; title: string; modules: { lessons: { id: string }[] }[] } }[]).map((e) => {
      const lessons = e.courses.modules.flatMap((m) => m.lessons);
      return {
        id: e.courses.id, title: e.courses.title, access: e.status === "active" ? "open" as const : "waiting" as const,
        lessonCount: lessons.length, doneCount: lessons.filter((l) => done.has(l.id)).length,
      };
    }),
  };
}

/** Opens a course for a member without a payment. */
export async function giveCourse(db: Db, userId: string, academyId: string, personId: string, courseId: string) {
  // Giving a course away is a decision about money.
  if (!(await canInTenant("tenant.money", academyId, userId))) throw notAllowed();
  const [course, member, waiting] = await Promise.all([
    must(db.from("courses").select("id").eq("id", courseId).eq("company_id", academyId).maybeSingle()),
    must(db.from("company_members").select("id").eq("company_id", academyId).eq("profile_id", personId).eq("status", "active").maybeSingle()),
    must(db.from("orders").select("id").eq("user_id", personId).eq("course_id", courseId).eq("status", "pending").eq("provider", "manual").maybeSingle()),
  ]);
  if (!course) throw notFound("That course");
  if (!member) throw notFound("That person");
  if (waiting) throw conflict("payment_waiting", "They've sent a payment for this course. Decide that first.");
  await must(db.from("enrollments").upsert(
    { user_id: personId, course_id: courseId, company_id: academyId, source: "manual_admin", status: "active" },
    { onConflict: "user_id,course_id" },
  ));
  return getPerson(db, userId, academyId, personId);
}
