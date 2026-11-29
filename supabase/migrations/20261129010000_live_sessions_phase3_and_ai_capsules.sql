-- =============================================================================
-- CS Learn Phase 3 & Phase 4 Migration
-- Multi-tenant live sessions, cron reminder dedupe, grounded PDFs & capsules
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 1. Multi-Tenant Scoping & Reminder Tracking on Live Sessions
-- -----------------------------------------------------------------------------
ALTER TABLE public.live_session_services
  ADD COLUMN IF NOT EXISTS company_id text REFERENCES public.companies(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS cohort_id uuid REFERENCES public.classroom_groups(id) ON DELETE SET NULL;

ALTER TABLE public.instructor_availability_rules
  ADD COLUMN IF NOT EXISTS company_id text REFERENCES public.companies(id) ON DELETE CASCADE;

ALTER TABLE public.instructor_availability_exceptions
  ADD COLUMN IF NOT EXISTS company_id text REFERENCES public.companies(id) ON DELETE CASCADE;

ALTER TABLE public.live_session_bookings
  ADD COLUMN IF NOT EXISTS company_id text REFERENCES public.companies(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS cohort_id uuid REFERENCES public.classroom_groups(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reminder_24h_sent_at timestamptz,
  ADD COLUMN IF NOT EXISTS reminder_15m_sent_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_live_services_company ON public.live_session_services(company_id);
CREATE INDEX IF NOT EXISTS idx_live_bookings_company ON public.live_session_bookings(company_id, starts_at);
CREATE INDEX IF NOT EXISTS idx_live_bookings_reminders ON public.live_session_bookings(status, starts_at)
  WHERE status = 'confirmed';

-- Backfill company_id from courses when linked
UPDATE public.live_session_services s
SET company_id = c.company_id
FROM public.courses c
WHERE s.course_id = c.id
  AND s.company_id IS NULL
  AND c.company_id IS NOT NULL;

UPDATE public.live_session_bookings b
SET company_id = COALESCE(
  (SELECT c.company_id FROM public.courses c WHERE c.id = b.course_id LIMIT 1),
  (SELECT s.company_id FROM public.live_session_services s WHERE s.id = b.service_id LIMIT 1)
)
WHERE b.company_id IS NULL;

-- Prevent overlapping active bookings for the same instructor
DO $$
BEGIN
  CREATE EXTENSION IF NOT EXISTS btree_gist;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'live_bookings_no_instructor_overlap'
  ) THEN
    ALTER TABLE public.live_session_bookings
      ADD CONSTRAINT live_bookings_no_instructor_overlap
      EXCLUDE USING gist (
        instructor_id WITH =,
        tstzrange(starts_at, ends_at, '[)') WITH &&
      )
      WHERE (status IN ('confirmed', 'requested', 'reschedule_requested'));
  END IF;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'Skipped exclusion constraint live_bookings_no_instructor_overlap: %', SQLERRM;
END $$;

-- Deduplication log for cron-triggered schedule reminders
CREATE TABLE IF NOT EXISTS public.live_reminder_dispatches (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  dispatch_key text UNIQUE NOT NULL,
  company_id text REFERENCES public.companies(id) ON DELETE CASCADE,
  schedule_id uuid REFERENCES public.class_schedules(id) ON DELETE CASCADE,
  booking_id uuid REFERENCES public.live_session_bookings(id) ON DELETE CASCADE,
  sent_at timestamptz DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.live_reminder_dispatches ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- 2. Phase 4 Grounded Study Packs, Quiz Attempts & Oral Assessments
-- -----------------------------------------------------------------------------
ALTER TABLE public.classroom_materials
  ADD COLUMN IF NOT EXISTS extracted_text text DEFAULT '';

ALTER TABLE public.classroom_assignments
  ADD COLUMN IF NOT EXISTS tutor_scenario_id uuid;

CREATE TABLE IF NOT EXISTS public.classroom_study_pack_attempts (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  study_pack_id uuid NOT NULL REFERENCES public.classroom_study_packs(id) ON DELETE CASCADE,
  company_id text NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  student_id text NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  score integer NOT NULL,
  total_questions integer NOT NULL,
  answers_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_study_pack_attempts_student
  ON public.classroom_study_pack_attempts(company_id, student_id, study_pack_id);

ALTER TABLE public.classroom_study_pack_attempts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students view own attempts and staff view cohort" ON public.classroom_study_pack_attempts;
CREATE POLICY "Students view own attempts and staff view cohort" ON public.classroom_study_pack_attempts
  FOR SELECT USING (
    student_id = (auth.jwt() ->> 'sub')
    OR public.is_company_staff(company_id)
    OR public.is_platform_super_admin()
  );

DROP POLICY IF EXISTS "Students insert own study pack attempts" ON public.classroom_study_pack_attempts;
CREATE POLICY "Students insert own study pack attempts" ON public.classroom_study_pack_attempts
  FOR INSERT WITH CHECK (
    student_id = (auth.jwt() ->> 'sub')
    AND public.is_company_member(company_id)
  );

COMMIT;
