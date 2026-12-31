import "server-only";
import { createHash } from "node:crypto";
import type { z } from "zod";
import type { BlockEdit, CourseDraft, CourseEdit, LessonEdit, Outline, PracticeDraft, StudioCourse, StudioLesson, StudioQuiz } from "../contract";
import { must, type Db } from "../db";
import { conflict, invalid, notAllowed, notFound } from "../errors";
import { ensureProfile } from "../account/me";
import { requireStaff } from "../academy/members";
import { inOrder } from "../learning/courses";
import { priceOf } from "../shapes";
import { canManageCourse } from "@/lib/courses/course-auth-server";
import { normalizeCourseSlug } from "@/lib/courses/course-routes";
import { ALL_SKILL_PACKS } from "@/lib/tutor/scenario";
import { toHtml, toPlain } from "./richtext";

type T<S extends z.ZodType> = z.infer<S>;
type CourseRow = {
  id: string; title: string; description: string | null; status: "draft" | "published" | "archived";
  price_type: string | null; price_amount: number | null; company_id: string | null;
};
type LessonRow = { id: string; title: string; position: number; is_preview: boolean; content_blocks: { type: string }[] };
type ModuleRow = { id: string; title: string; position: number; lessons: LessonRow[] };
type BlockRow = { id: string; type: string; position: number; content: Record<string, unknown> | null };

/** The course, if this person may change it. */
async function mine(db: Db, userId: string, courseId: string): Promise<CourseRow> {
  const { allowed, course } = await canManageCourse(db as never, courseId, userId);
  if (!course) throw notFound("That course");
  if (!allowed) throw notAllowed("You can't change this course.");
  const row = await must(db.from("courses").select("id, title, description, status, price_type, price_amount, company_id").eq("id", courseId).maybeSingle());
  if (!row) throw notFound("That course");
  return row as CourseRow;
}

const locked = (c: CourseRow) => c.price_type === "subscription_only" || c.price_type === "both";

async function modulesOf(db: Db, courseId: string): Promise<ModuleRow[]> {
  const rows = await must(db.from("modules").select("id, title, position, lessons(id, title, position, is_preview, content_blocks(type))")
    .eq("course_id", courseId));
  return inOrder((rows ?? []) as unknown as ModuleRow[]).map((m) => ({ ...m, lessons: inOrder(m.lessons) }));
}

/** Sessions with the tutor that a lesson of this course may use. */
async function practicesFor(db: Db, course: CourseRow): Promise<{ id: string; title: string; style: string }[]> {
  const q = () => db.from("practice_scenarios").select("id, title, style").eq("status", "published").order("title").limit(100);
  const [own, shared] = await Promise.all([
    must(q().eq("visibility", "course").eq("course_id", course.id)),
    course.company_id ? must(q().eq("visibility", "tenant_library").eq("company_id", course.company_id)) : [],
  ]);
  return [...(own ?? []), ...(shared ?? [])];
}

export async function getStudioCourse(db: Db, userId: string, courseId: string): Promise<T<typeof StudioCourse>> {
  const course = await mine(db, userId, courseId);
  const [modules, practices] = await Promise.all([modulesOf(db, courseId), practicesFor(db, course)]);
  return {
    id: course.id, title: course.title, description: course.description, status: course.status,
    price: priceOf(course), priceLocked: locked(course),
    chapters: modules.map((m) => ({
      id: m.id, title: m.title,
      lessons: m.lessons.map((l) => ({ id: l.id, title: l.title, parts: l.content_blocks.length })),
    })),
    practices: practices.map((p) => ({ id: p.id, title: p.title })),
  };
}

export async function createCourse(db: Db, userId: string, academyId: string, body: T<typeof CourseDraft>) {
  await requireStaff(academyId, userId);
  await ensureProfile(db, userId);
  const base = normalizeCourseSlug(body.title) || "course";
  let slug = base;
  for (let n = 1; (await must(db.from("courses").select("id").eq("slug", slug).maybeSingle())); n++) slug = `${base}-${n}`;
  const made = await must(db.from("courses").insert({
    title: body.title, slug, company_id: academyId, instructor_id: userId, price_type: "free", price_amount: null, status: "draft",
  }).select("id").single());
  const courseId = (made as { id: string }).id;
  // Somewhere to put the first lesson.
  await must(db.from("modules").insert({ course_id: courseId, title: "Chapter 1", position: 1 }));
  return getStudioCourse(db, userId, courseId);
}

