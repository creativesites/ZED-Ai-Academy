import "server-only";
import { randomUUID } from "node:crypto";
import type { createClient } from "@/lib/supabase/server";
import { getCourseVivaStatus, recordVivaCertificateIssued } from "@/lib/tutor/server/viva";
import { BRAND } from "@/lib/brand";
import type { Certificate, T } from "../contract";
import type { Db } from "../db";
import { conflict, notAllowed, notFound } from "../errors";
import { iso } from "../shapes";

type LessonRow = { id: string };
type ProgressRow = { lesson_id: string; completed: boolean };

/** Gives the certificate if everything is finished. Asking again returns the same one. */
export async function issueCertificate(db: Db, userId: string, courseId: string) {
  const supabase = db as never as ReturnType<typeof createClient>;

  const { data: existing } = await supabase
    .from("certificates")
    .select("id, public_id, issued_at")
    .eq("user_id", userId)
    .eq("course_id", courseId)
    .maybeSingle();

  if (existing) return { ...existing, isNew: false };

  // Certificates are only for learners with a fully paid, active enrollment.
  // (Never create an enrollment here — that would let anyone unlock a paid course.)
  const { data: enrollment } = await supabase
    .from("enrollments")
    .select("id, status")
    .eq("user_id", userId)
    .eq("course_id", courseId)
    .maybeSingle();

  if (!enrollment || enrollment.status !== "active") {
    throw notAllowed("An active enrollment is required to receive a certificate.");
  }

  const { data: modulesData } = await supabase
    .from("modules")
    .select("id")
    .eq("course_id", courseId);

  if (!modulesData || modulesData.length === 0) throw notFound("That course");

  const moduleIds = modulesData.map((m: { id: string }) => m.id);

  const { data: lessonsData } = await supabase
    .from("lessons")
    .select("id")
    .in("module_id", moduleIds);

  const lessons = lessonsData as LessonRow[] | null;
  if (!lessons || lessons.length === 0) throw notFound("That course");

  const lessonIds = lessons.map((l) => l.id);

  const { data: progressData } = await supabase
    .from("lesson_progress")
    .select("lesson_id, completed")
    .eq("user_id", userId)
    .in("lesson_id", lessonIds);

  const progress = progressData as ProgressRow[] | null;
  const completedIds = new Set((progress ?? []).filter((p) => p.completed).map((p) => p.lesson_id));
  const allDone = lessonIds.every((id) => completedIds.has(id));

  if (!allDone) {
    throw conflict("not_finished", "You must complete all lessons before receiving a certificate");
  }

  // Verify that all quizzes in this course have a passing score
  const { data: courseQuizzes } = await supabase
    .from("quizzes")
    .select("id, title")
    .in("lesson_id", lessonIds);

  if (courseQuizzes && courseQuizzes.length > 0) {
    const quizIds = courseQuizzes.map((q) => q.id);
    const { data: passedAttempts } = await supabase
      .from("quiz_attempts")
      .select("quiz_id")
      .eq("user_id", userId)
      .eq("passed", true)
      .in("quiz_id", quizIds);

    const passedQuizIds = new Set((passedAttempts ?? []).map((a) => a.quiz_id));
    const unpassed = courseQuizzes.filter((q) => !passedQuizIds.has(q.id));
    if (unpassed.length > 0) {
      const titles = unpassed.map((q) => q.title || "Knowledge Check").join(", ");
      throw conflict("not_finished", `You must pass all quizzes before receiving your certificate: ${titles}`);
    }
  }

  // Per-course oral check gate (P2-08): issuance requires a pass or a staff approval. Courses that never
  // required a viva are not blocked; a required viva never passes because of missing config or tables.
  const vivaStatus = await getCourseVivaStatus(courseId, userId);
  if (vivaStatus.state !== "not_required" && !vivaStatus.passed) {
    throw conflict("oral_check",
      vivaStatus.reason ?? "You must pass the oral check before receiving your certificate.",
    );
  }

  const publicId = randomUUID();
  const { data: cert, error } = await supabase
    .from("certificates")
    .insert({
      user_id: userId,
      course_id: courseId,
      public_id: publicId,
      file_url: null,
    })
    .select("id, public_id, issued_at")
    .single();

  if (error) throw new Error(error.message);

  await recordVivaCertificateIssued({ courseId, userId, status: vivaStatus }).catch(() => undefined);

  await supabase
    .from("enrollments")
    .update({ completed_at: new Date().toISOString() })
    .eq("user_id", userId)
    .eq("course_id", courseId);

  return { ...cert, isNew: true };
}

export async function getCertificate(db: Db, userId: string, courseId: string): Promise<T<typeof Certificate>> {
  const cert = await issueCertificate(db, userId, courseId);
  const site = process.env.NEXT_PUBLIC_APP_URL || BRAND.url;
  return { id: cert.id, courseId, issuedAt: iso(cert.issued_at), url: `${site}/certificates/${cert.public_id}` };
}
