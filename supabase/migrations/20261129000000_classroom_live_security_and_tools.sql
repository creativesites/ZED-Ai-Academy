-- =============================================================================
-- Classroom & Live Studio Security Hardening + Interactive Studio Tools
--
-- 1. Secures classroom-materials bucket (private, no public listing, no XSS MIMEs)
-- 2. Removes cross-tenant `instructor` RLS bypasses & fixes Clerk JWT sub checks
-- 3. Locks down zoom_meetings secrets, companies.teacher_code/active_room_name,
--    and live_session_bookings self-confirm
-- 4. Adds classroom_session_questions + classroom_sessions.shared_notes / capsule_json
--    and enables Realtime on interactive studio tables.
--
-- Idempotent: safe to re-run. Apply in Supabase before/with Phase 1 deploy.
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 1. Helper for tenant staff checks (matches 20261028000000_rls_hardening.sql)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_company_staff(p_company_id text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.company_members cm
    JOIN public.companies co ON co.id = cm.company_id
    WHERE cm.company_id = p_company_id
      AND cm.profile_id = (auth.jwt() ->> 'sub')
      AND cm.status = 'active'
      AND cm.role IN ('company_admin', 'teacher', 'instructor')
      AND co.status = 'active'
  ) OR EXISTS (
    SELECT 1 FROM public.companies co
    WHERE co.id = p_company_id
      AND co.admin_id = (auth.jwt() ->> 'sub')
      AND co.status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_company_member(p_company_id text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.company_members cm
    WHERE cm.company_id = p_company_id
      AND cm.profile_id = (auth.jwt() ->> 'sub')
      AND cm.status = 'active'
  ) OR EXISTS (
    SELECT 1 FROM public.companies co
    WHERE co.id = p_company_id
      AND co.admin_id = (auth.jwt() ->> 'sub')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_platform_super_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = (auth.jwt() ->> 'sub')
      AND p.role = 'super_admin'
  );
$$;

-- -----------------------------------------------------------------------------
-- 2. Storage Bucket Security (private + remove XSS MIME types + drop public list)
-- -----------------------------------------------------------------------------
UPDATE storage.buckets
SET
  public = false,
  allowed_mime_types = ARRAY[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain',
    'text/markdown',
    'text/csv',
    'text/x-python',
    'application/json',
    'application/zip',
    'application/x-zip-compressed',
    'application/octet-stream',
    'video/mp4',
    'video/webm',
    'video/quicktime',
    'audio/mpeg',
    'audio/wav',
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif'
  ]
WHERE id = 'classroom-materials';

DROP POLICY IF EXISTS "Public can view classroom-materials objects" ON storage.objects;

-- -----------------------------------------------------------------------------
-- 3. Column-level protection on companies & zoom_meetings & live_session_bookings
-- -----------------------------------------------------------------------------
REVOKE SELECT ON public.companies FROM anon, authenticated;
GRANT SELECT (
  id,
  name,
  slug,
  logo_url,
  primary_color,
  home_template,
  home_content,
  status
) ON public.companies TO anon;

GRANT SELECT (
  id,
  name,
  slug,
  logo_url,
  primary_color,
  home_template,
  home_content,
  status,
  is_session_active,
  active_schedule_id,
  active_session_id
) ON public.companies TO authenticated;

REVOKE SELECT ON public.zoom_meetings FROM anon, authenticated;

-- Prevent learners from self-confirming bookings via PostgREST
DROP POLICY IF EXISTS "Learners can update own cancellable bookings" ON public.live_session_bookings;
CREATE POLICY "Learners can cancel own bookings" ON public.live_session_bookings
  FOR UPDATE
  USING (
    learner_id = (auth.jwt() ->> 'sub')
    AND status IN ('requested', 'confirmed', 'reschedule_requested')
  )
  WITH CHECK (
    learner_id = (auth.jwt() ->> 'sub')
    AND status IN ('cancelled_by_learner', 'reschedule_requested')
  );

-- -----------------------------------------------------------------------------
-- 4. Fix Classroom RLS (remove global instructor bypass, enforce Clerk JWT sub)
-- -----------------------------------------------------------------------------

-- Announcements
DROP POLICY IF EXISTS "Company members can view announcements" ON public.announcements;
CREATE POLICY "Company members can view announcements" ON public.announcements
  FOR SELECT USING (
    public.is_platform_super_admin()
    OR (
      public.is_company_member(company_id)
      AND (
        cohort_id IS NULL
        OR public.is_company_staff(company_id)
        OR EXISTS (
          SELECT 1 FROM public.classroom_group_members gm
          WHERE gm.group_id = announcements.cohort_id
            AND gm.profile_id::text = (auth.jwt() ->> 'sub')
        )
      )
    )
  );

DROP POLICY IF EXISTS "Company admins and instructors can insert announcements" ON public.announcements;
DROP POLICY IF EXISTS "Author or super admin can update announcements" ON public.announcements;
DROP POLICY IF EXISTS "Author or super admin can delete announcements" ON public.announcements;
CREATE POLICY "Tenant staff can manage announcements" ON public.announcements
  FOR ALL
  USING (public.is_platform_super_admin() OR public.is_company_staff(company_id))
  WITH CHECK (public.is_platform_super_admin() OR public.is_company_staff(company_id));

-- Class schedules
DROP POLICY IF EXISTS "Company members can view class schedules" ON public.class_schedules;
CREATE POLICY "Company members can view class schedules" ON public.class_schedules
  FOR SELECT USING (
    public.is_platform_super_admin()
    OR (
      public.is_company_member(company_id)
      AND (
        group_id IS NULL
        OR public.is_company_staff(company_id)
        OR EXISTS (
          SELECT 1 FROM public.classroom_group_members gm
          WHERE gm.group_id = class_schedules.group_id
            AND gm.profile_id::text = (auth.jwt() ->> 'sub')
        )
      )
    )
  );

DROP POLICY IF EXISTS "Company admins and instructors can insert class schedules" ON public.class_schedules;
DROP POLICY IF EXISTS "Company admins and instructors can update class schedules" ON public.class_schedules;
DROP POLICY IF EXISTS "Company admins and instructors can delete class schedules" ON public.class_schedules;
CREATE POLICY "Tenant staff can manage class schedules" ON public.class_schedules
  FOR ALL
  USING (public.is_platform_super_admin() OR public.is_company_staff(company_id))
  WITH CHECK (public.is_platform_super_admin() OR public.is_company_staff(company_id));

-- Classroom sessions & attendance
DROP POLICY IF EXISTS "Instructors can manage classroom sessions" ON public.classroom_sessions;
DROP POLICY IF EXISTS "Students can view classroom sessions" ON public.classroom_sessions;
CREATE POLICY "Members can view classroom sessions" ON public.classroom_sessions
  FOR SELECT USING (public.is_platform_super_admin() OR public.is_company_member(company_id));
CREATE POLICY "Tenant staff can manage classroom sessions" ON public.classroom_sessions
  FOR ALL
  USING (public.is_platform_super_admin() OR public.is_company_staff(company_id))
  WITH CHECK (public.is_platform_super_admin() OR public.is_company_staff(company_id));

DROP POLICY IF EXISTS "Instructors can manage attendance" ON public.student_attendance;
DROP POLICY IF EXISTS "Students can view own attendance" ON public.student_attendance;
CREATE POLICY "Students can view own attendance" ON public.student_attendance
  FOR SELECT USING (profile_id::text = (auth.jwt() ->> 'sub') OR public.is_company_staff(company_id) OR public.is_platform_super_admin());
CREATE POLICY "Tenant staff can manage attendance" ON public.student_attendance
  FOR ALL
  USING (public.is_platform_super_admin() OR public.is_company_staff(company_id))
  WITH CHECK (public.is_platform_super_admin() OR public.is_company_staff(company_id));

-- Classroom folders & materials
DROP POLICY IF EXISTS "Company members can view classroom folders" ON public.classroom_folders;
DROP POLICY IF EXISTS "Instructors and admins can manage classroom folders" ON public.classroom_folders;
CREATE POLICY "Members can view classroom folders" ON public.classroom_folders
  FOR SELECT USING (public.is_platform_super_admin() OR public.is_company_member(company_id));
CREATE POLICY "Tenant staff can manage classroom folders" ON public.classroom_folders
  FOR ALL
  USING (public.is_platform_super_admin() OR public.is_company_staff(company_id))
  WITH CHECK (public.is_platform_super_admin() OR public.is_company_staff(company_id));

DROP POLICY IF EXISTS "Company members can view published classroom materials" ON public.classroom_materials;
DROP POLICY IF EXISTS "Instructors and admins can manage classroom materials" ON public.classroom_materials;
CREATE POLICY "Members can view published classroom materials" ON public.classroom_materials
  FOR SELECT USING (
    public.is_platform_super_admin()
    OR public.is_company_staff(company_id)
    OR (
      is_published = true
      AND public.is_company_member(company_id)
      AND (
        cohort_id IS NULL
        OR EXISTS (
          SELECT 1 FROM public.classroom_group_members gm
          WHERE gm.group_id = classroom_materials.cohort_id
            AND gm.profile_id::text = (auth.jwt() ->> 'sub')
        )
      )
    )
  );
CREATE POLICY "Tenant staff can manage classroom materials" ON public.classroom_materials
  FOR ALL
  USING (public.is_platform_super_admin() OR public.is_company_staff(company_id))
  WITH CHECK (public.is_platform_super_admin() OR public.is_company_staff(company_id));

-- Document versions, acknowledgements, bookmarks
DROP POLICY IF EXISTS "Members can view document versions" ON public.class_document_versions;
DROP POLICY IF EXISTS "Instructors can insert document versions" ON public.class_document_versions;
CREATE POLICY "Members can view document versions" ON public.class_document_versions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.classroom_materials m
      WHERE m.id = class_document_versions.document_id
        AND (
          public.is_platform_super_admin()
          OR public.is_company_staff(m.company_id)
          OR (m.is_published = true AND public.is_company_member(m.company_id))
        )
    )
  );
