import "server-only";
import { after } from "next/server";
import { aiEmbed } from "@/lib/ai/call";
import { blocksToText } from "@/lib/course-blocks/block-to-text";
import { createServiceClient } from "@/lib/supabase/server";
import { ZEDAI_TENANT_ID } from "@/lib/tenants/constants";
import { courseTenantId } from "../../authz/refs.ts";
import { isSchemaUnavailableError } from "../mastery/server.ts";
import {
  chunkCourseDocument,
  formatCourseRagExcerptsBlock,
  rankKnowledgeChunksLexically,
  shouldRetrieveCourseRag,
  type KnowledgeChunk,
  type KnowledgeSourceKind,
  type RetrievedCourseChunk,
} from "./chunker.ts";

// Course-Wide Hybrid RAG (pgvector cosine + Postgres full-text RRF, with automatic background indexing
// and zero-downtime lexical fallback when a course hasn't been indexed yet or migration is pending).

type LooseQueryResult = { data: unknown; error: { code?: string | null; message?: string | null } | null };

interface LooseChain {
  select(cols: string, opts?: { count?: "exact"; head?: boolean }): LooseChain;
  eq(col: string, val: unknown): LooseChain;
  in(col: string, vals: readonly unknown[]): LooseChain;
  delete(): LooseChain;
  insert(rows: unknown): Promise<LooseQueryResult>;
  then<TResult1 = LooseQueryResult & { count?: number | null }>(
    onfulfilled?: ((value: LooseQueryResult & { count?: number | null }) => TResult1 | PromiseLike<TResult1>) | null,
  ): Promise<TResult1>;
}

interface LooseRagDb {
  from(table: string): LooseChain;
  rpc(fn: string, params: Record<string, unknown>): Promise<LooseQueryResult>;
}

function ragDb(): LooseRagDb {
  return createServiceClient() as unknown as LooseRagDb;
}

function isMissingRagSchema(err: { code?: string | null; message?: string | null } | null | undefined): boolean {
  if (!err) return false;
  if (isSchemaUnavailableError(err)) return true;
  return err.code === "PGRST202" || err.code === "42883" || /match_course_knowledge_chunks|course_knowledge_chunks/i.test(err.message ?? "");
}

function toVectorLiteral(values: readonly number[]): string {
  return `[${values.map((v) => (Number.isFinite(v) ? Number(v.toFixed(6)) : 0)).join(",")}]`;
}

// In-process cooldown so concurrent turns on an unindexed course only trigger one background sync.
const indexingInFlight = new Map<string, number>();
const SYNC_COOLDOWN_MS = 5 * 60_000;

function scheduleBackgroundSync(courseId: string, companyId: string): void {
  const now = Date.now();
  const prev = indexingInFlight.get(courseId) ?? 0;
  if (now - prev < SYNC_COOLDOWN_MS) return;
  indexingInFlight.set(courseId, now);

  const job = () => syncCourseKnowledgeIndex(courseId, companyId).catch((err) => {
    console.warn("[tutor/rag] background course index sync failed:", err instanceof Error ? err.message : err);
  });

  try {
    after(job);
  } catch {
    void job();
  }
}

function stringifyStudyPack(pack: {
  title: string;
  summary?: string | null;
  concepts?: unknown;
  flashcards?: unknown;
}): string {
  const parts: string[] = [];
  if (pack.summary?.trim()) parts.push(pack.summary.trim());
  if (Array.isArray(pack.concepts)) {
    for (const c of pack.concepts) {
      if (typeof c === "string") parts.push(c);
      else if (c && typeof c === "object") {
        const obj = c as Record<string, unknown>;
        const line = [obj.title ?? obj.term ?? obj.name, obj.description ?? obj.definition ?? obj.summary]
          .filter((x): x is string => typeof x === "string" && x.trim().length > 0)
          .join(": ");
        if (line) parts.push(line);
      }
    }
  }
  if (Array.isArray(pack.flashcards)) {
    for (const f of pack.flashcards) {
      if (f && typeof f === "object") {
        const obj = f as Record<string, unknown>;
        const q = typeof obj.front === "string" ? obj.front : typeof obj.question === "string" ? obj.question : "";
        const a = typeof obj.back === "string" ? obj.back : typeof obj.answer === "string" ? obj.answer : "";
        if (q && a) parts.push(`Q: ${q} — A: ${a}`);
      }
    }
  }
  return parts.join("\n\n");
}

