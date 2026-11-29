-- ============================================================================
-- Migration: Interactive Teaching Board (Contract v4) & Course-Wide pgvector RAG
-- ============================================================================
-- Adds:
-- 1. `vector` extension (`pgvector`) for semantic course embeddings (768-d Matryoshka).
-- 2. `public.course_knowledge_chunks` indexing course lessons, classroom handouts/materials,
--    and published study packs with both full-text `tsvector` (`GIN`) and `vector(768)` (`HNSW`).
-- 3. `public.match_course_knowledge_chunks` Reciprocal Rank Fusion (RRF) hybrid retrieval RPC
--    locked strictly to `service_role`.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS public.course_knowledge_chunks (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id     text NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  course_id      uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  lesson_id      uuid REFERENCES public.lessons(id) ON DELETE CASCADE,
  material_id    uuid REFERENCES public.classroom_materials(id) ON DELETE CASCADE,
  study_pack_id  uuid REFERENCES public.classroom_study_packs(id) ON DELETE CASCADE,
  source_kind    text NOT NULL CHECK (source_kind IN ('lesson', 'material', 'study_pack')),
  source_title   text NOT NULL,
  chunk_index    integer NOT NULL DEFAULT 0 CHECK (chunk_index >= 0),
  content        text NOT NULL,
  content_hash   text NOT NULL,
  tsv            tsvector GENERATED ALWAYS AS (
                   to_tsvector('english', coalesce(source_title, '') || ' ' || coalesce(content, ''))
                 ) STORED,
  embedding      vector(768),
  updated_at     timestamptz NOT NULL DEFAULT now()
);

-- Foreign-key and lookup indexes (Postgres best practices)
CREATE INDEX IF NOT EXISTS idx_course_knowledge_chunks_company
  ON public.course_knowledge_chunks (company_id);

CREATE INDEX IF NOT EXISTS idx_course_knowledge_chunks_course
  ON public.course_knowledge_chunks (course_id, source_kind);

CREATE INDEX IF NOT EXISTS idx_course_knowledge_chunks_lesson
  ON public.course_knowledge_chunks (lesson_id)
  WHERE lesson_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_course_knowledge_chunks_material
  ON public.course_knowledge_chunks (material_id)
  WHERE material_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_course_knowledge_chunks_study_pack
  ON public.course_knowledge_chunks (study_pack_id)
  WHERE study_pack_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_course_knowledge_chunks_hash_dedup
  ON public.course_knowledge_chunks (course_id, source_kind, coalesce(lesson_id, material_id, study_pack_id), chunk_index);

-- Full-text GIN index and HNSW cosine similarity index
CREATE INDEX IF NOT EXISTS idx_course_knowledge_chunks_tsv
  ON public.course_knowledge_chunks USING GIN (tsv);

CREATE INDEX IF NOT EXISTS idx_course_knowledge_chunks_embedding_hnsw
  ON public.course_knowledge_chunks USING hnsw (embedding vector_cosine_ops);

-- Row Level Security (Clerk JWT sub wrapped in scalar subquery for single-evaluation initPlan)
ALTER TABLE public.course_knowledge_chunks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Enrolled learners and staff can read course knowledge chunks" ON public.course_knowledge_chunks;
CREATE POLICY "Enrolled learners and staff can read course knowledge chunks"
  ON public.course_knowledge_chunks
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.enrollments e
      WHERE e.course_id = course_knowledge_chunks.course_id
        AND e.user_id = (SELECT auth.jwt() ->> 'sub')
        AND e.status = 'active'
    )
    OR EXISTS (
      SELECT 1
      FROM public.company_members cm
      WHERE cm.company_id = course_knowledge_chunks.company_id
        AND cm.profile_id = (SELECT auth.jwt() ->> 'sub')
        AND cm.status = 'active'
        AND cm.role IN ('company_admin', 'teacher', 'instructor')
    )
  );

-- Hybrid Reciprocal Rank Fusion (RRF) search over pgvector cosine + Postgres full-text ts_rank_cd
CREATE OR REPLACE FUNCTION public.match_course_knowledge_chunks(
  p_course_id uuid,
  p_query_text text,
  p_query_embedding vector(768) DEFAULT NULL,
  p_exclude_lesson_id uuid DEFAULT NULL,
  p_match_count integer DEFAULT 4
)
RETURNS TABLE (
  id uuid,
  source_kind text,
  source_title text,
  lesson_id uuid,
  material_id uuid,
  study_pack_id uuid,
  chunk_index integer,
  content text,
  rrf_score double precision
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH base AS (
    SELECT c.*
    FROM public.course_knowledge_chunks c
    WHERE c.course_id = p_course_id
      AND (p_exclude_lesson_id IS NULL OR c.lesson_id IS DISTINCT FROM p_exclude_lesson_id)
  ),
  semantic AS (
    SELECT
      b.id,
      row_number() OVER (ORDER BY b.embedding <=> p_query_embedding ASC) AS sem_rank
    FROM base b
    WHERE p_query_embedding IS NOT NULL
      AND b.embedding IS NOT NULL
    ORDER BY b.embedding <=> p_query_embedding ASC
    LIMIT GREATEST(p_match_count * 4, 16)
  ),
  lexical AS (
    SELECT
      b.id,
      row_number() OVER (
        ORDER BY ts_rank_cd(b.tsv, websearch_to_tsquery('english', p_query_text)) DESC
      ) AS lex_rank
    FROM base b
    WHERE length(trim(coalesce(p_query_text, ''))) > 0
      AND b.tsv @@ websearch_to_tsquery('english', p_query_text)
    ORDER BY ts_rank_cd(b.tsv, websearch_to_tsquery('english', p_query_text)) DESC
    LIMIT GREATEST(p_match_count * 4, 16)
  ),
  fused AS (
    SELECT
      coalesce(s.id, l.id) AS id,
      coalesce(1.0 / (60 + s.sem_rank), 0.0) + coalesce(1.0 / (60 + l.lex_rank), 0.0) AS score
    FROM semantic s
    FULL OUTER JOIN lexical l ON s.id = l.id
  )
  SELECT
    b.id,
    b.source_kind,
    b.source_title,
    b.lesson_id,
    b.material_id,
    b.study_pack_id,
    b.chunk_index,
    b.content,
    f.score AS rrf_score
  FROM fused f
  JOIN base b ON b.id = f.id
  WHERE f.score > 0
  ORDER BY f.score DESC
  LIMIT LEAST(GREATEST(p_match_count, 1), 10);
$$;

REVOKE ALL ON FUNCTION public.match_course_knowledge_chunks(uuid, text, vector, uuid, integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.match_course_knowledge_chunks(uuid, text, vector, uuid, integer)
  TO service_role;
