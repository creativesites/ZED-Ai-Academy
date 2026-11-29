import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { meterFor } from "@/lib/ai/meter-server";
import { requireContentAuthor } from "@/lib/authz/content-author-server";
import { assertTenantRefs } from "@/lib/authz/refs-server";
import { requireTenantStaff } from "@/lib/authz/context-server";
import { ZEDAI_TENANT_ID } from "@/lib/tenants/constants";
import { ALL_EVAL_PERSONA_IDS, type EvalPersonaId } from "@/lib/tutor/eval/personas";
import { executeAndPersistSimulationLab, loadScenarioEvalHistory } from "@/lib/tutor/eval/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const personaEnum = z.enum(["struggling", "misconception_prone", "answer_seeker", "fast_learner", "off_topic"]);

const evalPostSchema = z.object({
  companyId: z.string().trim().min(1).max(120).optional(),
  courseId: z.string().uuid().optional().nullable(),
  lessonId: z.string().uuid().optional().nullable(),
  scenarioId: z.string().uuid().optional().nullable(),
  scenarioVersion: z.number().int().min(1).optional().nullable(),
  turnsPerPersona: z.number().int().min(2).max(5).default(3),
  personaIds: z.array(personaEnum).min(1).max(5).optional(),
  title: z.string().trim().min(2).max(160),
  goal: z.string().trim().min(5).max(800),
  skillPack: z.string().trim().min(1).max(60).default("general-tutor"),
  level: z.string().trim().max(40).optional().nullable(),
  maxMinutes: z.number().int().min(1).max(30).default(8),
  beats: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(60),
        goal: z.string().trim().min(1).max(600),
      }),
    )
    .max(12)
    .default([]),
  targetItems: z
    .array(
      z.object({
        text: z.string().trim().min(1).max(160),
        pron: z.string().trim().max(160).optional(),
        meaning: z.string().trim().max(240).optional(),
      }),
    )
    .max(20)
    .default([]),
  objectives: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(80),
        text: z.string().trim().min(2).max(400),
      }),
    )
    .max(10)
    .optional(),
  personaName: z.string().trim().max(80).optional(),
  personalityPrompt: z.string().trim().max(2000).optional(),
  languages: z.array(z.string().trim().max(20)).max(6).optional(),
});

const evalGetSchema = z.object({
  companyId: z.string().trim().min(1).max(120),
  scenarioId: z.string().uuid(),
});

/**
 * GET /api/ai/teacher/eval?companyId=...&scenarioId=...
 * Loads recent Simulation Lab runs (and the latest run's transcripts) for a scenario.
 */
export async function GET(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = evalGetSchema.safeParse({
    companyId: req.nextUrl.searchParams.get("companyId") ?? "",
    scenarioId: req.nextUrl.searchParams.get("scenarioId") ?? "",
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid query parameters" }, { status: 400 });
  }

  try {
    await requireTenantStaff(parsed.data.companyId, userId);
    await assertTenantRefs(parsed.data.companyId, { scenarioId: parsed.data.scenarioId });
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const history = await loadScenarioEvalHistory({
    companyId: parsed.data.companyId,
    scenarioId: parsed.data.scenarioId,
    includeLatestTranscripts: true,
  });
  return NextResponse.json(history);
}

/**
 * POST /api/ai/teacher/eval
 * Runs the multi-turn Simulation Lab suite against a draft or saved AI Teacher flow.
 */
export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const notAuthor = await requireContentAuthor(userId);
  if (notAuthor) return notAuthor;

  const body = await req.json().catch(() => null);
  const parsed = evalPostSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid simulation payload", issues: parsed.error.issues }, { status: 400 });
  }

  const data = parsed.data;
  const companyId = data.companyId || ZEDAI_TENANT_ID;
  try {
    if (data.companyId) {
      await requireTenantStaff(companyId, userId);
    }
    await assertTenantRefs(companyId, {
      courseId: data.courseId ?? null,
      lessonId: data.lessonId ?? null,
      scenarioId: data.scenarioId ?? null,
    });
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const meter = data.companyId
    ? { companyId, userId }
    : await meterFor(userId, { courseId: data.courseId ?? null });
  try {
    const summary = await executeAndPersistSimulationLab({
      companyId,
      userId,
      courseId: data.courseId ?? null,
      lessonId: data.lessonId ?? null,
      scenarioId: data.scenarioId ?? null,
      scenarioVersion: data.scenarioVersion ?? null,
      turnsPerPersona: data.turnsPerPersona,
      personaIds: (data.personaIds as EvalPersonaId[] | undefined) ?? ALL_EVAL_PERSONA_IDS,
      flow: {
        title: data.title,
        goal: data.goal,
        skillPack: data.skillPack,
        level: data.level ?? null,
        maxMinutes: data.maxMinutes,
        beats: data.beats,
        targetItems: data.targetItems,
        objectives: data.objectives,
        personaName: data.personaName,
        personalityPrompt: data.personalityPrompt,
        languages: data.languages,
      },
      meter,
    });
    return NextResponse.json({ summary });
  } catch (err) {
    console.error("[tutor/eval] Simulation Lab failed:", err);
    return NextResponse.json({ error: "Could not complete Simulation Lab run. Try again." }, { status: 502 });
  }
}
