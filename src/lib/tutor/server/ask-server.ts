import "server-only";
import { after } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";
import { getLessonAccess } from "@/lib/courses/course-auth-server";
import { ZEDAI_TENANT_ID } from "@/lib/tenants/constants";
import { courseTenantId } from "../../authz/refs.ts";
import { summariseSessionMemories } from "../learner/memory-server.ts";
import { isSchemaUnavailableError } from "../mastery/server.ts";
import {
  ASK_MAX_MINUTES,
  askResumeDecision,
  buildAskHistoryPreview,
  buildAskScenario,
  clientTurnsFromRows,
  type AskClientTurn,
  type AskHistoryItem,
} from "../runtime/ask.ts";
import { countRecentSessionStarts, SESSION_STARTS_PER_HOUR } from "./session-store.ts";

// The lesson Ask dock on the Teacher Runtime (P1-06): one `ask` session per learner + lesson, created or resumed
// here; and the synthetic scenario an `ask` session runs (it has no authored flow). Service-role reads; every rule
// is applied in code: lesson access via the dock's existing rule (`getLessonAccess`: active enrollment, the first
// module while payment is pending, or course staff), tenant from the course, never from the client.

type Tables = Database["public"]["Tables"];
type TutorSessionRow = Tables["tutor_sessions"]["Row"];
type ScenarioRow = Tables["practice_scenarios"]["Row"];
type PersonaRow = Tables["ai_personas"]["Row"];
type Db = ReturnType<typeof createServiceClient>;

const RATE_WINDOW_MS = 60 * 60_000;

export type AskSessionResult =
  | { ok: true; session: TutorSessionRow; turns: AskClientTurn[]; created: boolean }
  | { ok: false; status: 403 | 404 | 429 | 500 | 503; reason: string };

/** True when an error means the `ask` origin cannot be stored yet (table/column missing or the origin check fails). */
export function isAskSchemaUnavailable(error: { code?: string | null; message?: string | null } | null | undefined): boolean {
  if (!error) return false;
  if (isSchemaUnavailableError(error)) return true;
  return error.code === "23514" && /origin/i.test(error.message ?? "");
}

async function latestActiveAskSession(db: Db, userId: string, lessonId: string) {
  return db
    .from("tutor_sessions")
    .select("*")
    .eq("user_id", userId)
    .eq("lesson_id", lessonId)
    .eq("origin", "ask")
    .eq("status", "active")
    .order("started_at", { ascending: false })
    .limit(1)
    .maybeSingle();
}

async function loadTurns(db: Db, sessionId: string) {
  return db.from("tutor_turns").select("idx, learner_text, events").eq("session_id", sessionId).order("idx", { ascending: true });
}

/**
 * Every turn of an `ask` session re-checks lesson access (an enrollment can end while the conversation is open).
 * Other origins are not affected.
 */
export async function askTurnAllowed(session: Pick<TutorSessionRow, "origin" | "lesson_id">, userId: string): Promise<boolean> {
  if (session.origin !== "ask") return true;
  if (!session.lesson_id) return false;
  const access = await getLessonAccess(createServiceClient(), session.lesson_id, userId);
  return access.allowed;
}

