"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@clerk/nextjs/server";
import { createClient } from "@/lib/supabase/server";
import { serverDb } from "@/server/db";
import { gradeQuiz, type GradedQuiz } from "@/server/learning/progress";
import { isSchemaUnavailableError } from "@/lib/tutor/mastery/server";
import { loose } from "@/lib/tutor/learner/loose-db";
import {
  assertCanManageLesson,
  assertCanManageQuiz,
} from "@/lib/courses/course-auth-server";

async function assertCanManageQuestion(
  supabase: ReturnType<typeof createClient>,
  questionId: string,
  userId: string
) {
  const { data: q } = await supabase.from("quiz_questions").select("quiz_id").eq("id", questionId).maybeSingle();
  if (!q?.quiz_id) throw new Error("Question not found.");
  return assertCanManageQuiz(supabase, q.quiz_id, userId);
}

export async function createQuiz(lessonId: string, courseId: string) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const supabase = createClient();
  await assertCanManageLesson(supabase, lessonId, userId, courseId);

  const { data: existingQuiz } = await supabase
    .from("quizzes")
    .select("*")
    .eq("lesson_id", lessonId)
    .maybeSingle();
  if (existingQuiz) return existingQuiz;

  const { data, error } = await supabase
    .from("quizzes")
    .insert({ lesson_id: lessonId, title: "Quiz", pass_threshold: 70, max_attempts: 3 })
    .select()
    .single();

  if (error) throw new Error(error.message);
  revalidatePath(`/creator/courses/${courseId}/lessons/${lessonId}`);
  return data;
}

export async function updateQuiz(
  quizId: string,
  courseId: string,
  lessonId: string,
  updates: { title?: string; pass_threshold?: number; max_attempts?: number }
) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const supabase = createClient();
  await assertCanManageQuiz(supabase, quizId, userId);

  const { error } = await supabase.from("quizzes").update(updates).eq("id", quizId);
  if (error) throw new Error(error.message);
  revalidatePath(`/creator/courses/${courseId}/lessons/${lessonId}`);
}

export async function addQuestion(
  quizId: string,
  courseId: string,
  lessonId: string,
  question: {
    question: string;
    options: string[];
    correct_indices: number[];
    explanation?: string;
  }
) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const supabase = createClient();
  await assertCanManageQuiz(supabase, quizId, userId);

  const { data: existing } = await supabase
    .from("quiz_questions")
    .select("position")
    .eq("quiz_id", quizId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();

  const position = (existing?.position ?? 0) + 1;

  const { data, error } = await supabase
    .from("quiz_questions")
    .insert({
      quiz_id: quizId,
      question: question.question,
      options: question.options,
      correct_indices: question.correct_indices,
      explanation: question.explanation ?? null,
      position,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  revalidatePath(`/creator/courses/${courseId}/lessons/${lessonId}`);
  return data;
}

export async function updateQuestion(
  questionId: string,
  courseId: string,
  lessonId: string,
  updates: {
    question?: string;
    options?: string[];
    correct_indices?: number[];
    explanation?: string | null;
  }
) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const supabase = createClient();
  await assertCanManageQuestion(supabase, questionId, userId);

  const { error } = await supabase
    .from("quiz_questions")
    .update(updates)
    .eq("id", questionId);

  if (error) throw new Error(error.message);
  revalidatePath(`/creator/courses/${courseId}/lessons/${lessonId}`);
}

export async function deleteQuestion(
  questionId: string,
  courseId: string,
  lessonId: string
) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const supabase = createClient();
  await assertCanManageQuestion(supabase, questionId, userId);

  const { error } = await supabase.from("quiz_questions").delete().eq("id", questionId);
  if (error) throw new Error(error.message);
  revalidatePath(`/creator/courses/${courseId}/lessons/${lessonId}`);
}

/** Current question → objective links of a quiz, for the quiz editor (P2-03). Schema-safe. */
export async function listQuestionObjectiveLinks(
  quizId: string
): Promise<{ available: boolean; links: Record<string, string | null> }> {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const supabase = createClient();
  await assertCanManageQuiz(supabase, quizId, userId);
  const res = await loose(supabase).from("quiz_questions").select("id, objective_id").eq("quiz_id", quizId);
  if (res.error) {
    if (isSchemaUnavailableError(res.error)) return { available: false, links: {} };
    throw new Error(res.error.message ?? "Could not load objective links");
  }
  const links: Record<string, string | null> = {};
  for (const row of (res.data as Array<{ id: string; objective_id: string | null }> | null) ?? []) {
    links[row.id] = row.objective_id ?? null;
  }
  return { available: true, links };
}

/**
 * Links a quiz question to a registered objective of its course (or unlinks it with null), so answers feed
 * the learner knowledge model (P2-03). Returns available=false while the migration is pending.
 */
export async function setQuestionObjective(
  questionId: string,
  courseId: string,
  lessonId: string,
  objectiveId: string | null
): Promise<{ available: boolean }> {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const supabase = createClient();
  const owner = await assertCanManageQuestion(supabase, questionId, userId);
  const db = loose(supabase);

  if (objectiveId) {
    const res = await db
      .from("learning_objectives")
      .select("id")
      .eq("id", objectiveId)
      .eq("course_id", owner.courseId)
      .neq("status", "retired")
      .maybeSingle();
    if (res.error) {
      if (isSchemaUnavailableError(res.error)) return { available: false };
      throw new Error(res.error.message ?? "Could not check objective");
    }
    if (!res.data) throw new Error("Objective not found in this course.");
  }

  const upd = await db.from("quiz_questions").update({ objective_id: objectiveId }).eq("id", questionId);
  if (upd.error) {
    if (isSchemaUnavailableError(upd.error)) return { available: false };
    throw new Error(upd.error.message ?? "Could not link objective");
  }
  revalidatePath(`/creator/courses/${courseId}/lessons/${lessonId}`);
  return { available: true };
}

export async function getLatestQuizAttempt(quizId: string) {
  const { userId } = await auth();
  if (!userId) return null;

  const supabase = createClient();
  const { data } = await supabase
    .from("quiz_attempts")
    .select("id, score, passed, answers, created_at")
    .eq("quiz_id", quizId)
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  return data as {
    id: string;
    score: number;
    passed: boolean;
    answers: Record<string, number[]>;
    created_at: string;
  } | null;
}

export async function saveQuizAttempt(
  quizId: string,
  answers: Record<string, number[]>,
  lessonId?: string,
  courseSlug?: string
): Promise<GradedQuiz> {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  // The quiz's own lesson is what gets finished, never one named by the caller.
  void lessonId;
  const result = await gradeQuiz(serverDb(), userId, quizId, answers);
  if (courseSlug && result.passed && !result.lessonBlocked) revalidatePath(`/courses/${courseSlug}/learn`);
  return result;
}