export async function saveStudioCourse(db: Db, userId: string, courseId: string, body: T<typeof CourseEdit>) {
  const course = await mine(db, userId, courseId);
  await must(db.from("courses").update({
    title: body.title, description: body.description || null,
    ...(locked(course) ? {} : body.amount ? { price_type: "one_time", price_amount: body.amount } : { price_type: "free", price_amount: null }),
  }).eq("id", courseId));
  return getStudioCourse(db, userId, courseId);
}

export async function setPublished(db: Db, userId: string, courseId: string, published: boolean) {
  await mine(db, userId, courseId);
  if (published) {
    const lessons = (await modulesOf(db, courseId)).flatMap((m) => m.lessons);
    if (!lessons.length) throw invalid("Add at least one lesson before publishing.");
    const empty = lessons.filter((l) => !l.content_blocks.length);
    if (empty.length) {
      const names = empty.slice(0, 3).map((l) => `“${l.title}”`).join(", ");
      throw invalid(`${names}${empty.length > 3 ? " and others" : ""} ${empty.length === 1 ? "has" : "have"} nothing in ${empty.length === 1 ? "it" : "them"} yet.`);
    }
  }
  await must(db.from("courses").update({ status: published ? "published" : "draft" }).eq("id", courseId));
  return getStudioCourse(db, userId, courseId);
}

/** Refuses to delete lessons students have already worked through. Their record would go with them. */
async function unused(db: Db, lessons: LessonRow[]) {
  if (!lessons.length) return;
  const ids = lessons.map((l) => l.id);
  const [progress, quizzes] = await Promise.all([
    must(db.from("lesson_progress").select("lesson_id").in("lesson_id", ids).limit(1)),
    must(db.from("quizzes").select("lesson_id, quiz_attempts(id)").in("lesson_id", ids)),
  ]);
  const used = progress?.[0]?.lesson_id ?? (quizzes ?? []).find((q) => (q.quiz_attempts as unknown[]).length)?.lesson_id;
  if (used) throw conflict("in_use", `Students have started “${lessons.find((l) => l.id === used)?.title}”, so it can't be deleted.`);
}

export async function saveOutline(db: Db, userId: string, courseId: string, body: T<typeof Outline>) {
  await mine(db, userId, courseId);
  const modules = await modulesOf(db, courseId);
  const lessons = new Map(modules.flatMap((m) => m.lessons.map((l) => [l.id, l])));
  const chapters = new Set(modules.map((m) => m.id));
  const removed = new Set(body.removed);
  const kept = [...body.chapters.map((c) => c.id), ...body.chapters.flatMap((c) => c.lessons.map((l) => l.id))].filter((v): v is string => !!v);
  const known = (v: string) => chapters.has(v) || lessons.has(v);
  if (new Set(kept).size !== kept.length || kept.some((v) => !known(v) || removed.has(v))
      || [...chapters, ...lessons.keys()].some((v) => !kept.includes(v) && !removed.has(v))) {
    throw conflict("changed", "This course was changed somewhere else. Pull down to refresh, then try again.");
  }
  const gone = [...removed].filter((v) => lessons.has(v)).map((v) => lessons.get(v)!);
  await unused(db, gone);

  for (const [i, chapter] of body.chapters.entries()) {
    let moduleId = chapter.id;
    if (moduleId) {
      await must(db.from("modules").update({ title: chapter.title, position: i + 1 }).eq("id", moduleId));
    } else {
      const made = await must(db.from("modules").insert({ course_id: courseId, title: chapter.title, position: i + 1 }).select("id").single());
      moduleId = (made as { id: string }).id;
    }
    for (const [j, lesson] of chapter.lessons.entries()) {
      const row = { module_id: moduleId, title: lesson.title, position: j + 1 };
      await must(lesson.id ? db.from("lessons").update(row).eq("id", lesson.id) : db.from("lessons").insert(row));
    }
  }
  if (gone.length) await must(db.from("lessons").delete().in("id", gone.map((l) => l.id)));
  const emptied = [...removed].filter((v) => chapters.has(v));
  if (emptied.length) await must(db.from("modules").delete().in("id", emptied));
  return getStudioCourse(db, userId, courseId);
}

