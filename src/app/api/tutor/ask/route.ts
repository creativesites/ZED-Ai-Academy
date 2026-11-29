import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  findOrCreateAskSession,
  listCourseAskHistory,
  loadOwnedAskThread,
} from "@/lib/tutor/server/ask-server";
import { readJson } from "@/lib/tutor/server/session-store";
import { isAskRuntimeEnabled } from "@/lib/tutor/runtime/ask";

// POST /api/tutor/ask: finds or creates the learner's active `ask` session for a lesson.
// GET  /api/tutor/ask: lists recent `ask` conversations for the course (`?courseId=...&lessonId=...`)
//                     or loads one past conversation (`?sessionId=...`).

const postBodySchema = z.object({
  lessonId: z.string().uuid(),
  restart: z.boolean().optional(),
});

const listQuerySchema = z.object({
  courseId: z.string().uuid(),
  lessonId: z.string().uuid(),
});

const sessionQuerySchema = z.object({
  sessionId: z.string().uuid(),
});

export async function GET(req: NextRequest) {
  if (!isAskRuntimeEnabled(process.env.NEXT_PUBLIC_TEACHER_ASK_RUNTIME)) {
    return NextResponse.json({ error: "Not found", reason: "ask_runtime_disabled" }, { status: 404 });
  }

  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const sessionIdParam = req.nextUrl.searchParams.get("sessionId");
  if (sessionIdParam !== null) {
    const parsed = sessionQuerySchema.safeParse({ sessionId: sessionIdParam });
    if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    const result = await loadOwnedAskThread({ userId, sessionId: parsed.data.sessionId });
    if (!result.ok) {
      return NextResponse.json({ error: "Unavailable", reason: result.reason }, { status: result.status });
    }
    return NextResponse.json({
      sessionId: result.sessionId,
      lessonId: result.lessonId,
      lessonTitle: result.lessonTitle,
      status: result.status,
      startedAt: result.startedAt,
      turns: result.turns,
    });
  }

  const parsed = listQuerySchema.safeParse({
    courseId: req.nextUrl.searchParams.get("courseId") ?? "",
    lessonId: req.nextUrl.searchParams.get("lessonId") ?? "",
  });
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const result = await listCourseAskHistory({
    userId,
    courseId: parsed.data.courseId,
    currentLessonId: parsed.data.lessonId,
  });
  if (!result.ok) {
    return NextResponse.json({ error: "Unavailable", reason: result.reason }, { status: result.status });
  }
  return NextResponse.json({ sessions: result.sessions });
}

export async function POST(req: NextRequest) {
  if (!isAskRuntimeEnabled(process.env.NEXT_PUBLIC_TEACHER_ASK_RUNTIME)) {
    return NextResponse.json({ error: "Not found", reason: "ask_runtime_disabled" }, { status: 404 });
  }

  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = postBodySchema.safeParse(await readJson(req));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const result = await findOrCreateAskSession({ userId, lessonId: parsed.data.lessonId, restart: parsed.data.restart });
  if (!result.ok) {
    return NextResponse.json(
      { error: result.status === 429 ? "Too many conversations started recently. Try again later." : "Unavailable", reason: result.reason },
      { status: result.status, ...(result.status === 429 ? { headers: { "Retry-After": "3600" } } : {}) },
    );
  }

  return NextResponse.json({
    sessionId: result.session.id,
    created: result.created,
    turns: result.turns,
  });
}
