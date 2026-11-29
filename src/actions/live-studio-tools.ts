"use server";

import { auth, currentUser } from "@clerk/nextjs/server";
import { createServiceClient } from "@/lib/supabase/server";
import { getCurrentTenantAccess, isTeachingRole } from "@/lib/tenants/access";
import { canManageCourse } from "@/lib/courses/course-auth-server";
import { aiJson } from "@/lib/ai/call";

export type StudioPoll = {
  id: string;
  company_id: string;
  cohort_id: string | null;
  session_id: string | null;
  question: string;
  poll_type: string;
  options: string[];
  is_active: boolean;
  created_at: string;
  counts: Record<string, number>;
  totalVotes: number;
  myVote: string | null;
};

export type StudioQuestion = {
  id: string;
  room_key: string;
  company_id: string | null;
  author_id: string;
  author_name: string;
  question: string;
  upvoter_ids: string[];
  is_answered: boolean;
  created_at: string;
};

export type StudioToolsState = {
  sharedNotes: string;
  polls: StudioPoll[];
  questions: StudioQuestion[];
  persistenceAvailable: boolean;
};

function isMissingSchemaError(err: any): boolean {
  const code = err?.code || "";
  const msg = String(err?.message || "").toLowerCase();
  return (
    code === "42P01" ||
    code === "42703" ||
    code === "PGRST204" ||
    code === "PGRST205" ||
    msg.includes("does not exist") ||
    msg.includes("schema cache")
  );
}

async function resolveStudioAccess(params: {
  companyId?: string | null;
  bookingId?: string | null;
  courseId?: string | null;
}): Promise<{ userId: string; userName: string; isStaff: boolean }> {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("Unauthorized");
  }

  const user = await currentUser();
  const userName =
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    user?.username ||
    "Academy Member";

  if (params.companyId) {
    const access = await getCurrentTenantAccess(params.companyId);
    if (!access || (!access.isSuperAdmin && !access.isMember)) {
      throw new Error("Forbidden: Not an active member of this academy");
    }
    const isStaff =
      access.isSuperAdmin ||
      access.isOwner ||
      access.tenantRole === "company_admin" ||
      isTeachingRole(access.tenantRole);
    return { userId, userName, isStaff };
  }

  const supabase = createServiceClient();

  if (params.bookingId) {
    const { data: booking } = await supabase
      .from("live_session_bookings")
      .select("learner_id, instructor_id, course_id")
      .eq("id", params.bookingId)
      .maybeSingle();

    if (!booking) throw new Error("Session booking not found");
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .maybeSingle();
    const courseAccess = booking.course_id
      ? await canManageCourse(supabase as any, booking.course_id, userId)
      : { allowed: false };
    const isStaff =
      profile?.role === "super_admin" ||
      booking.instructor_id === userId ||
      courseAccess.allowed;
    if (!isStaff && booking.learner_id !== userId) {
      throw new Error("Forbidden");
    }
    return { userId, userName, isStaff };
  }

  if (params.courseId) {
    const courseAccess = await canManageCourse(supabase as any, params.courseId, userId);
    if (courseAccess.allowed) return { userId, userName, isStaff: true };

    const { data: enrollment } = await supabase
      .from("enrollments")
      .select("id")
      .eq("course_id", params.courseId)
      .eq("user_id", userId)
      .maybeSingle();
    if (!enrollment) throw new Error("Forbidden: Course enrollment required");
    return { userId, userName, isStaff: false };
  }

  return { userId, userName, isStaff: false };
}

