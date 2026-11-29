-- ============================================================
-- AI Teacher Phase 3 (P3-01..P3-06): Educator QA, Cohort Insights & Interventions
--
-- Adds:
--   1. public.ai_eval_runs / public.ai_eval_results
--      Multi-turn Simulation Lab runs & per-persona transcripts/rubrics.
--      Links published versions via practice_scenario_versions.{eval_run_id, gate_override_note}.
--   2. public.tutor_session_reviews
--      Dedicated indexed review table (replaces packing JSON into tutor_reports.tone_stats).
--   3. public.tutor_assignment_learners + additive columns on public.tutor_assignments
--      Per-learner targeted interventions (Fix-It / Revision) with baseline mastery snapshots.
--   4. public.get_tutor_cohort_insights(...) & public.get_tutor_at_risk_learners(...)
--      Exact SQL cohort/course/date-window aggregates enforcing the tutor privacy rule.
--
-- Conventions:
--   * Clerk user IDs are text; RLS wraps `(SELECT auth.jwt() ->> 'sub')` once per query.
--   * Every foreign key column is explicitly indexed.
--   * Analytics RPCs are locked down to `service_role` (`REVOKE ALL FROM PUBLIC, anon, authenticated`).
--   * Additive and idempotent. Server code degrades gracefully until applied by the owner.
-- ============================================================

BEGIN;

-- ------------------------------------------------------------
-- 1. Simulation Lab: ai_eval_runs & ai_eval_results
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ai_eval_runs (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id         text NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  course_id          uuid REFERENCES public.courses(id) ON DELETE SET NULL,
  scenario_id        uuid REFERENCES public.practice_scenarios(id) ON DELETE CASCADE,
  scenario_version   int,
  flow_title         text NOT NULL,
  model              text NOT NULL,
  judge_model        text NOT NULL,
  turns_per_persona  smallint NOT NULL DEFAULT 4 CHECK (turns_per_persona BETWEEN 1 AND 10),
  passed_gate        boolean NOT NULL DEFAULT false,
  overall_score      numeric(4,2) NOT NULL DEFAULT 0 CHECK (overall_score >= 0 AND overall_score <= 4),
  rubric_summary     jsonb NOT NULL DEFAULT '{}'::jsonb,
  critical_failures  jsonb NOT NULL DEFAULT '[]'::jsonb,
  est_tokens         int NOT NULL DEFAULT 0 CHECK (est_tokens >= 0),
  created_by         text REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at         timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.ai_eval_runs IS
  'P3-03 multi-turn Simulation Lab runs against draft or versioned AI Teacher flows. Never contains learner PII.';

CREATE INDEX IF NOT EXISTS ai_eval_runs_scenario_idx
  ON public.ai_eval_runs (scenario_id, created_at DESC)
  WHERE scenario_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS ai_eval_runs_company_idx
  ON public.ai_eval_runs (company_id, created_at DESC);

CREATE INDEX IF NOT EXISTS ai_eval_runs_course_idx
  ON public.ai_eval_runs (course_id, created_at DESC)
  WHERE course_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS ai_eval_runs_created_by_idx
  ON public.ai_eval_runs (created_by)
  WHERE created_by IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.ai_eval_results (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id             uuid NOT NULL REFERENCES public.ai_eval_runs(id) ON DELETE CASCADE,
  persona_id         text NOT NULL,
  persona_label      text NOT NULL,
  passed             boolean NOT NULL DEFAULT false,
  rubric_score       numeric(4,2) NOT NULL DEFAULT 0 CHECK (rubric_score >= 0 AND rubric_score <= 4),
  rubric             jsonb NOT NULL DEFAULT '{}'::jsonb,
  deterministic      jsonb NOT NULL DEFAULT '[]'::jsonb,
  flagged_turns      jsonb NOT NULL DEFAULT '[]'::jsonb,
  transcript         jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at         timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ai_eval_results_run_persona_key UNIQUE (run_id, persona_id)
);

COMMENT ON TABLE public.ai_eval_results IS
  'Per-persona simulated transcript, deterministic checks, and anchored 1..4 rubric scores for a Simulation Lab run.';

CREATE INDEX IF NOT EXISTS ai_eval_results_run_idx
  ON public.ai_eval_results (run_id);

ALTER TABLE public.practice_scenario_versions
  ADD COLUMN IF NOT EXISTS eval_run_id uuid REFERENCES public.ai_eval_runs(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS gate_override_note text;

CREATE INDEX IF NOT EXISTS practice_scenario_versions_eval_run_idx
  ON public.practice_scenario_versions (eval_run_id)
  WHERE eval_run_id IS NOT NULL;

ALTER TABLE public.ai_eval_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_eval_results ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Tenant staff read eval runs" ON public.ai_eval_runs;
CREATE POLICY "Tenant staff read eval runs"
  ON public.ai_eval_runs FOR SELECT TO authenticated
  USING (public.is_company_staff(company_id));

DROP POLICY IF EXISTS "Tenant staff read eval results" ON public.ai_eval_results;
CREATE POLICY "Tenant staff read eval results"
  ON public.ai_eval_results FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.ai_eval_runs r
      WHERE r.id = ai_eval_results.run_id
        AND public.is_company_staff(r.company_id)
    )
  );

