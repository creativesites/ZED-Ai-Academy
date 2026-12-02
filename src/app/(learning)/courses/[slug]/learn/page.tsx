import { currentUser } from "@clerk/nextjs/server";
import { isAcademySuspended } from "@/lib/tenants/status";
import { AcademyUnavailable } from "@/components/tenant/AcademyUnavailable";
import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import { LessonPlayerClient } from "@/components/learner/lesson-player-client";
import { canManageCourse } from "@/lib/courses/course-auth-server";
import type { Metadata } from "next";
import type { Discussion } from "@/types/database";
import {
  parseTutorSessionBlock,
  scenarioViewFromRow,
  type TutorScenarioRow,
  type TutorScenarioView,
} from "@/lib/tutor/tutor-session-block";
import { isSchemaUnavailableError } from "@/lib/tutor/mastery/server";
import { getCourseVivaStatus } from "@/lib/tutor/server/viva";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lesson?: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  return { title: `Learning — ${slug}` };
}

export default async function LearnPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const { lesson: lessonIdParam } = await searchParams;

  const clerkUser = await currentUser();
  const userId = clerkUser?.id ?? null;
  const isGuest = !userId;

  const supabase = createClient();

  // 1. Get course first (everything else depends on its ID)
  const { data: courseRaw } = await supabase
    .from("courses")
    .select("id, title, slug, status, description, category, level, price_type, instructor_id, company_id, companies(slug, name)")
    .eq("slug", slug)
    .single();

  if (!courseRaw) notFound();
  const course = courseRaw as any;

  const comp = Array.isArray(course.companies)
    ? course.companies[0]
    : course.companies;

  if (await isAcademySuspended(course.company_id)) {
    return <AcademyUnavailable name={comp?.name} />;
  }

  // Unauthenticated guests may only view published courses with preview lessons.
  if (isGuest && course.status !== "published") {
    notFound();
  }

  // 2. Parallelize queries that depend on course.id or userId
  const [
    { data: enrollmentInitial },
    { data: modulesData },
    { data: existingCert },
    { data: bookingsData }
  ] = await Promise.all([
    userId
      ? supabase.from("enrollments").select("id, status").eq("user_id", userId).eq("course_id", course.id).maybeSingle()
      : Promise.resolve({ data: null }),
    supabase.from("modules").select("id, title, position, lessons(id, title, position, is_preview)").eq("course_id", course.id).order("position", { ascending: true }),
    userId
      ? supabase.from("certificates").select("id, public_id, issued_at").eq("user_id", userId).eq("course_id", course.id).maybeSingle()
      : Promise.resolve({ data: null }),
    userId
      ? supabase
          .from("live_session_bookings")
          .select("id, service_id, course_id, lesson_id, instructor_id, learner_id, status, starts_at, ends_at, timezone, learner_notes")
          .eq("learner_id", userId)
          .in("status", ["requested", "confirmed", "reschedule_requested", "completed"])
      : Promise.resolve({ data: [] }),
  ]);

  let enrollment = enrollmentInitial;
  const { allowed: isManager } = userId
    ? await canManageCourse(supabase, course.id, userId)
    : { allowed: false };

  // Draft/archived courses are only visible to their authors and to learners who already enrolled.
  if (course.status !== "published" && !isManager && !enrollment) notFound();
  if (enrollment?.status === "revoked" && !isManager) redirect(`/courses/${slug}`);

  // Auto-enroll signed-in learners if free (published courses only)
  if (clerkUser && userId && !enrollment && course.price_type === "free" && course.status === "published" && !isManager) {
    const email = clerkUser.emailAddresses.find((e) => e.id === clerkUser.primaryEmailAddressId)?.emailAddress;
    await supabase.from("profiles").upsert({
      id: userId,
      full_name: [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ") || null,
      email: email,
      avatar_url: clerkUser.imageUrl,
      updated_at: new Date().toISOString(),
    }, { onConflict: "id", ignoreDuplicates: true });

    const { data: newEnrollment } = await supabase
      .from("enrollments")
      .insert({
        user_id: userId,
        course_id: course.id,
        source: "individual_purchase",
        status: "active",
      })
      .select("id, status")
      .single();
    enrollment = newEnrollment;
  }

  if (!modulesData || modulesData.length === 0) notFound();

  // Sort lessons within modules
  const modules = modulesData.map((m: any) => ({
    ...m,
    lessons: [...(m.lessons ?? [])].sort((a, b) => a.position - b.position),
  }));

  // Get all lesson IDs
  const allLessons = modules.flatMap((m) => m.lessons);
  const allLessonIds = allLessons.map((l) => l.id);

  if (allLessons.length === 0) notFound();

  // Unknown or foreign lesson ids never load content from another course.
  if (lessonIdParam && !allLessons.some((l) => l.id === lessonIdParam)) {
    redirect(`/courses/${slug}/learn`);
  }

  // Resume where the learner left off: first incomplete lesson when no lesson is requested.
  let activeLessonId: string = lessonIdParam ?? allLessons[0].id;
  if (!lessonIdParam && enrollment && userId) {
    const { data: doneRows } = await supabase
      .from("lesson_progress")
      .select("lesson_id")
      .eq("user_id", userId)
      .eq("completed", true)
      .in("lesson_id", allLessonIds);
    const doneIds = new Set((doneRows ?? []).map((r) => r.lesson_id));
    const resume = allLessons.find((l) => !doneIds.has(l.id));
    if (resume) activeLessonId = resume.id;
  }

  // Security checks
  const isPreview = !enrollment && !isManager;
  const fallbackCourseUrl = comp?.slug ? `/academy/${comp.slug}/courses/${slug}` : `/courses/${slug}`;
  if (isPreview && !lessonIdParam) {
    const firstPreview = allLessons.find((l) => l.is_preview);
    if (!firstPreview) {
      if (isGuest) redirect(`/sign-in?redirect_url=${encodeURIComponent(`/courses/${slug}/learn`)}`);
      redirect(fallbackCourseUrl);
    }
    activeLessonId = firstPreview.id;
  }
  if (isPreview && !allLessons.find((l) => l.id === activeLessonId)?.is_preview) {
    if (isGuest) redirect(`/sign-in?redirect_url=${encodeURIComponent(`/courses/${slug}/learn?lesson=${activeLessonId}`)}`);
    redirect(fallbackCourseUrl);
  }

  const isPartialEnrollment = enrollment?.status === "pending_payment" && !isManager;
  if (isPartialEnrollment) {
    const firstModuleLessonIds = new Set(modules[0]?.lessons.map((l: any) => l.id) ?? []);
    if (!firstModuleLessonIds.has(activeLessonId)) {
      const firstLesson = modules[0]?.lessons[0];
      if (firstLesson) redirect(`/courses/${slug}/learn?lesson=${firstLesson.id}`);
    }
  }

  // 3. Parallelize queries that depend on activeLessonId or allLessonIds
  const isInstructor = isManager;

  const [
    { data: blocks },
    { data: quizDataRaw },
    { data: progressData },
    { data: rawDiscussionsData },
    { data: submissionsData }
  ] = await Promise.all([
    supabase.from("content_blocks").select("id, type, position, content").eq("lesson_id", activeLessonId).order("position", { ascending: true }),
    supabase.from("quizzes").select("id, title, pass_threshold, max_attempts, quiz_questions(id, question, options, correct_indices, explanation, position)").eq("lesson_id", activeLessonId).maybeSingle(),
    userId
      ? supabase.from("lesson_progress").select("lesson_id, completed").eq("user_id", userId).in("lesson_id", allLessonIds)
      : Promise.resolve({ data: [] }),
    supabase.from("discussions").select("*").eq("lesson_id", activeLessonId).order("created_at", { ascending: true }),
    userId
      ? supabase.from("practice_exercise_submissions").select("*, practice_exercise_scores(*), practice_exercise_files(*)").eq("user_id", userId).eq("lesson_id", activeLessonId).order("attempt_number", { ascending: false })
      : Promise.resolve({ data: [] }),
  ]);

  // Fetch profiles separately — discussions.user_id has no FK to profiles so the
  // Supabase join syntax fails; a manual lookup avoids the null-data problem.
  const discussionUserIds = [...new Set((rawDiscussionsData ?? []).map((d: any) => d.user_id as string))];
  let profileMap: Record<string, { full_name: string | null; avatar_url: string | null }> = {};
  if (discussionUserIds.length > 0) {
    const { data: profilesData } = await supabase
      .from("profiles")
      .select("id, full_name, avatar_url")
      .in("id", discussionUserIds);
    for (const p of profilesData ?? []) {
      profileMap[(p as any).id] = { full_name: (p as any).full_name, avatar_url: (p as any).avatar_url };
    }
  }

  const quizData = quizDataRaw as any;
  let initialQuizAttempt = null;
  let quizAttemptsUsed = 0;
  let quizPassed = false;
  if (quizData?.id && userId) {
    const { data: attempts } = await supabase
      .from("quiz_attempts")
      .select("id, score, passed, answers, created_at")
      .eq("quiz_id", quizData.id)
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    quizAttemptsUsed = attempts?.length ?? 0;
    const best = (attempts ?? []).find((a) => a.passed) ?? attempts?.[0] ?? null;
    quizPassed = Boolean(best?.passed);
    initialQuizAttempt = best
      ? {
          score: best.score,
          passed: best.passed,
          answers: (best.answers as Record<string, number[]>) ?? undefined,
        }
      : null;
  }
  // Never ship the answer key to the browser until the learner has passed or used every attempt —
  // except for open free-showcase guest mode where quizzes are graded client-side for instant feedback.
  const isOpenGuestFreeQuiz = isGuest && course.price_type === "free" && course.status === "published";
  const attemptsExhausted =
    !!quizData?.max_attempts && quizData.max_attempts > 0 && quizAttemptsUsed >= quizData.max_attempts;
  if (quizData && !quizPassed && !attemptsExhausted && !isOpenGuestFreeQuiz) {
    quizData.quiz_questions = (quizData.quiz_questions ?? []).map((q: any) => ({
      ...q,
      correct_indices: [],
      explanation: null,
    }));
  }

  // Placed teacher moments (Phase 1 table; safe if not migrated yet)
  const momentsRes = await (supabase as unknown as {
    from: (t: string) => {
      select: (c: string) => {
        eq: (k: string, v: unknown) => {
          eq: (k2: string, v2: unknown) => {
            order: (col: string, opts?: { ascending?: boolean }) => Promise<{
              data: Array<{
                id: string;
                scenario_id: string;
                after_block_id: string | null;
                position: number;
                title: string | null;
                prompt: string | null;
                required: boolean;
              }> | null;
              error: { code?: string; message?: string } | null;
            }>;
          };
        };
      };
    };
  })
    .from("teacher_moments")
    .select("id, scenario_id, after_block_id, position, title, prompt, required")
    .eq("lesson_id", activeLessonId)
    .eq("status", "published")
    .order("position", { ascending: true });

  const teacherMoments =
    momentsRes.error && isSchemaUnavailableError(momentsRes.error)
      ? []
      : (momentsRes.data ?? []);

  // Speaking practice & placed moments in this lesson: published scenarios and completion status.
  const tutorScenarioIds = [
    ...new Set([
      ...(blocks ?? []).flatMap((b) => {
        if (b.type !== "tutor_session") return [];
        const parsed = parseTutorSessionBlock(b.content);
        return parsed ? [parsed.scenarioId] : [];
      }),
      ...teacherMoments.map((m) => m.scenario_id),
    ]),
  ];
  const [tutorScenarioRows, tutorDoneRows] = tutorScenarioIds.length > 0
    ? await Promise.all([
        supabase
          .from("practice_scenarios")
          .select("id, title, goal, style, scene, max_minutes, allowed_modes, ai_personas(name, display_name, rive_variant, voice)")
          .in("id", tutorScenarioIds)
          .eq("status", "published"),
        userId
          ? supabase
              .from("tutor_sessions")
              .select("scenario_id")
              .eq("user_id", userId)
              .eq("lesson_id", activeLessonId)
              .eq("origin", "lesson")
              .eq("status", "completed")
          : Promise.resolve({ data: [] }),
      ])
    : [{ data: [] }, { data: [] }];
  const tutorScenarios: Record<string, TutorScenarioView> = {};
  for (const row of (tutorScenarioRows.data ?? []) as unknown as TutorScenarioRow[]) {
    tutorScenarios[row.id] = scenarioViewFromRow(row);
  }
  const tutorCompletedScenarioIds = [
    ...new Set(
      ((tutorDoneRows.data ?? []) as { scenario_id: string | null }[])
        .map((r) => r.scenario_id)
        .filter((id): id is string => !!id)
    ),
  ];

  const completedSet = new Set(
    (progressData ?? []).filter((p) => p.completed).map((p) => p.lesson_id)
  );

  const allDone = Boolean(userId) && allLessonIds.length > 0 && allLessonIds.every((id) => completedSet.has(id));
  const vivaStatus = allDone && userId ? await getCourseVivaStatus(course.id, userId) : null;

  // Filter visibility in JS — avoids failing if is_public/status columns don't yet exist
  const discussionsData = (isInstructor
    ? rawDiscussionsData
    : (rawDiscussionsData ?? []).filter((d: any) =>
        d.user_id === userId ||
        (d.is_public !== false && (d.status == null || d.status === "approved"))
      ))?.map((d: any) => ({ ...d, profiles: profileMap[d.user_id] ?? null })) as any[];

  return (
    <LessonPlayerClient
      course={{
        id: course.id,
        title: course.title,
        slug: course.slug,
        description: course.description,
        category: course.category,
        level: course.level,
        price_type: course.price_type,
        company_slug: comp?.slug ?? null,
        company_name: comp?.name ?? null,
      }}
      modules={modules}
      activeLessonId={activeLessonId}
      blocks={(blocks ?? []) as {
        id: string;
        type: string;
        position: number;
        content: Record<string, unknown>;
      }[]}
      quiz={quizData}
      initialQuizAttempt={initialQuizAttempt}
      quizAttemptsUsed={quizAttemptsUsed}
      isManager={isManager}
      coursePublished={course.status === "published"}
      completedLessonIds={[...completedSet]}
      allDone={allDone}
      existingCertificate={existingCert ?? null}
      discussions={discussionsData ?? []}
      practiceSubmissions={submissionsData ?? []}
      bookings={bookingsData ?? []}
      userId={userId}
      isPreview={isPreview}
      isPartialEnrollment={isPartialEnrollment}
      tutorScenarios={tutorScenarios}
      tutorCompletedScenarioIds={tutorCompletedScenarioIds}
      teacherMoments={teacherMoments}
      vivaStatus={vivaStatus}
    />
  );
}