export async function getStudioToolsState(params: {
  roomKey: string;
  companyId?: string | null;
  sessionId?: string | null;
  bookingId?: string | null;
  courseId?: string | null;
}): Promise<StudioToolsState> {
  const { userId } = await resolveStudioAccess({
    companyId: params.companyId,
    bookingId: params.bookingId,
    courseId: params.courseId,
  });

  const supabase = createServiceClient();
  let sharedNotes = "";
  let persistenceAvailable = true;

  if (params.sessionId && params.companyId) {
    const { data: sess, error } = await (supabase as any)
      .from("classroom_sessions")
      .select("shared_notes")
      .eq("id", params.sessionId)
      .eq("company_id", params.companyId)
      .maybeSingle();

    if (error && isMissingSchemaError(error)) {
      persistenceAvailable = false;
    } else if (sess?.shared_notes) {
      sharedNotes = String(sess.shared_notes);
    }
  }

  const polls: StudioPoll[] = [];
  if (params.companyId) {
    let pollQuery = supabase
      .from("classroom_polls")
      .select("*")
      .eq("company_id", params.companyId)
      .order("created_at", { ascending: false })
      .limit(12);

    if (params.sessionId) {
      pollQuery = pollQuery.or(`session_id.eq.${params.sessionId},session_id.is.null`);
    }

    const { data: pollRows } = await pollQuery;
    if (pollRows && pollRows.length > 0) {
      const pollIds = pollRows.map((p) => p.id);
      const { data: voteRows } = await supabase
        .from("classroom_poll_votes")
        .select("poll_id, student_id, selected_option")
        .in("poll_id", pollIds);

      for (const poll of pollRows) {
        const opts = Array.isArray(poll.options)
          ? poll.options.map((o) => String(o))
          : [];
        const counts: Record<string, number> = {};
        for (const o of opts) counts[o] = 0;

        let myVote: string | null = null;
        let totalVotes = 0;

        for (const v of voteRows || []) {
          if (v.poll_id !== poll.id) continue;
          totalVotes++;
          counts[v.selected_option] = (counts[v.selected_option] || 0) + 1;
          if (v.student_id === userId) myVote = v.selected_option;
        }

        polls.push({
          id: poll.id,
          company_id: poll.company_id,
          cohort_id: poll.cohort_id,
          session_id: poll.session_id,
          question: poll.question,
          poll_type: poll.poll_type,
          options: opts,
          is_active: poll.is_active,
          created_at: poll.created_at,
          counts,
          totalVotes,
          myVote,
        });
      }
    }
  }

  let questions: StudioQuestion[] = [];
  const { data: questionRows, error: qError } = await (supabase as any)
    .from("classroom_session_questions")
    .select("*")
    .eq("room_key", params.roomKey)
    .order("is_answered", { ascending: true })
    .order("created_at", { ascending: false })
    .limit(50);

  if (qError && isMissingSchemaError(qError)) {
    persistenceAvailable = false;
  } else if (Array.isArray(questionRows)) {
    questions = questionRows.map((q: any) => ({
      id: q.id,
      room_key: q.room_key,
      company_id: q.company_id,
      author_id: q.author_id,
      author_name: q.author_name,
      question: q.question,
      upvoter_ids: Array.isArray(q.upvoter_ids) ? q.upvoter_ids : [],
      is_answered: Boolean(q.is_answered),
      created_at: q.created_at,
    }));
  }

  return {
    sharedNotes,
    polls,
    questions,
    persistenceAvailable,
  };
}

export async function saveSessionSharedNotes(params: {
  companyId: string;
  sessionId: string;
  sharedNotes: string;
}): Promise<{ saved: boolean }> {
  const { isStaff } = await resolveStudioAccess({ companyId: params.companyId });
  if (!isStaff) throw new Error("Only instructors can save class board notes");

  const supabase = createServiceClient();
  const { error } = await (supabase as any)
    .from("classroom_sessions")
    .update({ shared_notes: params.sharedNotes.slice(0, 15000) })
    .eq("id", params.sessionId)
    .eq("company_id", params.companyId);

  if (error) {
    if (isMissingSchemaError(error)) {
      return { saved: false };
    }
    throw new Error(error.message);
  }
  return { saved: true };
}

export async function createClassroomPoll(params: {
  companyId: string;
  cohortId?: string | null;
  sessionId?: string | null;
  question: string;
  options: string[];
}): Promise<StudioPoll> {
  const { userId, isStaff } = await resolveStudioAccess({ companyId: params.companyId });
  if (!isStaff) throw new Error("Only instructors can launch live polls");

  const question = params.question.trim();
  const options = params.options.map((o) => o.trim()).filter(Boolean).slice(0, 6);
  if (!question || options.length < 2) {
    throw new Error("Provide a poll question and at least two options");
  }

  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("classroom_polls")
    .insert({
      company_id: params.companyId,
      cohort_id: params.cohortId || null,
      session_id: params.sessionId || null,
      creator_id: userId,
      question,
      poll_type: "multiple_choice",
      options,
      is_active: true,
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);

  const counts: Record<string, number> = {};
  for (const o of options) counts[o] = 0;

  return {
    id: data.id,
    company_id: data.company_id,
    cohort_id: data.cohort_id,
    session_id: data.session_id,
    question: data.question,
    poll_type: data.poll_type,
    options,
    is_active: data.is_active,
    created_at: data.created_at,
    counts,
    totalVotes: 0,
    myVote: null,
  };
}

export async function voteClassroomPoll(params: {
  companyId: string;
  pollId: string;
  selectedOption: string;
}): Promise<{ ok: true }> {
  const { userId } = await resolveStudioAccess({ companyId: params.companyId });
  const supabase = createServiceClient();

  const { data: poll } = await supabase
    .from("classroom_polls")
    .select("id, company_id, is_active, options")
    .eq("id", params.pollId)
    .eq("company_id", params.companyId)
    .maybeSingle();

  if (!poll) throw new Error("Poll not found");
  if (!poll.is_active) throw new Error("This poll is already closed");

  const validOptions = Array.isArray(poll.options) ? poll.options.map(String) : [];
  if (!validOptions.includes(params.selectedOption)) {
    throw new Error("Invalid poll option");
  }

  const { data: existing } = await supabase
    .from("classroom_poll_votes")
    .select("id")
    .eq("poll_id", params.pollId)
    .eq("student_id", userId)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("classroom_poll_votes")
      .update({ selected_option: params.selectedOption })
      .eq("id", existing.id);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase.from("classroom_poll_votes").insert({
      poll_id: params.pollId,
      student_id: userId,
      selected_option: params.selectedOption,
    });
    if (error) throw new Error(error.message);
  }

  return { ok: true };
}