-- ------------------------------------------------------------
-- 2. Structured Session Reviews: tutor_session_reviews
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.tutor_session_reviews (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id     uuid NOT NULL REFERENCES public.tutor_sessions(id) ON DELETE CASCADE,
  company_id     text NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  reviewer_id    text REFERENCES public.profiles(id) ON DELETE SET NULL,
  decision       text NOT NULL DEFAULT 'reviewed'
                 CHECK (decision IN ('reviewed', 'flagged_follow_up', 'resolved')),
  notes          text NOT NULL CHECK (char_length(notes) BETWEEN 1 AND 2000),
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT tutor_session_reviews_session_key UNIQUE (session_id)
);

COMMENT ON TABLE public.tutor_session_reviews IS
  'P3-06 staff review records for staff-visible tutor sessions (replaces tone_stats.teacher_review JSON).';

CREATE INDEX IF NOT EXISTS tutor_session_reviews_company_idx
  ON public.tutor_session_reviews (company_id, decision, updated_at DESC);

CREATE INDEX IF NOT EXISTS tutor_session_reviews_reviewer_idx
  ON public.tutor_session_reviews (reviewer_id)
  WHERE reviewer_id IS NOT NULL;

DROP TRIGGER IF EXISTS set_tutor_session_reviews_updated_at ON public.tutor_session_reviews;
CREATE TRIGGER set_tutor_session_reviews_updated_at
  BEFORE UPDATE ON public.tutor_session_reviews
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.tutor_session_reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Tenant staff read session reviews" ON public.tutor_session_reviews;
CREATE POLICY "Tenant staff read session reviews"
  ON public.tutor_session_reviews FOR SELECT TO authenticated
  USING (public.is_company_staff(company_id));

DROP POLICY IF EXISTS "Learners read reviews on own sessions" ON public.tutor_session_reviews;
CREATE POLICY "Learners read reviews on own sessions"
  ON public.tutor_session_reviews FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.tutor_sessions s
      WHERE s.id = tutor_session_reviews.session_id
        AND s.user_id = (SELECT auth.jwt() ->> 'sub')
    )
  );

-- ------------------------------------------------------------
-- 3. Targeted Learner Interventions
-- ------------------------------------------------------------
ALTER TABLE public.tutor_assignments
  ADD COLUMN IF NOT EXISTS course_id uuid REFERENCES public.courses(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS objective_key text,
  ADD COLUMN IF NOT EXISTS intervention_kind text NOT NULL DEFAULT 'manual',
  ADD COLUMN IF NOT EXISTS notes text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'tutor_assignments_intervention_kind_check'
      AND conrelid = 'public.tutor_assignments'::regclass
  ) THEN
    ALTER TABLE public.tutor_assignments
      ADD CONSTRAINT tutor_assignments_intervention_kind_check
      CHECK (intervention_kind IN ('manual', 'fix_it', 'revision')) NOT VALID;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS tutor_assignments_course_idx
  ON public.tutor_assignments (course_id)
  WHERE course_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.tutor_assignment_learners (
  assignment_id       uuid NOT NULL REFERENCES public.tutor_assignments(id) ON DELETE CASCADE,
  user_id             text NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  baseline_p_mastery  numeric(5,4) CHECK (baseline_p_mastery IS NULL OR (baseline_p_mastery >= 0 AND baseline_p_mastery <= 1)),
  created_at          timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (assignment_id, user_id)
);

