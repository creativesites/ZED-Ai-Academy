import "server-only";
import { canManageCourse } from "@/lib/courses/course-auth-server";
import { pendingRequiredTutorScenarios } from "@/lib/tutor/server/required-tutor-blocks";
import type { CourseBundle, CourseCard, CourseDetail, CourseList, Lesson, T } from "../contract";
import { must, type Db } from "../db";
import { conflict, notAllowed, notFound } from "../errors";
import { ensureProfile } from "../account/me";
import { academyRef, payment, PAYMENT_COLUMNS, priceOf } from "../shapes";

const COURSE = "id, slug, title, description, thumbnail_url, level, status, price_type, price_amount, company_id, is_public_marketplace, companies!inner(id, slug, name, logo_url, primary_color, status), modules(id, title, position, lessons(id, title, position, is_preview))";

type LessonRow = { id: string; title: string; position: number; is_preview: boolean };
type ModuleRow = { id: string; title: string; position: number; lessons: LessonRow[] };
type Row = Record<string, any> & { id: string; modules: ModuleRow[] }; // eslint-disable-line @typescript-eslint/no-explicit-any
type Access = T<typeof CourseCard>["access"];

export const inOrder = <X extends { position: number }>(xs: X[] | null) => [...(xs ?? [])].sort((a, b) => a.position - b.position);
const chaptersOf = (c: Row) => inOrder(c.modules).map((m) => ({ ...m, lessons: inOrder(m.lessons) }));

const accessOf = (status?: string | null): Access => (status === "active" ? "open" : status === "pending_payment" ? "waiting" : "none");

function card(c: Row, access: Access, done: Set<string>, certificateId: string | null): T<typeof CourseCard> {
  const lessons = chaptersOf(c).flatMap((m) => m.lessons);
  const next = lessons.find((l) => !done.has(l.id));
  return {
    id: c.id, slug: c.slug, title: c.title, description: c.description, coverUrl: c.thumbnail_url, level: c.level,
    academy: academyRef(c.companies), price: priceOf(c as never), access,
    lessonCount: lessons.length, doneCount: lessons.filter((l) => done.has(l.id)).length,
    next: next ? { id: next.id, title: next.title } : null, certificateId,
  };
}

async function doneLessons(db: Db, userId: string, courseIds: string[]): Promise<Set<string>> {
  if (!courseIds.length) return new Set();
  const rows = await must(db.from("lesson_progress").select("lesson_id, lessons!inner(modules!inner(course_id))")
    .eq("user_id", userId).eq("completed", true).in("lessons.modules.course_id", courseIds));
  return new Set((rows ?? []).map((r) => r.lesson_id as string));
}

async function certificates(db: Db, userId: string, courseIds: string[]): Promise<Map<string, string>> {
  if (!courseIds.length) return new Map();
  const rows = await must(db.from("certificates").select("course_id, public_id").eq("user_id", userId).in("course_id", courseIds));
  return new Map((rows ?? []).map((r) => [r.course_id as string, r.public_id as string]));
}

export async function getMyCourses(db: Db, userId: string): Promise<T<typeof CourseList>> {
  const rows = await must(db.from("enrollments").select(`status, enrolled_at, courses!inner(${COURSE})`)
    .eq("user_id", userId).in("status", ["active", "pending_payment"]).order("enrolled_at", { ascending: false }));
  const list = (rows ?? []) as unknown as { status: string; courses: Row }[];
  const ids = list.map((r) => r.courses.id);
  const [done, certs] = await Promise.all([doneLessons(db, userId, ids), certificates(db, userId, ids)]);
  return { courses: list.map((r) => card(r.courses, accessOf(r.status), done, certs.get(r.courses.id) ?? null)) };
}