export async function closeClassroomPoll(params: {
  companyId: string;
  pollId: string;
}): Promise<{ ok: true }> {
  const { isStaff } = await resolveStudioAccess({ companyId: params.companyId });
  if (!isStaff) throw new Error("Only instructors can close polls");

  const supabase = createServiceClient();
  const { error } = await supabase
    .from("classroom_polls")
    .update({ is_active: false })
    .eq("id", params.pollId)
    .eq("company_id", params.companyId);

  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function askSessionQuestion(params: {
  roomKey: string;
  companyId?: string | null;
  bookingId?: string | null;
  courseId?: string | null;
  question: string;
}): Promise<StudioQuestion | null> {
  const { userId, userName } = await resolveStudioAccess({
    companyId: params.companyId,
    bookingId: params.bookingId,
    courseId: params.courseId,
  });

  const text = params.question.trim().slice(0, 600);
  if (!text) throw new Error("Question cannot be empty");

  const supabase = createServiceClient();
  const { data, error } = await (supabase as any)
    .from("classroom_session_questions")
    .insert({
      room_key: params.roomKey,
      company_id: params.companyId || null,
      author_id: userId,
      author_name: userName,
      question: text,
      upvoter_ids: [userId],
    })
    .select("*")
    .single();

  if (error) {
    if (isMissingSchemaError(error)) return null;
    throw new Error(error.message);
  }

  return data as StudioQuestion;
}

export async function toggleUpvoteSessionQuestion(params: {
  questionId: string;
  companyId?: string | null;
  bookingId?: string | null;
  courseId?: string | null;
}): Promise<StudioQuestion | null> {
  const { userId } = await resolveStudioAccess({
    companyId: params.companyId,
    bookingId: params.bookingId,
    courseId: params.courseId,
  });

  const supabase = createServiceClient();
  const { data: row, error: fetchError } = await (supabase as any)
    .from("classroom_session_questions")
    .select("*")
    .eq("id", params.questionId)
    .maybeSingle();

  if (fetchError) {
    if (isMissingSchemaError(fetchError)) return null;
    throw new Error(fetchError.message);
  }
  if (!row) return null;

  const current: string[] = Array.isArray(row.upvoter_ids) ? row.upvoter_ids : [];
  const next = current.includes(userId)
    ? current.filter((id) => id !== userId)
    : [...current, userId];

  const { data: updated, error } = await (supabase as any)
    .from("classroom_session_questions")
    .update({ upvoter_ids: next })
    .eq("id", params.questionId)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return updated as StudioQuestion;
}

export async function markSessionQuestionAnswered(params: {
  questionId: string;
  companyId?: string | null;
  bookingId?: string | null;
  courseId?: string | null;
  isAnswered: boolean;
}): Promise<{ ok: boolean }> {
  const { isStaff } = await resolveStudioAccess({
    companyId: params.companyId,
    bookingId: params.bookingId,
    courseId: params.courseId,
  });
  if (!isStaff) throw new Error("Only instructors can mark questions answered");

  const supabase = createServiceClient();
  const { error } = await (supabase as any)
    .from("classroom_session_questions")
    .update({ is_answered: params.isAnswered })
    .eq("id", params.questionId);

  if (error) {
    if (isMissingSchemaError(error)) return { ok: false };
    throw new Error(error.message);
  }
  return { ok: true };
}

export type PreClassPulse = {
  weakTopics: string[];
  summary: string;
  flaggedCount: number;
};

/**
 * Computes an instructor-only pre-class pulse summarizing weak topics and recent
 * low-mastery/flagged AI Teacher items in the academy.
 */
export async function getPreClassAiPulse(companyId: string): Promise<PreClassPulse> {
  const { isStaff } = await resolveStudioAccess({ companyId });
  if (!isStaff) throw new Error("Only instructors can inspect cohort AI pulse");

  const supabase = createServiceClient();
  const weakTopicsSet = new Set<string>();
  let flaggedCount = 0;

  try {
    const { data: reports } = await (supabase as any)
      .from("tutor_reports")
      .select("summary, focus_areas, flagged_for_review")
      .eq("company_id", companyId)
      .order("created_at", { ascending: false })
      .limit(15);

    if (Array.isArray(reports)) {
      for (const r of reports) {
        if (r.flagged_for_review) flaggedCount++;
        if (Array.isArray(r.focus_areas)) {
          for (const area of r.focus_areas) {
            if (typeof area === "string" && area.trim()) weakTopicsSet.add(area.trim());
          }
        }
      }
    }
  } catch {
    // Non-fatal if tutor_reports columns differ
  }

  try {
    const { data: quizzes } = await supabase
      .from("quiz_attempts")
      .select("passed, quizzes!inner(title, lessons!inner(courses!inner(company_id)))")
      .eq("passed", false)
      .limit(12);

    if (Array.isArray(quizzes)) {
      for (const q of quizzes as any[]) {
        const courseComp = q.quizzes?.lessons?.courses?.company_id;
        if (courseComp === companyId && q.quizzes?.title) {
          weakTopicsSet.add(String(q.quizzes.title));
        }
      }
    }
  } catch {
    // Ignore optional join differences
  }

  const weakTopics = Array.from(weakTopicsSet).slice(0, 4);
  const summary =
    weakTopics.length > 0
      ? `Learners recently struggled with: ${weakTopics.join(", ")}.`
      : "No recent problem spots detected — generate general warm-up polls for today's topic.";

  return {
    weakTopics,
    summary,
    flaggedCount,
  };
}

/**
 * Generates 2 targeted live check-for-understanding polls using AI and publishes
 * them straight into classroom_polls for the active live room.
 */
export async function generateAiPollsFromWeakSpots(params: {
  companyId: string;
  cohortId?: string | null;
  sessionId?: string | null;
  topicHint?: string;
  weakTopics?: string[];
}): Promise<StudioPoll[]> {
  const { userId, isStaff } = await resolveStudioAccess({ companyId: params.companyId });
  if (!isStaff) throw new Error("Only instructors can generate live polls");

  const focusList =
    params.weakTopics && params.weakTopics.length > 0
      ? params.weakTopics
      : [params.topicHint || "Core concepts from today's lesson"];

  const prompt = `Create exactly 2 quick live classroom multiple-choice check-for-understanding poll questions tailored for students who struggled with: ${focusList.join(", ")}.
Keep each question under 110 characters and provide 3-4 concise answer options (each under 45 characters).
Return JSON: { "polls": [ { "question": "...", "options": ["...", "..."] } ] }`;

  const { data } = await aiJson(
    "lessonContent",
    {
      contents: prompt,
      systemInstruction:
        "You create concise interactive live classroom comprehension polls. Respond ONLY with valid JSON matching { polls: Array<{ question: string; options: string[] }> }.",
      responseJsonSchema: {
        type: "object",
        properties: {
          polls: {
            type: "array",
            items: {
              type: "object",
              properties: {
                question: { type: "string" },
                options: { type: "array", items: { type: "string" } },
              },
              required: ["question", "options"],
            },
          },
        },
        required: ["polls"],
      },
    },
    { meter: { companyId: params.companyId, userId } }
  );

  const rawPolls = Array.isArray((data as any)?.polls) ? (data as any).polls.slice(0, 2) : [];
  const created: StudioPoll[] = [];

  const supabase = createServiceClient();
  for (const item of rawPolls) {
    const q = String(item?.question || "").trim();
    const opts = Array.isArray(item?.options)
      ? item.options.map((o: any) => String(o).trim()).filter(Boolean).slice(0, 4)
      : [];
    if (!q || opts.length < 2) continue;

    const { data: row, error } = await supabase
      .from("classroom_polls")
      .insert({
        company_id: params.companyId,
        cohort_id: params.cohortId && params.cohortId !== "all" ? params.cohortId : null,
        session_id: params.sessionId || null,
        creator_id: userId,
        question: q,
        poll_type: "multiple_choice",
        options: opts,
        is_active: true,
      })
      .select("*")
      .single();

    if (!error && row) {
      const counts: Record<string, number> = {};
      for (const o of opts) counts[o] = 0;
      created.push({
        id: row.id,
        company_id: row.company_id,
        cohort_id: row.cohort_id,
        session_id: row.session_id,
        question: row.question,
        poll_type: row.poll_type,
        options: opts,
        is_active: row.is_active,
        created_at: row.created_at,
        counts,
        totalVotes: 0,
        myVote: null,
      });
    }
  }

  return created;
}