/** Finds the learner's open Ask conversation for a lesson, or starts one. `restart` closes the open one first. */
export async function findOrCreateAskSession(input: {
  userId: string;
  lessonId: string;
  restart?: boolean;
}): Promise<AskSessionResult> {
  const db = createServiceClient();

  const access = await getLessonAccess(db, input.lessonId, input.userId);
  if (!access.courseId) return { ok: false, status: 404, reason: "lesson_not_found" };
  if (!access.allowed) return { ok: false, status: 403, reason: "not_enrolled" };

  const { data: course } = await db.from("courses").select("company_id").eq("id", access.courseId).maybeSingle();
  if (!course) return { ok: false, status: 404, reason: "course_not_found" };
  const tenantId = courseTenantId(course.company_id, ZEDAI_TENANT_ID);

  const existing = await latestActiveAskSession(db, input.userId, input.lessonId);
  if (existing.error) {
    if (isAskSchemaUnavailable(existing.error)) return { ok: false, status: 503, reason: "schema_unavailable" };
    console.error("[tutor/ask] could not load ask session:", existing.error.message);
    return { ok: false, status: 500, reason: "load_failed" };
  }

  let session: TutorSessionRow | null = existing.data ?? null;
  if (session) {
    const { data: turnRows, error: turnsError } = await loadTurns(db, session.id);
    if (turnsError) {
      console.error("[tutor/ask] could not load ask turns:", turnsError.message);
      return { ok: false, status: 500, reason: "load_failed" };
    }
    const decision = askResumeDecision({
      session: { status: session.status, startedAtMs: Date.parse(session.started_at), companyId: session.company_id },
      turnCount: turnRows?.length ?? 0,
      nowMs: Date.now(),
      tenantId,
      restart: input.restart,
    });
    if (decision === "resume") {
      return { ok: true, session, turns: clientTurnsFromRows(turnRows ?? []), created: false };
    }
    const closedSession = session;
    await db
      .from("tutor_sessions")
      .update({ status: "completed", ended_at: new Date().toISOString() })
      .eq("id", session.id)
      .eq("status", "active");
    runAfterRequest(() => summariseAskSessionInBackground(closedSession, access.courseId));
    session = null;
  }

  if ((await countRecentSessionStarts(input.userId, RATE_WINDOW_MS)) >= SESSION_STARTS_PER_HOUR) {
    return { ok: false, status: 429, reason: "rate_limited" };
  }

  const inserted = await db
    .from("tutor_sessions")
    .insert({
      company_id: tenantId,
      user_id: input.userId,
      scenario_id: null,
      origin: "ask",
      lesson_id: input.lessonId,
      mode: "text",
      status: "active",
    })
    .select("*")
    .single();

  if (inserted.error) {
    // Another tab created it first (partial unique index from 20261125000600): resume that one.
    if (inserted.error.code === "23505") {
      const again = await latestActiveAskSession(db, input.userId, input.lessonId);
      if (again.data) {
        const { data: turnRows } = await loadTurns(db, again.data.id);
        return { ok: true, session: again.data, turns: clientTurnsFromRows(turnRows ?? []), created: false };
      }
    }
    if (isAskSchemaUnavailable(inserted.error)) return { ok: false, status: 503, reason: "schema_unavailable" };
    console.error("[tutor/ask] could not create ask session:", inserted.error.message);
    return { ok: false, status: 500, reason: "create_failed" };
  }

  return { ok: true, session: inserted.data, turns: [], created: true };
}

/**
 * The scenario, persona and role notes of an `ask` session, built from its lesson (it has no authored flow).
 * Persona: the teacher of the lesson's (else the course's) newest published flow, so the dock and the lesson's
 * teacher moments are the same character; else the tenant default (`resolveDefaultPersona`, injected to avoid an
 * import cycle with session-context.ts).
 */
export async function loadAskContext(
  db: Db,
  session: TutorSessionRow,
  resolveDefaultPersona: (db: Db, companyId: string) => Promise<PersonaRow>,
): Promise<{ scenario: ScenarioRow; persona: PersonaRow; courseId: string | null; roleNotes: string }> {
  const lessonId = session.lesson_id;
  const { data: lesson } = lessonId
    ? await db.from("lessons").select("title, module_id").eq("id", lessonId).maybeSingle()
    : { data: null };
  const { data: mod } = lesson?.module_id
    ? await db.from("modules").select("course_id").eq("id", lesson.module_id).maybeSingle()
    : { data: null };
  const courseId = mod?.course_id ?? null;

  const [{ data: course }, { data: blocks }, { data: lessonFlow }, { data: courseFlow }] = await Promise.all([
    courseId
      ? db.from("courses").select("title").eq("id", courseId).maybeSingle()
      : Promise.resolve({ data: null as { title: string } | null }),
    lessonId
      ? db.from("content_blocks").select("id, type, content").eq("lesson_id", lessonId).order("position", { ascending: true })
      : Promise.resolve({ data: [] as { id: string; type: string; content: unknown }[] }),
    lessonId
      ? db
          .from("practice_scenarios")
          .select("persona_id")
          .eq("lesson_id", lessonId)
          .eq("status", "published")
          .not("persona_id", "is", null)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle()
      : Promise.resolve({ data: null as { persona_id: string | null } | null }),
    courseId
      ? db
          .from("practice_scenarios")
          .select("persona_id")
          .eq("course_id", courseId)
          .eq("status", "published")
          .not("persona_id", "is", null)
          .order("created_at", { ascending: true })
          .limit(1)
          .maybeSingle()
      : Promise.resolve({ data: null as { persona_id: string | null } | null }),
  ]);

  let persona: PersonaRow | null = null;
  const personaId = lessonFlow?.persona_id ?? courseFlow?.persona_id ?? null;
  if (personaId) {
    const { data } = await db.from("ai_personas").select("*").eq("id", personaId).maybeSingle();
    persona = data ?? null;
  }
  if (!persona) persona = await resolveDefaultPersona(db, session.company_id);

  const built = buildAskScenario({
    lessonTitle: lesson?.title ?? null,
    courseTitle: course?.title ?? null,
    blocks: (blocks ?? []).map((b) => {
      const content = (b.content ?? {}) as Record<string, unknown>;
      return { id: b.id, type: b.type, title: typeof content.title === "string" ? content.title : null };
    }),
  });

  const now = new Date().toISOString();
  const scenario: ScenarioRow = {
    id: `ask-${session.id}`,
    company_id: session.company_id,
    course_id: courseId,
    lesson_id: lessonId,
    persona_id: persona.id,
    skill_pack: "general-tutor",
    title: built.title,
    goal: built.goal,
    beats: [] as unknown as ScenarioRow["beats"],
    target_items: [] as unknown as ScenarioRow["target_items"],
    level: null,
    exam_task: null,
    max_minutes: ASK_MAX_MINUTES,
    allowed_modes: ["text", "voice"],
    scene: "Scene_Classroom",
    visibility: "course",
    style: "guided_lesson",
    status: "published",
    created_by: session.user_id,
    created_at: now,
    updated_at: now,
  };

  return { scenario, persona, courseId, roleNotes: built.roleNotes };
}