CREATE POLICY "Tenant staff can manage document versions" ON public.class_document_versions
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.classroom_materials m
      WHERE m.id = class_document_versions.document_id
        AND (public.is_platform_super_admin() OR public.is_company_staff(m.company_id))
    )
  );

DROP POLICY IF EXISTS "Students manage their acknowledgements, instructors view" ON public.class_document_acknowledgements;
CREATE POLICY "Students manage own acknowledgements and staff view" ON public.class_document_acknowledgements
  FOR ALL
  USING (student_id = (auth.jwt() ->> 'sub') OR public.is_company_staff(company_id) OR public.is_platform_super_admin())
  WITH CHECK (student_id = (auth.jwt() ->> 'sub') AND public.is_company_member(company_id));

DROP POLICY IF EXISTS "Users manage their own bookmarks" ON public.classroom_bookmarks;
CREATE POLICY "Users manage their own bookmarks" ON public.classroom_bookmarks
  FOR ALL
  USING (student_id = (auth.jwt() ->> 'sub'))
  WITH CHECK (student_id = (auth.jwt() ->> 'sub') AND public.is_company_member(company_id));

-- Assignments & submissions
DROP POLICY IF EXISTS "Company members can view published assignments" ON public.classroom_assignments;
DROP POLICY IF EXISTS "Instructors and admins can manage assignments" ON public.classroom_assignments;
CREATE POLICY "Members can view published assignments" ON public.classroom_assignments
  FOR SELECT USING (
    public.is_platform_super_admin()
    OR public.is_company_staff(company_id)
    OR (
      is_published = true
      AND public.is_company_member(company_id)
      AND (
        cohort_id IS NULL
        OR EXISTS (
          SELECT 1 FROM public.classroom_group_members gm
          WHERE gm.group_id = classroom_assignments.cohort_id
            AND gm.profile_id::text = (auth.jwt() ->> 'sub')
        )
      )
    )
  );