/**
 * Collects all published lessons, classroom materials, and study packs for a course and chunks them.
 */
export async function loadRawCourseKnowledgeChunks(courseId: string): Promise<{
  companyId: string;
  chunks: KnowledgeChunk[];
}> {
  const supabase = createServiceClient();
  const db = ragDb();

  const { data: course } = await supabase
    .from("courses")
    .select("id, company_id")
    .eq("id", courseId)
    .maybeSingle();

  const companyId = courseTenantId(course?.company_id ?? null, ZEDAI_TENANT_ID);
  const chunks: KnowledgeChunk[] = [];

  // 1. Course modules -> lessons -> content_blocks
  const { data: modules } = await supabase
    .from("modules")
    .select("id, title, position")
    .eq("course_id", courseId)
    .order("position", { ascending: true });

  const moduleIds = (modules ?? []).map((m) => m.id);
  const moduleTitleById = new Map((modules ?? []).map((m) => [m.id, m.title]));

  if (moduleIds.length > 0) {
    const { data: lessons } = await supabase
      .from("lessons")
      .select("id, module_id, title, position")
      .in("module_id", moduleIds)
      .order("position", { ascending: true });

    const lessonRows = lessons ?? [];
    const lessonIds = lessonRows.map((l) => l.id);

    if (lessonIds.length > 0) {
      const { data: allBlocks } = await supabase
        .from("content_blocks")
        .select("lesson_id, type, content, position")
        .in("lesson_id", lessonIds)
        .order("position", { ascending: true });

      const blocksByLesson = new Map<string, Array<{ type: string; content: unknown }>>();
      for (const b of allBlocks ?? []) {
        const list = blocksByLesson.get(b.lesson_id) ?? [];
        list.push({ type: b.type, content: b.content });
        blocksByLesson.set(b.lesson_id, list);
      }

      for (const lesson of lessonRows) {
        const lessonBlocks = blocksByLesson.get(lesson.id) ?? [];
        const plain = blocksToText(lessonBlocks).trim();
        if (!plain) continue;
        const modTitle = moduleTitleById.get(lesson.module_id);
        const sourceTitle = modTitle ? `${modTitle} › ${lesson.title}` : lesson.title;
        chunks.push(
          ...chunkCourseDocument({
            sourceKind: "lesson",
            sourceId: lesson.id,
            sourceTitle,
            text: plain,
          }),
        );
      }
    }
  }

  // 2. Classroom materials / handouts attached to this course
  const matRes = await db
    .from("classroom_materials")
    .select("id, title, description, category, tags, is_published")
    .eq("course_id", courseId)
    .eq("is_published", true);

  if (!matRes.error && Array.isArray(matRes.data)) {
    for (const raw of matRes.data as Array<{
      id?: string;
      title?: string;
      description?: string | null;
      category?: string | null;
      tags?: string[] | null;
    }>) {
      if (!raw.id || !raw.title) continue;
      const text = [
        raw.description?.trim() ?? "",
        raw.category ? `Category: ${raw.category}` : "",
        Array.isArray(raw.tags) && raw.tags.length > 0 ? `Tags: ${raw.tags.join(", ")}` : "",
      ]
        .filter(Boolean)
        .join("\n");
      if (!text.trim()) continue;
      chunks.push(
        ...chunkCourseDocument({
          sourceKind: "material",
          sourceId: raw.id,
          sourceTitle: raw.title,
          text,
        }),
      );
    }
  }

  // 3. Published AI study packs attached to this course
  const packRes = await db
    .from("classroom_study_packs")
    .select("id, title, summary, concepts, flashcards, is_published")
    .eq("course_id", courseId)
    .eq("is_published", true);

  if (!packRes.error && Array.isArray(packRes.data)) {
    for (const raw of packRes.data as Array<{
      id?: string;
      title?: string;
      summary?: string | null;
      concepts?: unknown;
      flashcards?: unknown;
    }>) {
      if (!raw.id || !raw.title) continue;
      const text = stringifyStudyPack({
        title: raw.title,
        summary: raw.summary,
        concepts: raw.concepts,
        flashcards: raw.flashcards,
      });
      if (!text.trim()) continue;
      chunks.push(
        ...chunkCourseDocument({
          sourceKind: "study_pack",
          sourceId: raw.id,
          sourceTitle: raw.title,
          text,
        }),
      );
    }
  }

  return { companyId, chunks };
}

