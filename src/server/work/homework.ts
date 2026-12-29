import "server-only";
import { DEFAULT_TIMEZONE, formatDateTimeInTimezone } from "@/lib/time/weekdays";
import type { Answer, AnswerDraft, Criterion, Homework, HomeworkDraft, HomeworkPage, HomeworkRow, MarkingPage, Mark, T } from "../contract";
import { must, type Db } from "../db";
import { ApiError, conflict, notFound } from "../errors";
import { iso } from "../shapes";
import { person, placesOf, PROFILE, requireGroup, requireStaff, studentsOf, tellPeople, type Profile } from "../academy/members";
import { dropFiles, fileRefs, keyOf, takeUpload, type Stored } from "./storage";

/** The website's classroom_assignments and classroom_assignment_submissions. Both apps and the site show the same homework. */
type File = { name: string; url: string; size?: number; type?: string };
type Row = {
  id: string; company_id: string; cohort_id: string | null; title: string; description: string | null; due_date: string; max_points: number | null;
  submission_type: string | null; attachments: File[] | null; rubric: { title?: string; points?: number; description?: string }[] | null; is_published: boolean;
  classroom_groups: { name: string } | null; companies: { slug: string };
};
const COLUMNS = "id, company_id, cohort_id, title, description, due_date, max_points, submission_type, attachments, rubric, is_published, classroom_groups(name), companies!inner(slug)";
type Sent = {
  id: string; assignment_id: string; student_id: string; submission_text: string | null; repo_url: string | null; file_url: string | null; file_name: string | null;
  file_size_bytes: number | null; status: string; grade: number | string | null; feedback: string | null; submitted_at: string; graded_at: string | null;
};
const SENT = "id, assignment_id, student_id, submission_text, repo_url, file_url, file_name, file_size_bytes, status, grade, feedback, submitted_at, graded_at";

const ACCEPTS = { file: "file", link: "link", file_or_link: "both" } as const;
const accepts = (r: Row) => ACCEPTS[r.submission_type as keyof typeof ACCEPTS] ?? "both";
const stored = (r: Row): Stored[] => (Array.isArray(r.attachments) ? r.attachments : []).map((f) => ({ url: f.url, name: f.name, size: f.size ?? 0 }));
const criteria = (r: Row): T<typeof Criterion>[] => (Array.isArray(r.rubric) ? r.rubric : []).map((c) => ({
  title: String(c.title ?? ""), points: Math.max(0, Math.round(Number(c.points) || 0)), note: c.description || null,
}));
const stateOf = (s: Sent | null | undefined): T<typeof Homework>["state"] =>
  !s ? "todo" : s.status === "graded" ? "marked" : s.status === "resubmit_requested" ? "again" : "sent";
const gradeOf = (s: Sent | null | undefined) => (s?.status === "graded" && s.grade !== null ? Number(s.grade) : null);
const fileOf = (s: Sent): Stored => ({ url: s.file_url, name: s.file_name, size: s.file_size_bytes });
const answer = (s: Sent, due: string, ref: Awaited<ReturnType<typeof fileRefs>>): T<typeof Answer> => ({
  id: s.id, text: s.submission_text, link: s.repo_url, file: ref(fileOf(s)), sentAt: iso(s.submitted_at),
  late: s.status === "late" || (s.status === "graded" && Date.parse(s.submitted_at) > Date.parse(due)),
  state: stateOf(s), grade: gradeOf(s), feedback: s.feedback, markedAt: s.graded_at && iso(s.graded_at),
});

async function find(db: Db, homeworkId: string) {
  const r = (await must(db.from("classroom_assignments").select(COLUMNS).eq("id", homeworkId).maybeSingle())) as unknown as Row | null;
  if (!r) throw notFound("That homework");
  return r;
}

// ---- students ----