export async function browseCourses(db: Db, userId: string, q = ""): Promise<T<typeof CourseList>> {
  const [members, enrolled] = await Promise.all([
    must(db.from("company_members").select("company_id").eq("profile_id", userId).eq("status", "active")),
    must(db.from("enrollments").select("course_id").eq("user_id", userId).in("status", ["active", "pending_payment"])),
  ]);
  const academies = new Set((members ?? []).map((m) => m.company_id as string));
  const have = new Set((enrolled ?? []).map((e) => e.course_id as string));
  // Two plain queries instead of a filter built from text, so nothing a person types becomes part of a query.
  const query = () => {
    let s = db.from("courses").select(COURSE).eq("status", "published");
    if (q.trim()) s = s.ilike("title", `%${q.trim().replace(/[\\%_]/g, "\\$&")}%`);
    return s.order("title").limit(60);
  };
  const [open, own] = await Promise.all([
    must(query().eq("is_public_marketplace", true)),
    academies.size ? must(query().in("company_id", [...academies])) : [],
  ]);
  const seen = new Set<string>();
  const rows = ([...(own ?? []), ...(open ?? [])] as unknown as Row[])
    .filter((c) => c.companies.status !== "suspended" && !have.has(c.id) && !seen.has(c.id) && seen.add(c.id));
  return { courses: rows.map((c) => card(c, "none", new Set(), null)) };
}

/** One course as this person may see it: what's open, what's locked. Throws not found if they may not know it exists. */
async function view(db: Db, userId: string, courseId: string) {
  const row = (await must(db.from("courses").select(COURSE).eq("id", courseId).maybeSingle())) as unknown as Row | null;
  if (!row) throw notFound("That course");
  const [enrolment, member, manage] = await Promise.all([
    must(db.from("enrollments").select("status").eq("user_id", userId).eq("course_id", courseId).maybeSingle()),
    must(db.from("company_members").select("id").eq("company_id", row.company_id).eq("profile_id", userId).eq("status", "active").maybeSingle()),
    canManageCourse(db as never, courseId, userId),
  ]);
  const access = accessOf(enrolment?.status);
  const listed = row.status === "published" && row.companies.status !== "suspended" && (member || row.is_public_marketplace);
  if (access === "none" && !listed && !manage.allowed) throw notFound("That course");

  const chapters = chaptersOf(row);
  const locked = (chapter: number, lesson: LessonRow) =>
    !(manage.allowed || access === "open" || (access === "waiting" && chapter === 0) || (lesson.is_preview && row.status === "published"));
  return { row, access, chapters, locked, manager: manage.allowed };
}

export async function getCourse(db: Db, userId: string, courseId: string): Promise<T<typeof CourseDetail>> {
  const v = await view(db, userId, courseId);
  const [done, certs, order] = await Promise.all([
    doneLessons(db, userId, [courseId]), certificates(db, userId, [courseId]), latestPayment(db, userId, courseId),
  ]);
  return {
    course: card(v.row, v.access, done, certs.get(courseId) ?? null),
    chapters: v.chapters.map((m, i) => ({
      id: m.id, title: m.title,
      lessons: m.lessons.map((l) => ({ id: l.id, title: l.title, done: done.has(l.id), locked: v.locked(i, l) })),
    })),
    payment: order,
  };
}

export async function latestPayment(db: Db, userId: string, courseId: string) {
  const row = await must(db.from("orders").select(PAYMENT_COLUMNS).eq("user_id", userId).eq("course_id", courseId)
    .eq("provider", "manual").order("created_at", { ascending: false }).limit(1).maybeSingle());
  return row ? payment(row as never) : null;
}

export async function startFreeCourse(db: Db, userId: string, courseId: string) {
  const v = await view(db, userId, courseId);
  if (v.access === "open") return getCourse(db, userId, courseId);
  if (v.row.status !== "published" || priceOf(v.row as never)) throw notAllowed("This course isn't free.");
  // An academy can take a course back. Starting it again would undo that.
  const before = await must(db.from("enrollments").select("status").eq("user_id", userId).eq("course_id", courseId).maybeSingle());
  if (before?.status === "revoked") throw notAllowed("Your academy closed this course for you. Ask them to open it.");
  await ensureProfile(db, userId);
  await must(db.from("enrollments").upsert(
    { user_id: userId, course_id: courseId, company_id: v.row.company_id, source: "individual_purchase", status: "active" },
    { onConflict: "user_id,course_id" },
  ));
  return getCourse(db, userId, courseId);
}