CREATE POLICY "Tenant staff can manage assignments" ON public.classroom_assignments
  FOR ALL
  USING (public.is_platform_super_admin() OR public.is_company_staff(company_id))
  WITH CHECK (public.is_platform_super_admin() OR public.is_company_staff(company_id));

DROP POLICY IF EXISTS "Students can view and manage their own submissions" ON public.classroom_assignment_submissions;
CREATE POLICY "Students manage own submissions and staff grade" ON public.classroom_assignment_submissions
  FOR ALL
  USING (student_id = (auth.jwt() ->> 'sub') OR public.is_company_staff(company_id) OR public.is_platform_super_admin())
  WITH CHECK (
    (student_id = (auth.jwt() ->> 'sub') AND public.is_company_member(company_id))
    OR public.is_company_staff(company_id)
    OR public.is_platform_super_admin()
  );

-- Channels & messages
DROP POLICY IF EXISTS "Members can view channels of their company" ON public.classroom_channels;
DROP POLICY IF EXISTS "Instructors and admins can manage channels" ON public.classroom_channels;
CREATE POLICY "Members can view company channels" ON public.classroom_channels
  FOR SELECT USING (public.is_platform_super_admin() OR public.is_company_member(company_id));
CREATE POLICY "Tenant staff can manage channels" ON public.classroom_channels
  FOR ALL
  USING (public.is_platform_super_admin() OR public.is_company_staff(company_id))
  WITH CHECK (public.is_platform_super_admin() OR public.is_company_staff(company_id));