export async function addPractice(db: Db, userId: string, courseId: string, body: T<typeof PracticeDraft>) {
  const course = await mine(db, userId, courseId);
  if (!course.company_id) throw invalid("This course isn't part of an academy.");
  const persona = await must(db.from("ai_personas").select("id").eq("company_id", course.company_id).eq("is_active", true)
    .order("created_at").limit(1).maybeSingle());
  await must(db.from("practice_scenarios").insert({
    company_id: course.company_id, course_id: courseId, persona_id: (persona as { id: string } | null)?.id ?? null,
    skill_pack: ALL_SKILL_PACKS.find((p) => p === "general-tutor") ?? ALL_SKILL_PACKS[0],
    title: body.title, goal: body.goal, max_minutes: body.minutes, allowed_modes: ["voice", "text"],
    visibility: "course", style: "guided_lesson", status: "published", created_by: userId,
  }));
  return getStudioCourse(db, userId, courseId);
}

// ── A lesson ──────────────────────────────────────────────────────────────────

/** What the app can edit, and every field it knows about. Anything else in a block makes it read only. */
const FIELDS: Record<string, string[]> = {
  text: ["html"],
  video: ["youtube_id", "title"],
  key_takeaway: ["title", "points"],
  checklist: ["title", "items"],
  steps: ["title", "steps"],
  callout: ["title", "body", "variant"],
  tutor_session: ["scenarioId", "style", "required", "title", "intro"],
};

const str = (v: unknown) => v === undefined || v === null || typeof v === "string";
const strings = (v: unknown) => v === undefined || (Array.isArray(v) && v.every((x) => typeof x === "string"));

function shown(block: BlockRow): { id: string; type: string; editable: boolean; content: Record<string, unknown> } {
  const c = block.content ?? {};
  const out = (editable: boolean, content: Record<string, unknown> = c) => ({ id: block.id, type: block.type, editable, content });
  const fields = FIELDS[block.type];
  if (!fields || Object.keys(c).some((k) => !fields.includes(k))) return out(false);
  if (block.type === "text") {
    const text = str(c.html) ? toPlain((c.html as string) ?? "") : null;
    return text === null ? out(false) : out(true, { text });
  }
  if (block.type === "steps") {
    const ok = c.steps === undefined || (Array.isArray(c.steps) && c.steps.every((s) =>
      s && typeof s === "object" && Object.keys(s).every((k) => k === "title" || k === "body") && str(s.title) && str(s.body)));
    return out(ok && str(c.title));
  }
  if (!str(c.title) || !strings(c.points) || !strings(c.items) || !str(c.body) || !str(c.intro)) return out(false);
  return out(true);
}

const clean = (v: unknown, max = 4000) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const lines = (v: unknown) => (Array.isArray(v) ? v.map((x) => clean(x, 600)).filter(Boolean).slice(0, 40) : []);
const optional = (key: string, value: string) => (value ? { [key]: value } : {});

/** A video's id, from the id itself or any of the usual YouTube addresses. */
export function videoId(v: string): string | null {
  return /^[\w-]{11}$/.test(v) ? v : /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})(?![\w-])/.exec(v)?.[1] ?? null;
}