function runAfterRequest(job: () => Promise<unknown>): void {
  try {
    after(job);
  } catch {
    void job().catch(() => undefined);
  }
}

/**
 * Extracts learner memories (goals, preferences, misconceptions) from an `ask` conversation.
 * Safe to invoke on session rollover (`New chat` / expiry) and at periodic turn checkpoints.
 */
export async function summariseAskSessionInBackground(
  session: Pick<TutorSessionRow, "id" | "company_id" | "user_id" | "lesson_id">,
  courseIdHint?: string | null,
): Promise<void> {
  try {
    const db = createServiceClient();
    let courseId = courseIdHint ?? null;
    if (!courseId && session.lesson_id) {
      const { data: lesson } = await db.from("lessons").select("module_id").eq("id", session.lesson_id).maybeSingle();
      if (lesson?.module_id) {
        const { data: mod } = await db.from("modules").select("course_id").eq("id", lesson.module_id).maybeSingle();
        courseId = mod?.course_id ?? null;
      }
    }
    const { data: turnRows } = await loadTurns(db, session.id);
    if (!turnRows || turnRows.length === 0) return;
    await summariseSessionMemories({
      companyId: session.company_id,
      userId: session.user_id,
      sessionId: session.id,
      courseId,
      turns: turnRows.map((t) => ({
        idx: t.idx,
        learner_text: t.learner_text,
        events: t.events,
      })),
    });
  } catch (err) {
    console.warn("[tutor/ask] memory extraction failed:", err);
  }
}

export type AskHistoryListResult =
  | { ok: true; sessions: AskHistoryItem[] }
  | { ok: false; status: 403 | 404 | 500 | 503; reason: string };

/**
 * Lists the learner's recent `ask` conversations across all lessons of the current course,
 * gated by access to `currentLessonId` and verifying that `currentLessonId` belongs to `courseId`.
 */