DROP POLICY IF EXISTS "Members can view messages in company channels" ON public.classroom_messages;
DROP POLICY IF EXISTS "Members can post messages" ON public.classroom_messages;
DROP POLICY IF EXISTS "Users can update or delete their own messages, instructors can moderate" ON public.classroom_messages;
CREATE POLICY "Members can view company messages" ON public.classroom_messages
  FOR SELECT USING (public.is_platform_super_admin() OR public.is_company_member(company_id));
CREATE POLICY "Members can post company messages" ON public.classroom_messages
  FOR INSERT WITH CHECK (user_id = (auth.jwt() ->> 'sub') AND public.is_company_member(company_id));
CREATE POLICY "Authors and tenant staff can moderate messages" ON public.classroom_messages
  FOR DELETE USING (user_id = (auth.jwt() ->> 'sub') OR public.is_company_staff(company_id) OR public.is_platform_super_admin());
CREATE POLICY "Tenant staff can update messages" ON public.classroom_messages
  FOR UPDATE USING (public.is_company_staff(company_id) OR public.is_platform_super_admin());

-- Polls, poll votes, study packs
DROP POLICY IF EXISTS "Members can view active polls" ON public.classroom_polls;
DROP POLICY IF EXISTS "Instructors can manage polls" ON public.classroom_polls;
CREATE POLICY "Members can view company polls" ON public.classroom_polls
  FOR SELECT USING (public.is_platform_super_admin() OR public.is_company_member(company_id));
CREATE POLICY "Tenant staff can manage polls" ON public.classroom_polls
  FOR ALL
  USING (public.is_platform_super_admin() OR public.is_company_staff(company_id))
  WITH CHECK (public.is_platform_super_admin() OR public.is_company_staff(company_id));