async function loadLessons(db: Db, userId: string, courseId: string, lessons: LessonRow[], done: Set<string>): Promise<T<typeof Lesson>[]> {
  if (!lessons.length) return [];
  const ids = lessons.map((l) => l.id);
  const [blocks, quizzes] = await Promise.all([
    must(db.from("content_blocks").select("id, lesson_id, type, position, content").in("lesson_id", ids).order("position").limit(5000)),
    must(db.from("quizzes").select("id, lesson_id, title, pass_threshold, max_attempts, quiz_questions(id, question, options, correct_indices, position)").in("lesson_id", ids)),
  ]);
  const quizIds = (quizzes ?? []).map((q) => q.id as string);
  const attempts = quizIds.length
    ? await must(db.from("quiz_attempts").select("quiz_id, score, passed").eq("user_id", userId).in("quiz_id", quizIds))
    : [];
  const needsTutor = new Set((await Promise.all(ids.map(async (id) =>
    ((await pendingRequiredTutorScenarios(db as never, id, userId)).length ? id : null)))).filter(Boolean));

  return lessons.map((l) => {
    const quiz = (quizzes ?? []).find((q) => q.lesson_id === l.id);
    const mine = (attempts ?? []).filter((a) => a.quiz_id === quiz?.id);
    const passed = mine.some((a) => a.passed);
    const questions = inOrder((quiz?.quiz_questions ?? []) as { id: string; question: string; options: unknown; correct_indices: number[]; position: number }[]);
    return {
      id: l.id, courseId, title: l.title, done: done.has(l.id), needsTutor: needsTutor.has(l.id),
      // Quizzes come separately, below.
      blocks: (blocks ?? []).filter((b) => b.lesson_id === l.id && b.type !== "quiz")
        .map((b) => ({ id: b.id, type: b.type, content: (b.content ?? {}) as Record<string, unknown> })),
      quiz: quiz && questions.length ? {
        id: quiz.id, title: quiz.title ?? "Check what you know", passMark: quiz.pass_threshold, passed,
        attemptsLeft: passed || !quiz.max_attempts ? null : Math.max(0, quiz.max_attempts - mine.length),
        bestScore: mine.length ? Math.max(...mine.map((a) => a.score as number)) : null,
        questions: questions.map((q) => ({
          id: q.id, text: q.question, several: q.correct_indices.length > 1,
          options: Array.isArray(q.options) ? q.options.map(String) : [],
        })),
      } : null,
    };
  });
}

/** The course a lesson belongs to, if this person may open the lesson. */
export async function openLesson(db: Db, userId: string, lessonId: string) {
  const at = await must(db.from("lessons").select("id, modules!inner(course_id)").eq("id", lessonId).maybeSingle());
  if (!at) throw notFound("That lesson");
  const courseId = (at.modules as unknown as { course_id: string }).course_id;
  const v = await view(db, userId, courseId);
  const chapter = v.chapters.findIndex((m) => m.lessons.some((l) => l.id === lessonId));
  const lesson = v.chapters[chapter].lessons.find((l) => l.id === lessonId)!;
  if (v.locked(chapter, lesson)) throw notAllowed(v.access === "waiting" ? "This opens when the academy confirms your payment." : "Get this course to open the lesson.");
  return { ...v, courseId, lesson };
}

export async function getLesson(db: Db, userId: string, lessonId: string) {
  const { courseId, lesson } = await openLesson(db, userId, lessonId);
  return (await loadLessons(db, userId, courseId, [lesson], await doneLessons(db, userId, [courseId])))[0];
}

export async function downloadCourse(db: Db, userId: string, courseId: string): Promise<T<typeof CourseBundle>> {
  const v = await view(db, userId, courseId);
  if (v.access === "none" && !v.manager) throw conflict("not_enrolled", "Get this course before you download it.");
  const [detail, done] = await Promise.all([getCourse(db, userId, courseId), doneLessons(db, userId, [courseId])]);
  const open = v.chapters.flatMap((m, i) => m.lessons.filter((l) => !v.locked(i, l)));
  return { detail, lessons: await loadLessons(db, userId, courseId, open, done) };
}