COMMENT ON TABLE public.tutor_assignment_learners IS
  'P3-06 targeted per-learner recipients for a speaking/teaching assignment, with optional baseline mastery for outcome tracking.';

CREATE INDEX IF NOT EXISTS tutor_assignment_learners_user_idx
  ON public.tutor_assignment_learners (user_id);

ALTER TABLE public.tutor_assignment_learners ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Learners read own targeted assignments" ON public.tutor_assignment_learners;
CREATE POLICY "Learners read own targeted assignments"
  ON public.tutor_assignment_learners FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.jwt() ->> 'sub'));

DROP POLICY IF EXISTS "Tenant staff read targeted assignment learners" ON public.tutor_assignment_learners;
CREATE POLICY "Tenant staff read targeted assignment learners"
  ON public.tutor_assignment_learners FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.tutor_assignments a
      WHERE a.id = tutor_assignment_learners.assignment_id
        AND public.is_company_staff(a.company_id)
    )
  );

-- ------------------------------------------------------------
-- 4. SQL Analytics RPC: get_tutor_cohort_insights
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_tutor_cohort_insights(
  p_company_id text,
  p_course_id  uuid DEFAULT NULL,
  p_group_id   uuid DEFAULT NULL,
  p_since      timestamptz DEFAULT NULL
)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH cohort_filter AS (
    SELECT m.profile_id AS user_id
    FROM public.classroom_group_members m
    JOIN public.classroom_groups g ON g.id = m.group_id
    WHERE p_group_id IS NOT NULL
      AND g.id = p_group_id
      AND g.company_id = p_company_id
  ),
  scoped_sessions AS (
    SELECT
      s.id,
      s.user_id,
      s.status,
      s.origin,
      s.shared_with_teacher,
      s.learner_speaking_ms,
      s.teacher_speaking_ms
    FROM public.tutor_sessions s
    LEFT JOIN public.practice_scenarios sc ON sc.id = s.scenario_id
    LEFT JOIN public.lessons l ON l.id = s.lesson_id
    LEFT JOIN public.modules md ON md.id = l.module_id
    WHERE s.company_id = p_company_id
      AND s.origin <> 'ask'
      AND (p_since IS NULL OR s.started_at >= p_since)
      AND (
        p_course_id IS NULL
        OR sc.course_id = p_course_id
        OR md.course_id = p_course_id
      )
      AND (
        p_group_id IS NULL
        OR s.user_id IN (SELECT user_id FROM cohort_filter)
      )
  ),
  session_totals AS (
    SELECT
      COUNT(*)::int AS total_sessions,
      COUNT(*) FILTER (WHERE status = 'completed')::int AS completed_sessions,
      COALESCE(
        ROUND(SUM(COALESCE(learner_speaking_ms, 0) + COALESCE(teacher_speaking_ms, 0))::numeric / 60000.0),
        0
      )::int AS total_speaking_minutes,
      COUNT(DISTINCT user_id)::int AS session_learners
    FROM scoped_sessions
  ),
  staff_visible_evidence AS (
    SELECT
      e.user_id,
      e.objective_key,
      MAX(e.objective_text) OVER (PARTITION BY e.objective_key) AS latest_objective_text,
      e.result,
      e.detail,
      e.created_at
    FROM public.learner_evidence e
    LEFT JOIN public.tutor_sessions ts ON ts.id = e.session_id
    WHERE e.company_id = p_company_id
      AND (p_course_id IS NULL OR e.course_id = p_course_id)
      AND (p_since IS NULL OR e.created_at >= p_since)
      AND (
        p_group_id IS NULL
        OR e.user_id IN (SELECT user_id FROM cohort_filter)
      )
      -- Privacy rule (PRIV-1): only lesson/assignment/shared/flagged sessions or sessionless quiz/dock checks
      AND (
        e.session_id IS NULL
        OR ts.origin IN ('lesson', 'assignment')
        OR ts.shared_with_teacher = true
        OR ts.status = 'flagged'
      )
  ),
  scoped_mastery AS (
    SELECT
      lm.user_id,
      lm.objective_key,
      lm.objective_text,
      lm.level,
      COALESCE(lm.status, CASE
        WHEN lm.level >= 3 THEN 'secure'
        WHEN lm.level = 2 THEN 'practising'
        WHEN lm.evidence_count > 0 THEN 'learning'
        ELSE 'unseen'
      END) AS status,
      COALESCE(lm.p_mastery, lm.level::numeric / 3.0) AS p_mastery
    FROM public.learner_mastery lm
    WHERE lm.company_id = p_company_id
      AND (p_course_id IS NULL OR lm.course_id = p_course_id)
      AND (
        p_group_id IS NULL
        OR lm.user_id IN (SELECT user_id FROM cohort_filter)
      )
  ),
  objective_agg AS (
    SELECT
      sm.objective_key,
      MAX(sm.objective_text) AS objective_text,
      COUNT(DISTINCT sm.user_id)::int AS learner_count,
      ROUND(AVG(sm.level)::numeric, 2) AS avg_level,
      ROUND(AVG(sm.p_mastery)::numeric * 100.0, 1) AS avg_mastery_pct,
      COUNT(*) FILTER (WHERE sm.status = 'secure' OR sm.level >= 3)::int AS solid_count,
      COUNT(*) FILTER (WHERE sm.status = 'practising')::int AS practising_count,
      COUNT(*) FILTER (WHERE sm.status IN ('learning', 'needs_review', 'unseen') AND sm.level <= 1)::int AS struggling_count,
      COUNT(*) FILTER (WHERE sm.status = 'needs_review')::int AS needs_review_count
    FROM scoped_mastery sm
    GROUP BY sm.objective_key
  ),
  misconception_details AS (
    SELECT
      sve.objective_key,
      MAX(sve.latest_objective_text) AS objective_text,
      COUNT(*) FILTER (WHERE sve.result = 'misconception')::int AS misconception_count,
      COUNT(*) FILTER (WHERE sve.result = 'partial')::int AS partial_count,
      COUNT(DISTINCT sve.user_id) FILTER (WHERE sve.result IN ('misconception', 'partial'))::int AS affected_learners,
      ARRAY(
        SELECT DISTINCT TRIM(d.detail)
        FROM staff_visible_evidence d
        WHERE d.objective_key = sve.objective_key
          AND d.result IN ('misconception', 'partial')
          AND d.detail IS NOT NULL
          AND char_length(TRIM(d.detail)) > 0
        LIMIT 4
      ) AS sample_details,
      ARRAY(
        SELECT DISTINCT u.user_id
        FROM staff_visible_evidence u
        WHERE u.objective_key = sve.objective_key
          AND u.result IN ('misconception', 'partial')
        LIMIT 50
      ) AS affected_user_ids
    FROM staff_visible_evidence sve
    GROUP BY sve.objective_key
    HAVING COUNT(*) FILTER (WHERE sve.result IN ('misconception', 'partial')) > 0
  ),
  distinct_learners AS (
    SELECT COUNT(DISTINCT uid)::int AS unique_learners
    FROM (
      SELECT user_id AS uid FROM scoped_sessions
      UNION
      SELECT user_id AS uid FROM scoped_mastery
      UNION
      SELECT user_id AS uid FROM staff_visible_evidence
    ) u
  )
  SELECT jsonb_build_object(
    'totalSessions', st.total_sessions,
    'completedSessions', st.completed_sessions,
    'completionRatePct', CASE WHEN st.total_sessions > 0
      THEN ROUND((st.completed_sessions::numeric / st.total_sessions::numeric) * 100)::int
      ELSE 0 END,
    'totalSpeakingMinutes', st.total_speaking_minutes,
    'uniqueLearners', dl.unique_learners,
    'trackedObjectives', (SELECT COUNT(*)::int FROM objective_agg),
    'objectives', COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object(
          'objectiveKey', oa.objective_key,
          'objectiveText', oa.objective_text,
          'learnerCount', oa.learner_count,
          'avgLevel', oa.avg_level,
          'avgMasteryPct', oa.avg_mastery_pct,
          'solidCount', oa.solid_count,
          'practisingCount', oa.practising_count,
          'strugglingCount', oa.struggling_count,
          'needsReviewCount', oa.needs_review_count
        )
        ORDER BY oa.avg_level ASC, oa.struggling_count DESC
      )
      FROM (SELECT * FROM objective_agg ORDER BY avg_level ASC, struggling_count DESC LIMIT 20) oa
    ), '[]'::jsonb),
    'topMisconceptions', COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object(
          'objectiveKey', md.objective_key,
          'objectiveText', md.objective_text,
          'misconceptionCount', md.misconception_count,
          'partialCount', md.partial_count,
          'affectedLearners', md.affected_learners,
          'sampleDetails', to_jsonb(md.sample_details),
          'affectedUserIds', to_jsonb(md.affected_user_ids)
        )
        ORDER BY (md.misconception_count * 2 + md.partial_count) DESC, md.affected_learners DESC
      )
      FROM (
        SELECT * FROM misconception_details
        ORDER BY (misconception_count * 2 + partial_count) DESC, affected_learners DESC
        LIMIT 12
      ) md
    ), '[]'::jsonb)
  )
  FROM session_totals st
  CROSS JOIN distinct_learners dl;