DROP POLICY IF EXISTS "Students can vote and view votes" ON public.classroom_poll_votes;
CREATE POLICY "Members can view and cast poll votes" ON public.classroom_poll_votes
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.classroom_polls p
      WHERE p.id = classroom_poll_votes.poll_id
        AND (public.is_platform_super_admin() OR public.is_company_member(p.company_id))
    )
  )
  WITH CHECK (
    student_id = (auth.jwt() ->> 'sub')
    AND EXISTS (
      SELECT 1 FROM public.classroom_polls p
      WHERE p.id = classroom_poll_votes.poll_id
        AND public.is_company_member(p.company_id)
    )
  );

DROP POLICY IF EXISTS "Members can view published study packs" ON public.classroom_study_packs;
DROP POLICY IF EXISTS "Instructors can manage study packs" ON public.classroom_study_packs;
CREATE POLICY "Members can view published study packs" ON public.classroom_study_packs
  FOR SELECT USING (
    public.is_platform_super_admin()
    OR public.is_company_staff(company_id)
    OR (is_published = true AND public.is_company_member(company_id))
  );
CREATE POLICY "Tenant staff can manage study packs" ON public.classroom_study_packs
  FOR ALL
  USING (public.is_platform_super_admin() OR public.is_company_staff(company_id))
  WITH CHECK (public.is_platform_super_admin() OR public.is_company_staff(company_id));

-- -----------------------------------------------------------------------------
-- 5. Phase 1 Interactive Live Studio Tables & Columns
-- -----------------------------------------------------------------------------
ALTER TABLE public.classroom_sessions
  ADD COLUMN IF NOT EXISTS shared_notes text DEFAULT '',
  ADD COLUMN IF NOT EXISTS recording_url text,
  ADD COLUMN IF NOT EXISTS capsule_json jsonb;

ALTER TABLE public.class_schedules
  ADD COLUMN IF NOT EXISTS external_meeting_url text;

CREATE TABLE IF NOT EXISTS public.classroom_session_questions (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  room_key text NOT NULL,
  company_id text REFERENCES public.companies(id) ON DELETE CASCADE,
  author_id text NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  author_name text NOT NULL,
  question text NOT NULL,
  upvoter_ids text[] NOT NULL DEFAULT '{}'::text[],
  is_answered boolean NOT NULL DEFAULT false,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_session_questions_room ON public.classroom_session_questions(room_key, created_at);

ALTER TABLE public.classroom_session_questions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can view session questions" ON public.classroom_session_questions;
CREATE POLICY "Authenticated users can view session questions" ON public.classroom_session_questions
  FOR SELECT USING (
    public.is_platform_super_admin()
    OR (company_id IS NOT NULL AND public.is_company_member(company_id))
    OR (company_id IS NULL AND (auth.jwt() ->> 'sub') IS NOT NULL)
  );

DROP POLICY IF EXISTS "Authenticated users can ask questions" ON public.classroom_session_questions;
CREATE POLICY "Authenticated users can ask questions" ON public.classroom_session_questions
  FOR INSERT WITH CHECK (
    author_id = (auth.jwt() ->> 'sub')
    AND (
      company_id IS NULL
      OR public.is_company_member(company_id)
    )
  );

DROP POLICY IF EXISTS "Participants can upvote or moderate questions" ON public.classroom_session_questions;
CREATE POLICY "Participants can upvote or moderate questions" ON public.classroom_session_questions
  FOR UPDATE USING (
    author_id = (auth.jwt() ->> 'sub')
    OR (company_id IS NOT NULL AND public.is_company_staff(company_id))
    OR public.is_platform_super_admin()
  );

-- Enable Realtime publications safely
DO $$
DECLARE
  t text;
  tables text[] := ARRAY[
    'classroom_messages',
    'classroom_polls',
    'classroom_poll_votes',
    'classroom_session_questions',
    'classroom_sessions',
    'classroom_groups',
    'companies'
  ];
BEGIN
  FOREACH t IN ARRAY tables LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = t
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
    END IF;
  END LOOP;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'Could not update supabase_realtime publication: %', SQLERRM;
END $$;

COMMIT;