/** Turns what the app sent into what is stored. Says plainly what is missing. */
function stored(type: string, c: Record<string, unknown>, practices: { id: string; style: string }[]): Record<string, unknown> {
  const title = clean(c.title, 160);
  switch (type) {
    case "text": {
      const html = toHtml(clean(c.text, 40_000));
      if (!html) throw invalid("One of the text parts is empty.");
      return { html };
    }
    case "video": {
      const id = videoId(clean(c.youtube_id, 200));
      if (!id) throw invalid("Paste a YouTube link for the video.");
      return { youtube_id: id, ...optional("title", title) };
    }
    case "key_takeaway": {
      const points = lines(c.points);
      if (!points.length) throw invalid("Write at least one thing to remember.");
      return { ...optional("title", title), points };
    }
    case "checklist": {
      const items = lines(c.items);
      if (!items.length) throw invalid("Write at least one thing on the checklist.");
      return { ...optional("title", title), items };
    }
    case "steps": {
      const steps = (Array.isArray(c.steps) ? c.steps : [])
        .map((s: { title?: unknown; body?: unknown }) => ({ title: clean(s?.title, 160), body: clean(s?.body, 2000) }))
        .filter((s) => s.title || s.body).slice(0, 30);
      if (!steps.length) throw invalid("Write at least one step.");
      return { ...optional("title", title), steps };
    }
    case "callout": {
      const body = clean(c.body);
      if (!body) throw invalid("One of the notes is empty.");
      const variant = ["tip", "warning", "info", "success"].includes(c.variant as string) ? c.variant : "tip";
      return { variant, ...optional("title", title), body };
    }
    case "tutor_session": {
      const practice = practices.find((p) => p.id === c.scenarioId);
      if (!practice) throw invalid("Choose a session for the tutor part.");
      return {
        scenarioId: practice.id, style: practice.style, required: c.required === true,
        ...optional("title", title), ...optional("intro", clean(c.intro, 600)),
      };
    }
    default:
      throw invalid("That kind of part can only be made on the website.");
  }
}

async function loadLesson(db: Db, userId: string, lessonId: string) {
  const lesson = await must(db.from("lessons").select("id, title, is_preview, modules!inner(course_id)").eq("id", lessonId).maybeSingle());
  if (!lesson) throw notFound("That lesson");
  const l = lesson as unknown as { id: string; title: string; is_preview: boolean; modules: { course_id: string } };
  const course = await mine(db, userId, l.modules.course_id);
  const [blocks, quiz] = await Promise.all([
    must(db.from("content_blocks").select("id, type, position, content").eq("lesson_id", lessonId).order("position")),
    must(db.from("quizzes").select("id, pass_threshold, quiz_questions(id, question, options, correct_indices, explanation, position)")
      .eq("lesson_id", lessonId).order("created_at").limit(1).maybeSingle()),
  ]);
  return { lesson: l, course, blocks: (blocks ?? []) as BlockRow[], quiz: quiz as unknown as QuizRow | null };
}

type QuizRow = {
  id: string; pass_threshold: number;
  quiz_questions: { id: string; question: string; options: unknown; correct_indices: number[]; explanation: string | null; position: number }[];
};

function view({ lesson, course, blocks, quiz }: Awaited<ReturnType<typeof loadLesson>>): T<typeof StudioLesson> {
  const questions = inOrder(quiz?.quiz_questions ?? []);
  const content = {
    title: lesson.title, preview: lesson.is_preview,
    blocks: blocks.filter((b) => b.type !== "quiz").map(shown),
    quiz: quiz && questions.length ? {
      passMark: quiz.pass_threshold,
      questions: questions.map((q) => ({
        id: q.id, text: q.question, options: Array.isArray(q.options) ? q.options.map(String) : [],
        right: q.correct_indices, why: q.explanation,
      })),
    } : null,
  };
  const rev = createHash("sha256").update(JSON.stringify(content)).digest("hex").slice(0, 24);
  return { id: lesson.id, courseId: course.id, rev, ...content };
}

export async function getStudioLesson(db: Db, userId: string, lessonId: string) {
  return view(await loadLesson(db, userId, lessonId));
}