const card = (r: Row, s: Sent | null | undefined): T<typeof Homework> => ({
  id: r.id, title: r.title, academyId: r.company_id, group: r.classroom_groups?.name ?? null, dueAt: iso(r.due_date),
  points: r.max_points ?? 100, state: stateOf(s), grade: gradeOf(s),
});

export async function getHomework(db: Db, userId: string) {
  const { ids, open } = await placesOf(db, userId);
  if (!ids.length) return { homework: [] };
  const [rows, mine] = await Promise.all([
    must(db.from("classroom_assignments").select(COLUMNS).in("company_id", ids).eq("is_published", true).order("due_date", { ascending: false }).limit(300)),
    must(db.from("classroom_assignment_submissions").select(SENT).eq("student_id", userId).in("company_id", ids).limit(1000)),
  ]);
  const sent = new Map((mine as Sent[]).map((s) => [s.assignment_id, s]));
  return { homework: (rows as unknown as Row[]).filter((r) => open(r.cohort_id)).map((r) => card(r, sent.get(r.id))).reverse() };
}

async function findMine(db: Db, userId: string, homeworkId: string) {
  const [r, places] = await Promise.all([find(db, homeworkId), placesOf(db, userId)]);
  if (!r.is_published || !places.ids.includes(r.company_id) || !places.open(r.cohort_id)) throw notFound("That homework");
  return { r, s: (await must(db.from("classroom_assignment_submissions").select(SENT).match({ assignment_id: homeworkId, student_id: userId }).maybeSingle())) as Sent | null };
}

export async function openHomework(db: Db, userId: string, homeworkId: string): Promise<T<typeof HomeworkPage>> {
  const { r, s } = await findMine(db, userId, homeworkId);
  const files = stored(r), ref = await fileRefs(db, s ? [...files, fileOf(s)] : files);
  return {
    homework: card(r, s), text: r.description, files: files.flatMap((f) => ref(f) ?? []), criteria: criteria(r), accepts: accepts(r),
    answer: s && answer(s, r.due_date, ref),
  };
}

export async function sendHomework(db: Db, userId: string, homeworkId: string, a: T<typeof AnswerDraft>) {
  const { r, s } = await findMine(db, userId, homeworkId), takes = accepts(r);
  if (s?.status === "graded") throw conflict("already_marked", "This has been marked. Ask your teacher if you want to send it again.");
  if (a.upload && takes === "link") throw conflict("link_only", "Your teacher asked for a link, not a file.");
  if (a.link && takes === "file") throw conflict("file_only", "Your teacher asked for a file, not a link.");
  const size = a.upload ? await takeUpload(db, userId, r.company_id, "answer", a.upload) : 0;
  const file: Pick<Sent, "file_url" | "file_name" | "file_size_bytes"> = a.upload ? { file_url: a.upload.path, file_name: a.upload.name, file_size_bytes: size }
    : a.keepFile && s?.file_url ? { file_url: s.file_url, file_name: s.file_name, file_size_bytes: s.file_size_bytes }
    : { file_url: null, file_name: null, file_size_bytes: 0 };
  if (!file.file_url && !a.link && !a.text) throw new ApiError(400, "empty", "Add a file, a link or some words first.");
  const now = new Date();
  const row = {
    assignment_id: r.id, student_id: userId, company_id: r.company_id, submission_text: a.text || null, repo_url: a.link, ...file,
    // Another try that the teacher asked for isn't late.
    status: s?.status === "resubmit_requested" || now <= new Date(r.due_date) ? "submitted" : "late",
    grade: null, submitted_at: now.toISOString(),
  };
  if (s) {
    // Only if nobody marked it in the meantime.
    const changed = await must(db.from("classroom_assignment_submissions").update(row).eq("id", s.id).neq("status", "graded").select("id"));
    if (!changed?.length) throw conflict("already_marked", "This was marked just now. Look at it before you send it again.");
    if (s.file_url && s.file_url !== file.file_url) await dropFiles(db, [s.file_url]);
  } else await must(db.from("classroom_assignment_submissions").upsert(row, { onConflict: "assignment_id,student_id" }));
  return openHomework(db, userId, homeworkId);
}

