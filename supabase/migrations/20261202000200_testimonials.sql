-- Real testimonials (LAUNCH_PLAN §5.5).
--  * scope 'platform': about CS Learn, shown on the main site after super-admin approval.
--  * scope 'academy' : about one academy, shown on its landing page after the academy owner
--    approves. Super admin may also promote an approved academy testimonial to the main site.
-- Writes other than the author's own insert/delete go through server actions (service role)
-- that check permissions in code; RLS here only allows reads + the author's own insert.

BEGIN;

CREATE TABLE IF NOT EXISTS public.testimonials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scope text NOT NULL CHECK (scope IN ('platform', 'academy')),
  company_id text REFERENCES public.companies(id) ON DELETE CASCADE,
  author_profile_id text NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  author_name text NOT NULL CHECK (char_length(author_name) BETWEEN 1 AND 120),
  author_title text CHECK (author_title IS NULL OR char_length(author_title) <= 120),
  author_role text NOT NULL CHECK (author_role IN ('owner', 'teacher', 'student', 'company')),
  author_avatar_url text,
  rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  quote text NOT NULL CHECK (char_length(quote) BETWEEN 20 AND 600),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  promoted_to_platform boolean NOT NULL DEFAULT false,
  reviewed_by text REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT testimonials_academy_needs_company CHECK (scope = 'platform' OR company_id IS NOT NULL),
  CONSTRAINT testimonials_promote_only_approved_academy CHECK (
    NOT promoted_to_platform OR (scope = 'academy' AND status = 'approved')
  )
);

-- One testimonial per author per target (they can edit it instead of spamming).
CREATE UNIQUE INDEX IF NOT EXISTS testimonials_one_per_author_target
  ON public.testimonials (author_profile_id, scope, COALESCE(company_id, ''));
CREATE INDEX IF NOT EXISTS testimonials_platform_feed
  ON public.testimonials (created_at DESC) WHERE status = 'approved' AND (scope = 'platform' OR promoted_to_platform);
CREATE INDEX IF NOT EXISTS testimonials_academy_feed
  ON public.testimonials (company_id, status, created_at DESC) WHERE scope = 'academy';

ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone reads approved testimonials" ON public.testimonials;
CREATE POLICY "Anyone reads approved testimonials"
  ON public.testimonials FOR SELECT
  USING (status = 'approved');

DROP POLICY IF EXISTS "Authors read own testimonials" ON public.testimonials;
CREATE POLICY "Authors read own testimonials"
  ON public.testimonials FOR SELECT
  USING (author_profile_id = (SELECT auth.jwt() ->> 'sub'));

DROP POLICY IF EXISTS "Academy staff read their academy testimonials" ON public.testimonials;
CREATE POLICY "Academy staff read their academy testimonials"
  ON public.testimonials FOR SELECT
  USING (scope = 'academy' AND public.is_company_staff(company_id));

DROP POLICY IF EXISTS "Super admins read all testimonials" ON public.testimonials;
CREATE POLICY "Super admins read all testimonials"
  ON public.testimonials FOR SELECT
  USING (public.is_platform_super_admin());

DROP POLICY IF EXISTS "Authors delete own testimonials" ON public.testimonials;
CREATE POLICY "Authors delete own testimonials"
  ON public.testimonials FOR DELETE
  USING (author_profile_id = (SELECT auth.jwt() ->> 'sub'));

COMMIT;