$$;

REVOKE ALL ON FUNCTION public.get_tutor_cohort_insights(text, uuid, uuid, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_tutor_cohort_insights(text, uuid, uuid, timestamptz) TO service_role;

-- ------------------------------------------------------------
-- 5. SQL Analytics RPC: get_tutor_at_risk_learners
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_tutor_at_risk_learners(
  p_company_id text,
  p_course_id  uuid DEFAULT NULL,
  p_group_id   uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH cohort_filter AS (
    SELECT m.profile_id AS user_id
    FROM public.classroom_group_members m
    JOIN public.classroom_groups g ON g.id = m.group_id
    WHERE p_group_id IS NOT NULL
      AND g.id = p_group_id
      AND g.company_id = p_company_id
  ),
  learner_stats AS (
    SELECT
      lm.user_id,
      COUNT(*) FILTER (WHERE lm.status IN ('learning', 'needs_review') OR lm.level <= 1)::int AS weak_count,
      COUNT(*) FILTER (WHERE lm.last_result = 'misconception')::int AS misconception_objectives,
      ROUND(AVG(COALESCE(lm.p_mastery, lm.level::numeric / 3.0))::numeric * 100.0, 1) AS avg_mastery_pct,
      MAX(lm.last_evidence_at) AS last_evidence_at,
      ARRAY(
        SELECT sub.objective_text
        FROM public.learner_mastery sub
        WHERE sub.company_id = p_company_id
          AND sub.user_id = lm.user_id
          AND (p_course_id IS NULL OR sub.course_id = p_course_id)
          AND (sub.status IN ('learning', 'needs_review') OR sub.level <= 1)
        ORDER BY COALESCE(sub.p_mastery, sub.level::numeric / 3.0) ASC
        LIMIT 3
      ) AS weak_objectives
    FROM public.learner_mastery lm
    WHERE lm.company_id = p_company_id
      AND (p_course_id IS NULL OR lm.course_id = p_course_id)
      AND (
        p_group_id IS NULL
        OR lm.user_id IN (SELECT user_id FROM cohort_filter)
      )
    GROUP BY lm.user_id
    HAVING
      COUNT(*) FILTER (WHERE lm.status IN ('learning', 'needs_review') OR lm.level <= 1) >= 2
      OR COUNT(*) FILTER (WHERE lm.last_result = 'misconception') >= 1
      OR (
        MAX(lm.last_evidence_at) IS NOT NULL
        AND MAX(lm.last_evidence_at) < now() - interval '10 days'
        AND AVG(COALESCE(lm.p_mastery, lm.level::numeric / 3.0)) < 0.7
      )
  )
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'userId', ls.user_id,
        'fullName', COALESCE(p.full_name, p.email, 'Student'),
        'email', p.email,
        'weakCount', ls.weak_count,
        'misconceptionObjectives', ls.misconception_objectives,
        'avgMasteryPct', ls.avg_mastery_pct,
        'lastEvidenceAt', ls.last_evidence_at,
        'weakObjectives', to_jsonb(ls.weak_objectives)
      )
      ORDER BY ls.misconception_objectives DESC, ls.weak_count DESC, ls.avg_mastery_pct ASC
    ),
    '[]'::jsonb
  )
  FROM (
    SELECT * FROM learner_stats
    ORDER BY misconception_objectives DESC, weak_count DESC, avg_mastery_pct ASC
    LIMIT 25
  ) ls
  LEFT JOIN public.profiles p ON p.id = ls.user_id;
$$;

REVOKE ALL ON FUNCTION public.get_tutor_at_risk_learners(text, uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_tutor_at_risk_learners(text, uuid, uuid) TO service_role;

COMMIT;
