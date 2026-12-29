import "server-only";
import type { createClient } from "@/lib/supabase/server";
import { getLessonAccess } from "@/lib/courses/course-auth-server";
import { isSchemaUnavailableError } from "@/lib/tutor/mastery/server";
import { recordQuizEvidence, type QuizRevisionOffer } from "@/lib/tutor/learner/quiz-evidence-server";
import { isQuizAnswerCorrect } from "@/lib/tutor/learner/quiz-evidence";
import { loose } from "@/lib/tutor/learner/loose-db";
import { pendingRequiredTutorScenarios } from "@/lib/tutor/server/required-tutor-blocks";
import { REQUIRED_TUTOR_HINT } from "@/lib/tutor/tutor-session-block";
import type { QuizResult, T } from "../contract";
import { must, type Db } from "../db";
import { conflict, notAllowed, notFound } from "../errors";

async function saveDone(db: Db, userId: string, lessonId: string) {
  const row = await must(db.from("lesson_progress").select("completed").eq("user_id", userId).eq("lesson_id", lessonId).maybeSingle());
  if (row?.completed) return;
  await must(db.from("lesson_progress").upsert(
    { user_id: userId, lesson_id: lessonId, completed: true, completed_at: new Date().toISOString() },
    { onConflict: "user_id,lesson_id" },
  ));
}

export async function finishLesson(db: Db, userId: string, lessonId: string) {
  const access = await getLessonAccess(db as never, lessonId, userId);
  if (!access.allowed) throw notAllowed("Enrol in this course to track your progress.");
  if ((await pendingRequiredTutorScenarios(db as never, lessonId, userId)).length > 0) throw conflict("needs_tutor", REQUIRED_TUTOR_HINT);
  await saveDone(db, userId, lessonId);
  return { ok: true };
}

export type GradedQuiz = {
  score: number;
  passed: boolean;
  correctAnswers: Record<string, number[]>;
  /** Passed, but the lesson has required speaking practice still to do, so it was not marked complete. */
  lessonBlocked?: boolean;
  /** null = unlimited */
  attemptsRemaining?: number | null;
  /** Missed objectives that are now weak: offer "Go through these with <Teacher>" (P2-03). */
  revision?: QuizRevisionOffer | null;
};

export async function gradeQuiz(db: Db, userId: string, quizId: string, answers: Record<string, number[]>): Promise<GradedQuiz> {
  const supabase = db as never as ReturnType<typeof createClient>;

  const { data: quiz } = await supabase
    .from("quizzes")
    .select("id, lesson_id, pass_threshold, max_attempts")
    .eq("id", quizId)
    .single();

  if (!quiz) throw notFound("That quiz");

  const access = await getLessonAccess(supabase, quiz.lesson_id, userId);
  if (!access.allowed) {
    throw notAllowed("Enrol in this course to take the knowledge check.");
  }

  const { data: priorAttempts } = await supabase
    .from("quiz_attempts")
    .select("passed")
    .eq("quiz_id", quizId)
    .eq("user_id", userId);
  const attemptsUsed = priorAttempts?.length ?? 0;
  const alreadyPassed = Boolean(priorAttempts?.some((a) => a.passed));
  if (!alreadyPassed && quiz.max_attempts && quiz.max_attempts > 0 && attemptsUsed >= quiz.max_attempts) {
    throw conflict("no_attempts", "You have used all attempts for this knowledge check. Ask your instructor to reset it.");
  }

  // objective_id arrives with migration 20261125000202; before that, grade exactly as before.
  let questions: Array<{ id: string; correct_indices: number[]; objective_id?: string | null }> | null = null;
  const withObjectives = await loose(supabase)
    .from("quiz_questions")
    .select("id, correct_indices, objective_id")
    .eq("quiz_id", quizId);
  if (withObjectives.error && isSchemaUnavailableError(withObjectives.error)) {
    const { data } = await supabase.from("quiz_questions").select("id, correct_indices").eq("quiz_id", quizId);
    questions = data;
  } else {
    questions = (withObjectives.data as typeof questions) ?? null;
  }

  if (!questions || questions.length === 0) throw notFound("That quiz");

  let correct = 0;
  const correctAnswers: Record<string, number[]> = {};
  for (const q of questions) {
    correctAnswers[q.id] = q.correct_indices;
    const given = answers[q.id] ?? [];
    const expected = [...q.correct_indices].sort().join(",");
    const actual = [...given].sort().join(",");
    if (expected === actual) correct++;
  }

  const score = Math.round((correct / questions.length) * 100);
  const passed = score >= quiz.pass_threshold;

  // Practice retakes after a pass are graded but not recorded, so they never undo the pass.
  if (alreadyPassed) {
    return { score, passed, correctAnswers, lessonBlocked: false, attemptsRemaining: null };
  }

  // An attempt that isn't saved must not look like one that is.
  await must(db.from("quiz_attempts").insert({ quiz_id: quizId, user_id: userId, answers, score, passed }));

  // P2-03: per question with an objective, server-verified quiz evidence (enrolled learners only; never
  // for guests, previews or practice retakes after a pass, where the answer key is already known).
  const revision = await recordQuizEvidence({
    userId,
    courseId: access.courseId,
    questions: questions.map((q) => ({
      id: q.id,
      objectiveId: q.objective_id ?? null,
      correct: isQuizAnswerCorrect(q.correct_indices, answers[q.id]),
    })),
  });

  // Passing also finishes the quiz's own lesson, unless required speaking practice in it is still to do.
  const lessonBlocked = passed && (await pendingRequiredTutorScenarios(supabase, quiz.lesson_id, userId)).length > 0;
  if (passed && !lessonBlocked) await saveDone(db, userId, quiz.lesson_id);

  const attemptsRemaining =
    quiz.max_attempts && quiz.max_attempts > 0 ? Math.max(0, quiz.max_attempts - attemptsUsed - 1) : null;
  // Only reveal the answer key once the learner has passed or run out of attempts.
  const reveal = passed || attemptsRemaining === 0;
  return { score, passed, correctAnswers: reveal ? correctAnswers : {}, lessonBlocked, attemptsRemaining, revision };
}

/** The same result, shaped for the apps, with the reason for each answer once it may be shown. */
export async function answerQuiz(db: Db, userId: string, quizId: string, answers: Record<string, number[]>): Promise<T<typeof QuizResult>> {
  const graded = await gradeQuiz(db, userId, quizId, answers);
  const shown = Object.keys(graded.correctAnswers);
  const reasons = shown.length ? await must(db.from("quiz_questions").select("id, explanation").in("id", shown)) : [];
  return {
    score: graded.score, passed: graded.passed, attemptsLeft: graded.attemptsRemaining ?? null,
    lessonDone: graded.passed && !graded.lessonBlocked,
    answers: shown.map((id) => ({
      questionId: id, right: graded.correctAnswers[id],
      why: (reasons ?? []).find((r) => r.id === id)?.explanation ?? null,
    })),
  };
}
