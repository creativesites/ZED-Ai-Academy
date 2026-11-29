import { auth } from "@clerk/nextjs/server";
import { after, NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import { pinScenarioVersion } from "@/lib/tutor/authoring/versions-server";
import { isSchemaUnavailableError } from "@/lib/tutor/mastery/server";
import { applyModePreference, chooseStartMode } from "@/lib/tutor/mode-policy";
import { resolveTutorAccess } from "@/lib/tutor/server/access";
import { mintLiveToken, warmTutorLineTts } from "@/lib/tutor/server/gemini-calls";
import {
  loadSessionContext,
  personaPronunciationGlossary,
  personaVoiceName,
  type SessionContext,
  type TutorSessionRow,
} from "@/lib/tutor/server/session-context";
import {
  abandonSession,
  countRecentSessionStarts,
  readJson,
  SESSION_STARTS_PER_HOUR,
} from "@/lib/tutor/server/session-store";
import { recordUsage } from "@/lib/tutor/server/usage";
import { runSessionTurn, sessionSystemPrompt } from "@/lib/tutor/server/turn-runner";
import { CONTRACT_VERSION } from "@/lib/tutor/events";
import { buildOpeningWithWarmup } from "@/lib/tutor/warmup";
import { loadLearnerPreferences } from "@/lib/tutor/learner/preferences-server";
import { resolvePreferMode } from "@/lib/tutor/learner/preferences";

// POST /api/tutor/sessions: start a ZAI Tutor session.
// Live mode returns a single-use ephemeral token. Voice and Text mode runs the opening turn server-side.

const RATE_WINDOW_MS = 60 * 60_000;

const OPENING_INSTRUCTION =
  "The learner has just joined the session. Open it now as the teacher: greet the learner in character and begin the first beat of the scenario.";

const startSchema = z
  .object({
    origin: z.enum(["lesson", "assignment", "practice"]),
    scenarioId: z.string().uuid().optional(),
    lessonId: z.string().uuid().optional(),
    assignmentId: z.string().uuid().optional(),
    sprint: z.boolean().optional(),
    courseId: z.string().uuid().optional(),
    focusObjective: z.string().trim().min(1).max(240).optional(),
    objectiveIds: z.array(z.string().uuid()).max(5).optional(),
    companyId: z.string().trim().min(1).max(120).optional(),
    micPermission: z.enum(["granted", "denied", "prompt"]),
    rttMs: z.number().min(0).max(60_000).optional(),
    // Optional client hint. Honoured only when the scenario allows that mode.
    preferMode: z.enum(["live", "voice", "text"]).optional(),
  })
  .superRefine((body, ctx) => {
    if (body.origin === "lesson" && !body.lessonId) {
      ctx.addIssue({ code: "custom", path: ["lessonId"], message: "lessonId is required for lesson sessions" });
    }
    if (body.origin === "assignment" && !body.assignmentId) {
      ctx.addIssue({ code: "custom", path: ["assignmentId"], message: "assignmentId is required for assignment sessions" });
    }
  });

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const recentStarts = await countRecentSessionStarts(userId, RATE_WINDOW_MS);
  if (recentStarts >= SESSION_STARTS_PER_HOUR) {
    return NextResponse.json(
      { error: "Too many tutor sessions started recently. Try again later." },
      { status: 429, headers: { "Retry-After": "3600" } },
    );
  }

  const parsed = startSchema.safeParse(await readJson(req));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request", issues: parsed.error.issues }, { status: 400 });
  }
  const body = parsed.data;

  const access = await resolveTutorAccess({
    userId,
    scenarioId: body.scenarioId,
    origin: body.origin,
    lessonId: body.lessonId,
    assignmentId: body.assignmentId,
    sprint: body.sprint,
    courseId: body.courseId,
    focusObjective: body.focusObjective,
    objectiveIds: body.objectiveIds,
    companyId: body.companyId,
  });
  if (!access.ok) {
    return NextResponse.json({ error: "Access denied", reason: access.reason }, { status: access.status });
  }

  const mode = applyModePreference({
    chosen: chooseStartMode({
      allowedModes: access.allowedModes,
      micPermission: body.micPermission,
      rttMs: body.rttMs,
      liveMinutesLeft: access.liveMinutesLeft,
    }),
    allowedModes: access.allowedModes,
    // P1-07: the learner's saved voice/text preference applies when the client sent no hint.
    preferMode: resolvePreferMode(
      body.preferMode,
      body.preferMode ? null : (await loadLearnerPreferences(userId)).preferences,
    ),
  });

  const serviceClient = createServiceClient();
  const baseInsert = {
    company_id: access.companyId,
    user_id: userId,
    scenario_id: access.sprint ? null : access.scenario.id,
    origin: body.origin,
    lesson_id: access.lessonId,
    assignment_id: access.assignmentId,
    mode,
    status: "active" as const,
  };

  // Pin the flow version this session runs, so editing the flow mid-session does not change it.
  const scenarioVersion = baseInsert.scenario_id ? await pinScenarioVersion(serviceClient, baseInsert.scenario_id) : null;

  let insertRes = await serviceClient
    .from("tutor_sessions")
    .insert(
      access.sprintContext
        ? ({ ...baseInsert, sprint_context: access.sprintContext } as typeof baseInsert)
        : scenarioVersion !== null
          ? ({ ...baseInsert, scenario_version: scenarioVersion } as typeof baseInsert)
          : baseInsert,
    )
    .select("*")
    .single();

  if (insertRes.error && (access.sprintContext || scenarioVersion !== null) && isSchemaUnavailableError(insertRes.error)) {
    insertRes = await serviceClient.from("tutor_sessions").insert(baseInsert).select("*").single();
  }

  const { data: row, error: insertError } = insertRes;
  if (insertError || !row) {
    console.error("[tutor] could not create session:", insertError?.message);
    return NextResponse.json({ error: "Could not start the session" }, { status: 500 });
  }

  const session: TutorSessionRow = row;
  const sessionContext = await loadSessionContext(session, access.sprintContext ?? null).catch(async (err: unknown) => {
    console.error("[tutor] could not load session context:", err);
    await abandonSession(session.id);
    return null;
  });
  if (!sessionContext) {
    return NextResponse.json({ error: "Could not prepare the session" }, { status: 500 });
  }

  const persona = {
    id: sessionContext.persona.id,
    name: sessionContext.persona.name,
    displayName: sessionContext.persona.display_name,
    languages: sessionContext.persona.languages,
    riveVariant: sessionContext.persona.rive_variant,
    voiceName: personaVoiceName(sessionContext.persona),
    pronunciationGlossary: personaPronunciationGlossary(sessionContext.persona),
  };
  const scenario = publicScenario(sessionContext);

  if (mode === "live") {
    const minted = await mintLiveToken({
      systemInstruction: sessionSystemPrompt(sessionContext, "live"),
      voiceName: personaVoiceName(sessionContext.persona),
      skillPack: sessionContext.scenario.skill_pack,
    });
    // Metering records the mint only. Audio seconds are reported by the client on complete.
    await recordUsage({
      companyId: session.company_id,
      userId,
      sessionId: session.id,
      model: minted.liveModel,
      kind: "llm",
      units: 0,
      unit: "token_mint",
    });
    return NextResponse.json({
      sessionId: session.id,
      mode,
      liveToken: minted.token,
      liveModel: minted.liveModel,
      liveTokenExpiresAt: minted.expireTime,
      contractVersion: CONTRACT_VERSION,
      persona,
      scenario,
    });
  }

  try {
    const opening = await runSessionTurn({
      ctx: sessionContext,
      idx: 0,
      learnerText: null,
      openingInstruction: buildOpeningWithWarmup(OPENING_INSTRUCTION, sessionContext.learnerProfile),
      deferTts: true,
    });
    const openingSayLines = opening.events.filter(
      (e): e is Extract<(typeof opening.events)[number], { type: "say" }> => e.type === "say" && !e.audioUrl,
    );
    if (openingSayLines.length > 0 && mode !== "text") {
      after(async () => {
        await Promise.allSettled(
          openingSayLines.map((line) =>
            warmTutorLineTts({
              text: line.text,
              voiceName: persona.voiceName,
              glossary: persona.pronunciationGlossary,
              companyId: session.company_id,
              userId,
              sessionId: session.id,
            }),
          ),
        );
      });
    }
    return NextResponse.json({
      sessionId: session.id,
      mode,
      contractVersion: CONTRACT_VERSION,
      persona,
      scenario,
      openingEvents: opening.events,
    });
  } catch (err) {
    console.error("[tutor] opening turn failed:", err);
    await abandonSession(session.id);
    return NextResponse.json({ error: "The teacher could not start the session. Try again." }, { status: 502 });
  }
}

function publicScenario(ctx: SessionContext) {
  const rawBeats = Array.isArray(ctx.scenario.beats)
    ? (ctx.scenario.beats as Array<{ id?: unknown; goal?: unknown }>)
    : [];
  const beats = rawBeats
    .filter((b) => typeof b.id === "string" && typeof b.goal === "string")
    .map((b) => ({ id: b.id as string, goal: b.goal as string }));
  return {
    id: ctx.scenario.id,
    title: ctx.scenario.title,
    goal: ctx.scenario.goal,
    maxMinutes: ctx.scenario.max_minutes,
    beats,
  };
}