/**
 * Incrementally syncs `course_knowledge_chunks` for a course: skips any chunk whose `content_hash`
 * already exists with an embedding, embeds new/updated chunks via `gemini-embedding-001` (768-d),
 * and prunes stale chunks.
 */
export async function syncCourseKnowledgeIndex(courseId: string, explicitCompanyId?: string): Promise<{
  synced: number;
  skipped: number;
}> {
  const db = ragDb();
  const { companyId: resolvedCompanyId, chunks } = await loadRawCourseKnowledgeChunks(courseId);
  const companyId = explicitCompanyId || resolvedCompanyId;

  if (chunks.length === 0) return { synced: 0, skipped: 0 };

  const existingRes = await db
    .from("course_knowledge_chunks")
    .select("id, content_hash")
    .eq("course_id", courseId);

  if (existingRes.error) {
    if (isMissingRagSchema(existingRes.error)) return { synced: 0, skipped: chunks.length };
    throw new Error(existingRes.error.message ?? "Failed to read course_knowledge_chunks");
  }

  const existingRows = (Array.isArray(existingRes.data) ? existingRes.data : []) as Array<{
    id: string;
    content_hash: string;
  }>;
  const existingByHash = new Map(existingRows.map((r) => [r.content_hash, r.id]));
  const desiredHashes = new Set(chunks.map((c) => c.contentHash));

  // Prune stale chunks removed from course content
  const staleIds = existingRows.filter((r) => !desiredHashes.has(r.content_hash)).map((r) => r.id);
  if (staleIds.length > 0) {
    await db.from("course_knowledge_chunks").delete().in("id", staleIds);
  }

  const missing = chunks.filter((c) => !existingByHash.has(c.contentHash)).slice(0, 60);
  let synced = 0;

  for (const chunk of missing) {
    let embeddingLiteral: string | null = null;
    try {
      const emb = await aiEmbed(
        {
          text: `${chunk.sourceTitle}\n\n${chunk.content}`,
          dimensions: 768,
          taskType: "RETRIEVAL_DOCUMENT",
        },
        { meter: { companyId, userId: null } },
      );
      embeddingLiteral = toVectorLiteral(emb.values);
    } catch {
      // Even if embedding quota/model is temporarily unavailable, store chunk so FTS still matches!
      embeddingLiteral = null;
    }

    const insertRow = {
      company_id: companyId,
      course_id: courseId,
      lesson_id: chunk.sourceKind === "lesson" ? chunk.sourceId : null,
      material_id: chunk.sourceKind === "material" ? chunk.sourceId : null,
      study_pack_id: chunk.sourceKind === "study_pack" ? chunk.sourceId : null,
      source_kind: chunk.sourceKind,
      source_title: chunk.sourceTitle,
      chunk_index: chunk.chunkIndex,
      content: chunk.content,
      content_hash: chunk.contentHash,
      ...(embeddingLiteral ? { embedding: embeddingLiteral } : {}),
      updated_at: new Date().toISOString(),
    };

    const ins = await db.from("course_knowledge_chunks").insert(insertRow);
    if (!ins.error) synced++;
  }

  return { synced, skipped: chunks.length - missing.length };
}