export async function listCourseAskHistory(input: {
  userId: string;
  courseId: string;
  currentLessonId: string;
}): Promise<AskHistoryListResult> {
  const db = createServiceClient();
  const access = await getLessonAccess(db, input.currentLessonId, input.userId);
  if (!access.courseId || access.courseId !== input.courseId) {
    return { ok: false, status: 404, reason: "lesson_not_found" };
  }
  if (!access.allowed) {
    return { ok: false, status: 403, reason: "not_enrolled" };
  }

  const { data: modules } = await db.from("modules").select("id").eq("course_id", input.courseId);
  const moduleIds = (modules ?? []).map((m) => m.id);
  if (moduleIds.length === 0) return { ok: true, sessions: [] };

  const { data: lessons } = await db.from("lessons").select("id, title").in("module_id", moduleIds);
  const lessonList = lessons ?? [];
  if (lessonList.length === 0) return { ok: true, sessions: [] };
  const lessonTitleById = new Map(lessonList.map((l) => [l.id, l.title]));
  const lessonIds = lessonList.map((l) => l.id);

  const sessRes = await db
    .from("tutor_sessions")
    .select("id, lesson_id, status, started_at")
    .eq("user_id", input.userId)
    .eq("origin", "ask")
    .in("lesson_id", lessonIds)
    .order("started_at", { ascending: false })
    .limit(25);

  if (sessRes.error) {
    if (isAskSchemaUnavailable(sessRes.error)) return { ok: false, status: 503, reason: "schema_unavailable" };
    console.error("[tutor/ask] could not list ask history:", sessRes.error.message);
    return { ok: false, status: 500, reason: "load_failed" };
  }

  const sessionRows = sessRes.data ?? [];
  if (sessionRows.length === 0) return { ok: true, sessions: [] };

  const { data: turnRows, error: turnsError } = await db
    .from("tutor_turns")
    .select("session_id, idx, learner_text")
    .in(
      "session_id",
      sessionRows.map((s) => s.id),
    )
    .order("idx", { ascending: true });

  if (turnsError) {
    console.error("[tutor/ask] could not load ask history turns:", turnsError.message);
    return { ok: false, status: 500, reason: "load_failed" };
  }

  const statsBySession = new Map<string, { count: number; firstText: string | null }>();
  for (const row of turnRows ?? []) {
    const cur = statsBySession.get(row.session_id) ?? { count: 0, firstText: null };
    cur.count += 1;
    if (cur.firstText === null && row.learner_text && row.learner_text.trim()) {
      cur.firstText = row.learner_text;
    }
    statsBySession.set(row.session_id, cur);
  }

  const sessions: AskHistoryItem[] = [];
  for (const sess of sessionRows) {
    if (!sess.lesson_id) continue;
    const stats = statsBySession.get(sess.id);
    if (!stats || stats.count === 0) continue;
    const lessonTitle = lessonTitleById.get(sess.lesson_id) ?? "Lesson";
    sessions.push({
      sessionId: sess.id,
      lessonId: sess.lesson_id,
      lessonTitle,
      status: sess.status,
      startedAt: sess.started_at,
      turnCount: stats.count,
      preview: buildAskHistoryPreview(stats.firstText, lessonTitle),
    });
  }

  return { ok: true, sessions };
}

export type AskThreadLoadResult =
  | {
      ok: true;
      sessionId: string;
      lessonId: string | null;
      lessonTitle: string | null;
      status: string;
      startedAt: string;
      turns: AskClientTurn[];
    }
  | { ok: false; status: 403 | 404 | 500; reason: string };

/**
 * Loads one owned `ask` session and its validated client turns for the History viewer.
 */
export async function loadOwnedAskThread(input: {
  userId: string;
  sessionId: string;
}): Promise<AskThreadLoadResult> {
  const db = createServiceClient();
  const { data: session, error } = await db
    .from("tutor_sessions")
    .select("*")
    .eq("id", input.sessionId)
    .eq("user_id", input.userId)
    .eq("origin", "ask")
    .maybeSingle();

  if (error) {
    console.error("[tutor/ask] could not load ask thread:", error.message);
    return { ok: false, status: 500, reason: "load_failed" };
  }
  if (!session) return { ok: false, status: 404, reason: "not_found" };
  if (!(await askTurnAllowed(session, input.userId))) {
    return { ok: false, status: 403, reason: "not_enrolled" };
  }

  const [{ data: turnRows, error: turnsError }, { data: lesson }] = await Promise.all([
    loadTurns(db, session.id),
    session.lesson_id
      ? db.from("lessons").select("title").eq("id", session.lesson_id).maybeSingle()
      : Promise.resolve({ data: null as { title: string } | null }),
  ]);

  if (turnsError) {
    console.error("[tutor/ask] could not load ask thread turns:", turnsError.message);
    return { ok: false, status: 500, reason: "load_failed" };
  }

  return {
    ok: true,
    sessionId: session.id,
    lessonId: session.lesson_id,
    lessonTitle: lesson?.title ?? null,
    status: session.status,
    startedAt: session.started_at,
    turns: clientTurnsFromRows(turnRows ?? []),
  };
}