export async function saveStudioLesson(db: Db, userId: string, lessonId: string, body: T<typeof LessonEdit>) {
  const at = await loadLesson(db, userId, lessonId);
  if (view(at).rev !== body.rev) throw conflict("changed", "This lesson was changed somewhere else. Go back, open it again and make your change.");

  // Work everything out before writing anything, so a mistake leaves the lesson as it was.
  const practices = await practicesFor(db, at.course);
  const existing = new Map(at.blocks.filter((b) => b.type !== "quiz").map((b) => [b.id, b]));
  const seen = new Set<string>();
  const blocks = body.blocks.map((b: T<typeof BlockEdit>) => {
    const old = b.id ? existing.get(b.id) : undefined;
    if (b.id && (!old || old.type !== b.type || seen.has(b.id))) throw invalid("Something in this lesson didn't match. Open it again.");
    if (b.id) seen.add(b.id);
    if (!b.content) {
      if (!old) throw invalid("A new part has nothing in it.");
      return { id: old.id, type: old.type, content: null };
    }
    if (old && !shown(old).editable) throw invalid("That part can only be changed on the website.");
    return { id: b.id, type: b.type, content: stored(b.type, b.content, practices) };
  });
  const quiz = body.quiz ? checked(body.quiz, at.quiz) : null;
  if (!quiz && at.quiz) await unattempted(db, at.quiz.id);

  await must(db.from("lessons").update({ title: body.title, is_preview: body.preview }).eq("id", lessonId));
  const dropped = [...existing.keys()].filter((id) => !seen.has(id));
  if (dropped.length) await must(db.from("content_blocks").delete().in("id", dropped));
  for (const [i, b] of blocks.entries()) {
    const position = i + 1;
    await must(b.id
      ? db.from("content_blocks").update({ position, ...(b.content ? { content: b.content } : {}) }).eq("id", b.id)
      : db.from("content_blocks").insert({ lesson_id: lessonId, type: b.type, position, content: b.content }));
  }
  await saveQuiz(db, lessonId, at, quiz, blocks.length + 1);
  return view(await loadLesson(db, userId, lessonId));
}

function checked(quiz: T<typeof StudioQuiz>, old: QuizRow | null) {
  const ids = new Set((old?.quiz_questions ?? []).map((q) => q.id));
  for (const q of quiz.questions) {
    if (q.id && !ids.has(q.id)) throw invalid("Something in this quiz didn't match. Open the lesson again.");
    if (q.right.some((r) => r >= q.options.length) || new Set(q.right).size !== q.right.length) throw invalid(`Mark the right answer for “${q.text}”.`);
  }
  return quiz;
}

async function unattempted(db: Db, quizId: string) {
  const taken = await must(db.from("quiz_attempts").select("id").eq("quiz_id", quizId).limit(1));
  if (taken?.length) throw conflict("in_use", "Students have already taken this quiz, so it can't be removed.");
}

async function saveQuiz(db: Db, lessonId: string, at: Awaited<ReturnType<typeof loadLesson>>, quiz: T<typeof StudioQuiz> | null, position: number) {
  const marker = at.blocks.find((b) => b.type === "quiz");
  if (!quiz) {
    if (at.quiz) await must(db.from("quizzes").delete().eq("id", at.quiz.id));
    if (marker) await must(db.from("content_blocks").delete().eq("id", marker.id));
    return;
  }
  let quizId = at.quiz?.id;
  if (quizId) {
    await must(db.from("quizzes").update({ pass_threshold: quiz.passMark }).eq("id", quizId));
  } else {
    const made = await must(db.from("quizzes").insert({ lesson_id: lessonId, title: "Quiz", pass_threshold: quiz.passMark, max_attempts: 3 }).select("id").single());
    quizId = (made as { id: string }).id;
  }
  const kept = new Set(quiz.questions.map((q) => q.id));
  const dropped = (at.quiz?.quiz_questions ?? []).filter((q) => !kept.has(q.id)).map((q) => q.id);
  if (dropped.length) await must(db.from("quiz_questions").delete().in("id", dropped));
  for (const [i, q] of quiz.questions.entries()) {
    const row = { quiz_id: quizId, question: q.text, options: q.options, correct_indices: [...q.right].sort(), explanation: q.why || null, position: i + 1 };
    await must(q.id ? db.from("quiz_questions").update(row).eq("id", q.id) : db.from("quiz_questions").insert(row));
  }
  await must(marker
    ? db.from("content_blocks").update({ position }).eq("id", marker.id)
    : db.from("content_blocks").insert({ lesson_id: lessonId, type: "quiz", position, content: { quiz_id: quizId } }));
}