/**
 * Retrieves a fenced `<course_reference_excerpts>` block from sibling lessons, handouts, and study packs
 * in the course. Excludes `excludeLessonId` (already in the cached prompt prefix) and degrades cleanly
 * to BM25-lite lexical search if `pgvector` has not indexed the course yet.
 */
export async function retrieveCourseRagBlock(input: {
  courseId: string | null;
  companyId: string;
  userId: string;
  sessionId?: string | null;
  excludeLessonId?: string | null;
  learnerText: string | null;
  limit?: number;
}): Promise<string | null> {
  if (!input.courseId || !shouldRetrieveCourseRag(input.learnerText)) {
    return null;
  }
  const query = input.learnerText!.trim();
  const limit = input.limit ?? 4;
  const db = ragDb();

  try {
    // Embed query with tight 1500ms budget so turn latency stays snappy even if embedding is slow.
    let queryEmbeddingLiteral: string | null = null;
    try {
      const embPromise = aiEmbed(
        { text: query, dimensions: 768, taskType: "RETRIEVAL_QUERY" },
        { meter: { companyId: input.companyId, userId: input.userId, sessionId: input.sessionId ?? null } },
      );
      const timeoutPromise = new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500));
      const emb = await Promise.race([embPromise, timeoutPromise]);
      if (emb && emb.values.length === 768) {
        queryEmbeddingLiteral = toVectorLiteral(emb.values);
      }
    } catch {
      queryEmbeddingLiteral = null;
    }

    const rpcRes = await db.rpc("match_course_knowledge_chunks", {
      p_course_id: input.courseId,
      p_query_text: query,
      p_query_embedding: queryEmbeddingLiteral,
      p_exclude_lesson_id: input.excludeLessonId ?? null,
      p_match_count: limit,
    });

    if (!rpcRes.error && Array.isArray(rpcRes.data) && rpcRes.data.length > 0) {
      const excerpts: RetrievedCourseChunk[] = (
        rpcRes.data as Array<{
          source_kind?: string;
          source_title?: string;
          lesson_id?: string | null;
          content?: string;
          rrf_score?: number;
        }>
      )
        .filter((r) => typeof r.content === "string" && r.content.trim().length > 0)
        .map((r) => ({
          sourceKind: (r.source_kind as KnowledgeSourceKind) ?? "lesson",
          sourceTitle: r.source_title ?? "Course reference",
          lessonId: r.lesson_id ?? null,
          content: r.content!,
          score: Number(r.rrf_score ?? 0),
        }));
      return formatCourseRagExcerptsBlock(excerpts);
    }

    // If RPC succeeded with 0 rows, check whether the course has any indexed chunks yet.
    let schemaAvailable = !rpcRes.error;
    if (rpcRes.error && isMissingRagSchema(rpcRes.error)) {
      schemaAvailable = false;
    }

    if (schemaAvailable) {
      const countRes = await db
        .from("course_knowledge_chunks")
        .select("id", { count: "exact", head: true })
        .eq("course_id", input.courseId);
      if (!countRes.error && (countRes.count ?? 0) === 0) {
        scheduleBackgroundSync(input.courseId, input.companyId);
      } else if (!countRes.error && (countRes.count ?? 0) > 0) {
        // Course IS indexed, query simply had no matching excerpts.
        return null;
      }
    }

    // Fallback: instant in-memory BM25-lite lexical ranking over raw course lessons/materials/study packs
    const { chunks } = await loadRawCourseKnowledgeChunks(input.courseId);
    const ranked = rankKnowledgeChunksLexically(chunks, query, {
      limit,
      excludeLessonId: input.excludeLessonId ?? null,
    });
    return formatCourseRagExcerptsBlock(ranked);
  } catch (err) {
    console.warn("[tutor/rag] retrieveCourseRagBlock degraded gracefully:", err instanceof Error ? err.message : err);
    return null;
  }
}
