import "server-only";
import { after } from "next/server";
import type { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import { pinScenarioVersion } from "@/lib/tutor/authoring/versions-server";
import { CONTRACT_VERSION } from "@/lib/tutor/events";
import type { TutorEvent as Event } from "@/lib/tutor/events";
import { loadTenantTutorInsights } from "@/lib/tutor/insights/server";
import { loadLearnerPreferences } from "@/lib/tutor/learner/preferences-server";
import { resolvePreferMode } from "@/lib/tutor/learner/preferences";
import { isSchemaUnavailableError } from "@/lib/tutor/mastery/server";
import { applyModePreference, chooseStartMode } from "@/lib/tutor/mode-policy";
import { DEFAULT_TUTOR_SETTINGS, resolveTutorAccess } from "@/lib/tutor/server/access";
import { pendingRequiredTutorScenarios } from "@/lib/tutor/server/required-tutor-blocks";
import { synthesizeInlineOrCachedSpeech } from "@/lib/tutor/server/gemini-calls";
import { loadPracticeLibrary } from "@/lib/tutor/server/practice-library";
import { finalizeTutorSession } from "@/lib/tutor/server/report";
import { loadSessionContext, personaVoiceName, type TutorSessionRow } from "@/lib/tutor/server/session-context";
import { abandonSession, countRecentSessionStarts, loadOwnedSession, SESSION_STARTS_PER_HOUR } from "@/lib/tutor/server/session-store";
import { sessionLimitReason } from "@/lib/tutor/server/turn-pipeline";
import { runSessionTurn, TurnConflictError } from "@/lib/tutor/server/turn-runner";
import { recordUsage } from "@/lib/tutor/server/usage";
import { parseTutorSessionBlock } from "@/lib/tutor/tutor-session-block";
import { TtsRateLimiter } from "@/lib/tutor/tts-guard";
import { buildOpeningWithWarmup } from "@/lib/tutor/warmup";
import type {
  T, TutorAnswer, TutorEvent, TutorHome, TutorLine, TutorOverview, TutorReport, TutorSay, TutorSession, TutorSettings, TutorStart,
  TutorTime, TutorTurn, TutorVoice,
} from "../contract";
import { must, type Db } from "../db";
import { ApiError, conflict, notFound } from "../errors";
import { person, PROFILE, requireStaff, type Profile } from "../academy/members";

// The tutor for the apps. It calls the same code the website's tutor runs on, so a session is the same
// session whichever one it happens in. The apps use typed or recorded turns, not the live voice.

const OPENING =
  "The learner has just joined the session. Open it now as the teacher: greet the learner in character and begin the first beat of the scenario.";

/** Why a session can't start, in words a student can act on. */
const REFUSED: Record<string, string> = {
  not_tenant_member: "Your academy hasn't added you to the tutor yet.",
  tenant_inactive: "The tutor is paused for this academy.",
  not_enrolled: "Join the course first, then practise with the tutor.",
  practice_disabled: "Your academy has turned off practice for now.",
  free_minutes_exhausted: "You've used this month's practice minutes.",
  scenario_not_published: "This practice isn't ready yet.",
  persona_unavailable: "The tutor for this practice isn't available right now.",
  no_modes_allowed: "Practice is turned off for this one.",
  scenario_not_found: "That practice couldn't be found.",
  lesson_not_found: "That lesson couldn't be found.",
};

const SHOWN = new Set([
  "say", "show_text", "show_card", "show_board", "reveal_step", "ask_choice", "ask_order", "ask_fill", "ask_numeric",
  "ask_confidence", "listen", "award", "end_session",
]);

/** The website's events in one flat shape, without the ones only the avatar or the records use. */
export function shown(events: readonly Event[]): T<typeof TutorEvent>[] {
  return events.filter((e) => SHOWN.has(e.type)).map((e) => {
    const x = e as Record<string, unknown>;
    const card = (x.item ?? {}) as Record<string, unknown>;
    const s = (...v: unknown[]) => (v.find((y) => typeof y === "string" && y.trim() !== "") as string | undefined) ?? null;
    const list = (v: unknown) => (Array.isArray(v) ? v.map(String) : null);
    return {
      type: e.type,
      text: s(x.text, card.text, x.summary, x.expect),
      title: s(x.title, x.question, x.prompt),
      kind: s(x.kind),
      items: list(x.items),
      rows: Array.isArray(x.rows) ? (x.rows as unknown[]).map((r) => list(r) ?? []) : null,
      options: list(x.options),
      checkId: s(x.checkId),
      detail: s(x.translation, card.meaning, x.unit, x.detail, x.hint),
      revealed: typeof x.revealed === "number" ? x.revealed : typeof x.index === "number" ? x.index : null,
    };
  });
}

const teacherName = (p: { name?: string | null; display_name?: string | null } | null | undefined) => p?.display_name ?? p?.name ?? "Your tutor";

// ---- what there is to do ----

export async function getTutorHome(db: Db, userId: string): Promise<T<typeof TutorHome>> {
  const [library, enrolled, sessions] = await Promise.all([
    loadPracticeLibrary(userId, { kind: "platform" }),
    must(db.from("enrollments").select("courses!inner(id, title, status, companies!inner(primary_color), modules(position, lessons(id, position, content_blocks(type, content))))")
      .eq("user_id", userId).eq("status", "active")),
    must(db.from("tutor_sessions").select("id, status, started_at, lesson_id, scenario_id, origin, sprint_context, practice_scenarios(title)")
      .eq("user_id", userId).neq("origin", "ask").order("started_at", { ascending: false }).limit(60)),
  ]);
  type Course = {
    id: string; title: string; status: string; companies: { primary_color: string | null };
    modules: { position: number; lessons: { id: string; position: number; content_blocks: { type: string; content: unknown }[] }[] }[];
  };
  const courses = ((enrolled ?? []) as unknown as { courses: Course }[]).map((e) => e.courses).filter((c) => c.status === "published");
  const done = new Set((sessions ?? []).filter((s) => s.status === "completed").map((s) => `${s.lesson_id ?? ""}:${s.scenario_id}`));

  // What lessons ask for.
  const asked = courses.flatMap((c) => [...c.modules].sort((a, b) => a.position - b.position).flatMap((m) =>
    [...m.lessons].sort((a, b) => a.position - b.position).flatMap((l) => l.content_blocks.filter((b) => b.type === "tutor_session").flatMap((b) => {
      const block = parseTutorSessionBlock(b.content);
      return block ? [{ ...block, lessonId: l.id, courseTitle: c.title }] : [];
    }))));
  const scenarios = asked.length
    ? (await must(db.from("practice_scenarios").select("id, title, goal, max_minutes, ai_personas(name, display_name)")
        .in("id", [...new Set(asked.map((a) => a.scenarioId))]).eq("status", "published"))) ?? []
    : [];
  const byId = new Map(scenarios.map((s) => [s.id as string, s]));
  const fromLessons = asked.flatMap((a) => {
    const s = byId.get(a.scenarioId);
    return s ? [{
      scenarioId: a.scenarioId, title: s.title as string, goal: s.goal as string, minutes: s.max_minutes as number,
      teacher: teacherName(s.ai_personas as never), lessonId: a.lessonId, courseTitle: a.courseTitle, required: a.required,
      done: done.has(`${a.lessonId}:${a.scenarioId}`),
    }] : [];
  });
  const inLessons = new Set(fromLessons.map((p) => p.scenarioId));
  const items = library.ok ? library.items : [];
  const open = [...items.filter((i) => i.visibility === "tenant_library"), ...items.filter((i) => i.visibility === "platform").slice(0, 12)]
    .filter((i) => !inLessons.has(i.id))
    .map((i) => ({
      scenarioId: i.id, title: i.title, goal: i.goal, minutes: i.maxMinutes, teacher: i.personaName ?? "Your tutor",
      lessonId: null, courseTitle: null, required: false, done: done.has(`:${i.id}`),
    }));

  const practice = [...fromLessons, ...open];
  return {
    available: practice.length > 0 || courses.length > 0,
    practice,
    courses: courses.map((c) => ({ courseId: c.id, title: c.title, tint: c.companies.primary_color })),
    past: (sessions ?? []).filter((s) => s.status !== "active").slice(0, 8).map((s) => ({
      sessionId: s.id as string,
      title: (s.practice_scenarios as unknown as { title: string } | null)?.title
        ?? (s.sprint_context as { scenario?: { title?: string } } | null)?.scenario?.title ?? "Practice",
      at: new Date(s.started_at as string).toISOString(), finished: s.status === "completed",
    })),
  };
}

// ---- a session ----

export async function startTutor(userId: string, body: T<typeof TutorStart>): Promise<T<typeof TutorSession>> {
  if ((await countRecentSessionStarts(userId, 60 * 60_000)) >= SESSION_STARTS_PER_HOUR) {
    throw new ApiError(429, "slow_down", "That's a lot of sessions in one hour. Take a short break.");
  }
  const origin = body.origin === "revision" ? "practice" : body.origin;
  const need = body.origin === "lesson" ? body.lessonId : body.origin === "practice" ? body.scenarioId : body.courseId;
  if (!need) throw new ApiError(400, "bad_request", "Choose what to practise and try again.");

  // A lesson that insists on practice knows which one.
  const wantedScenario = body.scenarioId
    ?? (body.origin === "lesson" ? (await pendingRequiredTutorScenarios(createServiceClient() as never, body.lessonId!, userId))[0] : undefined);
  const access = await resolveTutorAccess({
    userId, origin,
    scenarioId: wantedScenario,
    lessonId: body.origin === "lesson" ? body.lessonId ?? undefined : undefined,
    courseId: body.origin === "revision" ? body.courseId ?? undefined : undefined,
    sprint: body.origin === "revision" || undefined,
  });
  if (!access.ok) throw new ApiError(access.status, access.reason, REFUSED[access.reason] ?? "You can't start this one.");

  const wanted = body.voice ? "voice" as const : "text" as const;
  const allowed = access.allowedModes.filter((m) => m !== "live");
  if (!allowed.length) throw new ApiError(403, "no_modes_allowed", REFUSED.no_modes_allowed);
  const mode = applyModePreference({
    chosen: chooseStartMode({ allowedModes: allowed, micPermission: body.voice ? "granted" : "denied", liveMinutesLeft: 0 }),
    allowedModes: allowed,
    preferMode: resolvePreferMode(wanted, body.voice ? (await loadLearnerPreferences(userId)).preferences : null),
  });

  const db = createServiceClient();
  const base = {
    company_id: access.companyId, user_id: userId, scenario_id: access.sprint ? null : access.scenario.id, origin,
    lesson_id: access.lessonId, assignment_id: access.assignmentId, mode, status: "active" as const,
  };
  const version = base.scenario_id ? await pinScenarioVersion(db, base.scenario_id) : null;
  const extra = access.sprintContext ? { sprint_context: access.sprintContext } : version !== null ? { scenario_version: version } : null;
  let inserted = await db.from("tutor_sessions").insert({ ...base, ...extra } as typeof base).select("*").single();
  if (inserted.error && extra && isSchemaUnavailableError(inserted.error)) inserted = await db.from("tutor_sessions").insert(base).select("*").single();
  if (inserted.error || !inserted.data) throw new Error(`tutor session: ${inserted.error?.message}`);
  const session: TutorSessionRow = inserted.data;

  try {
    const ctx = await loadSessionContext(session, access.sprintContext ?? null);
    const opening = await runSessionTurn({
      ctx, idx: 0, learnerText: null, deferTts: true,
      openingInstruction: buildOpeningWithWarmup(OPENING, ctx.learnerProfile),
    });
    return {
      sessionId: session.id, title: ctx.scenario.title, goal: ctx.scenario.goal, teacher: teacherName(ctx.persona),
      maxMinutes: ctx.scenario.max_minutes, startedAt: new Date(session.started_at).toISOString(),
      events: shown(opening.events), ended: opening.ended,
    };
  } catch (e) {
    console.error(`[tutor] opening turn failed (contract ${CONTRACT_VERSION})`, e);
    await abandonSession(session.id);
    throw new ApiError(502, "tutor_unavailable", "The tutor couldn't start just now. Try again in a moment.");
  }
}

async function mine(sessionId: string, userId: string) {
  const session = await loadOwnedSession(sessionId, userId);
  if (!session || session.origin === "ask") throw notFound("That session");
  return session;
}

/** A recording must be a WAV file, which is what the apps make. */
function wav(base64: string) {
  const bytes = Buffer.from(base64, "base64");
  if (bytes.length > 2 * 1024 * 1024) throw new ApiError(413, "too_large", "That recording is too long. Say it in shorter pieces.");
  if (bytes.length < 44 || bytes.toString("latin1", 0, 4) !== "RIFF" || bytes.toString("latin1", 8, 12) !== "WAVE") {
    throw new ApiError(400, "bad_request", "That recording couldn't be read.");
  }
  return { bytes, mimeType: "audio/wav" };
}

const reply = (a: T<typeof TutorAnswer>) => ({ id: a.checkId, value: a.values.length === 1 ? a.values[0] : a.values });

export async function sayToTutor(userId: string, sessionId: string, body: T<typeof TutorSay>): Promise<T<typeof TutorTurn>> {
  if ([body.text, body.audio, body.answer].filter(Boolean).length !== 1) {
    throw new ApiError(400, "bad_request", "Say one thing at a time.");
  }
  const session = await mine(sessionId, userId);
  if (session.status !== "active") throw conflict("session_over", "This session has ended.");
  const ctx = await loadSessionContext(session);
  const idx = ctx.history.length ? Math.max(...ctx.history.map((t) => t.idx)) + 1 : 0;
  // Once time is up there is nothing to listen to: the pipeline says goodbye.
  const over = sessionLimitReason({ idx, sessionStartedAtMs: Date.parse(session.started_at), maxMinutes: ctx.scenario.max_minutes, nowMs: Date.now() });
  const audio = !over && body.audio ? wav(body.audio) : undefined;
  try {
    const result = await runSessionTurn({
      ctx, idx, openingInstruction: "", deferTts: true,
      learnerText: !over ? body.text ?? null : null,
      learnerAudio: audio,
      interaction: !over && body.answer ? reply(body.answer) : null,
    });
    return { heard: result.learnerText ?? body.text ?? null, events: shown(result.events), ended: result.ended };
  } catch (e) {
    if (e instanceof TurnConflictError) throw conflict("still_working", "The tutor is still answering. Try again in a moment.");
    console.error("[tutor] turn failed", e);
    throw new ApiError(502, "tutor_unavailable", "The tutor didn't answer. Try again.");
  }
}

const SCORE_NAMES: Record<string, string> = {
  task: "Getting it done", fluency: "Flow", accuracy: "Accuracy", vocabulary: "Words", pronunciation: "Pronunciation",
};

async function reportOf(session: TutorSessionRow, time: T<typeof TutorTime>): Promise<T<typeof TutorReport>> {
  const db = createServiceClient();
  const { count } = await db.from("tutor_turns").select("idx", { count: "exact", head: true }).eq("session_id", session.id).not("learner_text", "is", null);
  let report: Awaited<ReturnType<typeof finalizeTutorSession>>["report"];
  try {
    ({ report } = await finalizeTutorSession({
      session, learnerSpeakingMs: time.studentMs, teacherSpeakingMs: time.teacherMs,
      // Leaving before saying anything doesn't count as having practised.
      status: count ? "completed" : "abandoned",
      schedule: (job) => after(job),
    }));
  } catch (e) {
    console.error("[tutor] could not finish", e);
    throw new ApiError(502, "tutor_unavailable", "The report couldn't be written yet. Try again in a moment.");
  }
  const { data: named } = session.scenario_id
    ? await db.from("practice_scenarios").select("title").eq("id", session.scenario_id).maybeSingle()
    : { data: null };
  const sprint = (session as { sprint_context?: { scenario?: { title?: string } } | null }).sprint_context;
  return {
    title: named?.title ?? sprint?.scenario?.title ?? "Practice",
    scores: Object.entries(report.scores ?? {}).flatMap(([k, v]) => (typeof v === "number" ? [{ name: SCORE_NAMES[k] ?? k, score: Math.round(v) }] : [])),
    strengths: report.strengths ?? [],
    fixes: (report.mistakes ?? []).map((m) => ({ said: m.said, correct: m.correct, note: m.note ?? null })),
    next: report.nextStep ?? "",
  };
}

export async function finishTutor(userId: string, sessionId: string, time: T<typeof TutorTime>) {
  return reportOf(await mine(sessionId, userId), time);
}

export async function getTutorReport(userId: string, sessionId: string) {
  const session = await mine(sessionId, userId);
  if (session.status === "active") throw conflict("still_going", "This session hasn't ended yet.");
  return reportOf(session, { studentMs: session.learner_speaking_ms, teacherMs: session.teacher_speaking_ms });
}

const voices = new TtsRateLimiter({ limit: 80, windowMs: 10 * 60_000 });

export async function voiceTutor(userId: string, sessionId: string, line: T<typeof TutorLine>): Promise<T<typeof TutorVoice>> {
  if (!voices.check(userId).allowed) throw new ApiError(429, "slow_down", "Too many at once. Wait a moment.");
  const session = await mine(sessionId, userId);
  try {
    const ctx = await loadSessionContext(session);
    const speech = await synthesizeInlineOrCachedSpeech(line.text, personaVoiceName(ctx.persona));
    if (!speech.cached) {
      after(async () => {
        await speech.persistCache().catch((e) => console.warn("[tutor] voice not kept", e));
        if (speech.leader) {
          await recordUsage({
            companyId: session.company_id, userId, sessionId: session.id, model: speech.model, kind: "tts",
            units: speech.totalTokens ?? line.text.length, unit: speech.totalTokens ? "tokens" : "characters",
          });
        }
      });
    }
    return speech.audioBase64 ? { url: null, audio: speech.audioBase64 } : { url: speech.url, audio: null };
  } catch (e) {
    console.warn("[tutor] no voice", e);
    return { url: null, audio: null };
  }
}

// ---- the academy ----

export async function getTutorOverview(db: Db, userId: string, academyId: string): Promise<T<typeof TutorOverview>> {
  await requireStaff(academyId, userId);
  const [settings, seen] = await Promise.all([
    must(db.from("tutor_settings").select("practice_room_enabled, free_practice_minutes_per_month").eq("company_id", academyId).maybeSingle()),
    loadTenantTutorInsights({ companyId: academyId, windowDays: 30 }),
  ]);
  const ids = seen.atRiskLearners.slice(0, 10).map((l) => l.userId);
  const profiles = ids.length ? ((await must(db.from("profiles").select(PROFILE).in("id", ids))) as unknown as Profile[]) : [];
  return {
    settings: {
      practiceOn: settings?.practice_room_enabled ?? DEFAULT_TUTOR_SETTINGS.practice_room_enabled,
      minutesPerMonth: settings?.free_practice_minutes_per_month ?? DEFAULT_TUTOR_SETTINGS.free_practice_minutes_per_month,
    },
    sessions: seen.summary.totalSessions, students: seen.summary.uniqueLearners, minutes: Math.round(seen.summary.totalSpeakingMinutes),
    stuck: seen.summary.topMisconceptions.slice(0, 8).map((m) => ({
      what: m.objectiveText, students: m.learnerCount, example: m.sampleDetails[0] ?? null,
    })),
    struggling: seen.atRiskLearners.slice(0, 10).flatMap((l) => {
      const p = profiles.find((x) => x.id === l.userId);
      return p ? [{ person: person(p), about: l.weakObjectives.slice(0, 3) }] : [];
    }),
  };
}

export async function setTutorSettings(db: Db, userId: string, academyId: string, body: T<typeof TutorSettings>) {
  await requireStaff(academyId, userId);
  // Only these two. Everything else the website set stays as it was.
  await must(db.from("tutor_settings").upsert(
    { company_id: academyId, practice_room_enabled: body.practiceOn, free_practice_minutes_per_month: body.minutesPerMonth },
    { onConflict: "company_id" },
  ));
  return getTutorOverview(db, userId, academyId);
}