// ---- staff ----

async function findForStaff(db: Db, userId: string, homeworkId: string) {
  const r = await find(db, homeworkId);
  await requireStaff(r.company_id, userId);
  return r;
}
const isWaiting = (s: { status: string }) => s.status === "submitted" || s.status === "late";
const rowOf = (r: Row, students: number, sent: { status: string }[]): T<typeof HomeworkRow> => ({
  id: r.id, title: r.title, group: r.classroom_groups?.name ?? null, groupId: r.cohort_id, dueAt: iso(r.due_date), points: r.max_points ?? 100,
  studentCount: students, sentCount: sent.length, toMarkCount: sent.filter(isWaiting).length, shared: r.is_published,
});

export async function getHomeworkToMark(db: Db, userId: string, academyId: string) {
  await requireStaff(academyId, userId);
  const [rows, everyone, groups] = await Promise.all([
    must(db.from("classroom_assignments").select(`${COLUMNS}, classroom_assignment_submissions(status)`).eq("company_id", academyId).order("due_date", { ascending: false }).limit(200)),
    studentsOf(db, academyId, null),
    must(db.from("classroom_group_members").select("group_id, profile_id, classroom_groups!inner(company_id)").eq("classroom_groups.company_id", academyId)),
  ]);
  const learners = new Set(everyone.map((p) => p.id));
  const inGroup = (id: string) => (groups ?? []).filter((g) => g.group_id === id && learners.has(g.profile_id)).length;
  return {
    homework: (rows as unknown as (Row & { classroom_assignment_submissions: { status: string }[] })[])
      .map((r) => rowOf(r, r.cohort_id ? inGroup(r.cohort_id) : everyone.length, r.classroom_assignment_submissions)),
  };
}

export async function getMarking(db: Db, userId: string, homeworkId: string): Promise<T<typeof MarkingPage>> {
  const r = await findForStaff(db, userId, homeworkId);
  const [students, rows] = await Promise.all([
    studentsOf(db, r.company_id, r.cohort_id),
    must(db.from("classroom_assignment_submissions").select(`${SENT}, profiles!classroom_assignment_submissions_student_id_fkey(${PROFILE})`).eq("assignment_id", r.id).limit(2000)),
  ]);
  const sent = rows as unknown as (Sent & { profiles: Profile })[], byId = new Map(sent.map((s) => [s.student_id, s]));
  const set = new Set(students.map((p) => p.id)), files = stored(r), ref = await fileRefs(db, [...files, ...sent.map(fileOf)]);
  // Someone who sent it and then left the group still has work to mark.
  const all = [...students, ...sent.filter((s) => !set.has(s.student_id)).map((s) => s.profiles)];
  return {
    row: rowOf(r, all.length, sent), text: r.description, files: files.flatMap((f) => ref(f) ?? []), criteria: criteria(r), accepts: accepts(r),
    answers: all.map((p) => { const s = byId.get(p.id); return { person: person(p), answer: s ? answer(s, r.due_date, ref) : null }; }),
  };
}

const KIND = { file: "file", link: "link", both: "file_or_link" } as const;
async function draft(db: Db, userId: string, academyId: string, d: T<typeof HomeworkDraft>, before: File[]) {
  await requireGroup(db, academyId, d.groupId);
  const keep = before.filter((f) => d.keep.includes(keyOf(f.url)));
  const added = await Promise.all(d.uploads.map(async (u) => ({ name: u.name, url: u.path, size: await takeUpload(db, userId, academyId, "homework", u) })));
  return {
    title: d.title, description: d.text || null, cohort_id: d.groupId, due_date: d.dueAt, max_points: d.points, is_published: d.shared, submission_type: KIND[d.accepts],
    attachments: [...keep, ...added],
    rubric: d.criteria.filter((c) => c.title).map((c, i) => ({ id: `c${i + 1}`, title: c.title, points: c.points, description: c.note ?? "" })),
  };
}

export async function setHomework(db: Db, userId: string, academyId: string, d: T<typeof HomeworkDraft>) {
  await requireStaff(academyId, userId);
  const row = await draft(db, userId, academyId, d, []);
  const made = await must(db.from("classroom_assignments").insert({ ...row, company_id: academyId, author_id: userId }).select("id").single());
  const page = await getMarking(db, userId, made!.id);
  if (d.shared) await announce(db, userId, page, academyId);
  return page;
}

async function announce(db: Db, userId: string, page: T<typeof MarkingPage>, academyId: string) {
  const { id, title, dueAt } = page.row, slug = (await find(db, id)).companies.slug;
  await tellPeople(db, page.answers.map((a) => a.person.id).filter((id) => id !== userId), {
    type: "assignment", title: `Homework: ${title}`, body: `Send it by ${formatDateTimeInTimezone(dueAt, DEFAULT_TIMEZONE)}.`,
    data: { assignment_id: id, company_id: academyId, company_slug: slug, url: `/academy/${slug}/classroom/assignments/${id}` },
  });
}

export async function changeHomework(db: Db, userId: string, homeworkId: string, d: T<typeof HomeworkDraft>) {
  const r = await findForStaff(db, userId, homeworkId), before = Array.isArray(r.attachments) ? r.attachments : [];
  const row = await draft(db, userId, r.company_id, d, before);
  await must(db.from("classroom_assignments").update({ ...row, updated_at: new Date().toISOString() }).eq("id", r.id));
  await dropFiles(db, before.filter((f) => !row.attachments.some((a) => a.url === f.url)).map((f) => f.url));
  const page = await getMarking(db, userId, homeworkId);
  if (d.shared && !r.is_published) await announce(db, userId, page, r.company_id);
  return page;
}

export async function removeHomework(db: Db, userId: string, homeworkId: string) {
  const r = await findForStaff(db, userId, homeworkId);
  const sent = await must(db.from("classroom_assignment_submissions").select("file_url").eq("assignment_id", r.id));
  await must(db.from("classroom_assignments").delete().eq("id", r.id));
  await dropFiles(db, [...stored(r).map((f) => f.url), ...(sent ?? []).map((s) => s.file_url as string | null)]);
  return { ok: true };
}

export async function markAnswer(db: Db, userId: string, answerId: string, m: T<typeof Mark>): Promise<T<typeof Answer>> {
  const s = (await must(db.from("classroom_assignment_submissions").select(SENT).eq("id", answerId).maybeSingle())) as Sent | null;
  if (!s) throw notFound("That answer");
  const r = await findForStaff(db, userId, s.assignment_id), points = r.max_points ?? 100;
  if (!m.again && m.grade === null) throw new ApiError(400, "no_grade", "Give it a mark first.");
  if (m.grade !== null && m.grade > points) throw new ApiError(400, "grade_too_high", `This is out of ${points}.`);
  if (m.again && !m.feedback) throw new ApiError(400, "no_feedback", "Say what to change, so they know what to do.");
  const marked = (await must(db.from("classroom_assignment_submissions").update({
    grade: m.again ? null : m.grade, feedback: m.feedback || null, status: m.again ? "resubmit_requested" : "graded", graded_by: userId, graded_at: new Date().toISOString(),
  }).eq("id", s.id).select(SENT).single())) as unknown as Sent;
  const slug = r.companies.slug;
  await tellPeople(db, [s.student_id], {
    type: "grade", title: m.again ? `Try again: ${r.title}` : `Marked: ${r.title}`,
    body: m.again ? m.feedback! : `You got ${m.grade} out of ${points}.`,
    data: { submission_id: s.id, assignment_id: r.id, company_id: r.company_id, company_slug: slug, url: `/academy/${slug}/classroom/assignments/${r.id}` },
  });
  return answer(marked, r.due_date, await fileRefs(db, [fileOf(marked)]));
}
