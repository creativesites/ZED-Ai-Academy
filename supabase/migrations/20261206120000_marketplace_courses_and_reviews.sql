-- ============================================================================
-- Migration: Public Marketplace Courses Flag + Platform & Tenant Reviews System
-- ============================================================================
-- Adds:
-- 1. `public.courses.is_public_marketplace` — lets academies opt published
--    courses into the main CS Learn `/courses` catalog & homepage showcase.
-- 2. `public.platform_reviews` — real user-submitted reviews for both the main
--    CS Learn platform (`company_id IS NULL`) and individual tenant academies
--    (`company_id IS NOT NULL`), replacing all hardcoded/fake testimonials.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. Courses: opt-in flag for main marketplace catalog & homepage
-- ----------------------------------------------------------------------------
ALTER TABLE public.courses
  ADD COLUMN IF NOT EXISTS is_public_marketplace boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_courses_public_marketplace
  ON public.courses (status, is_public_marketplace, created_at DESC)
  WHERE status = 'published' AND is_public_marketplace = true;

-- ----------------------------------------------------------------------------
-- 2. Platform & Tenant Reviews (`public.platform_reviews`)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.platform_reviews (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     text NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  company_id  text REFERENCES public.companies(id) ON DELETE CASCADE,
  author_name text NOT NULL,
  author_role text,
  rating      smallint NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment     text NOT NULL CHECK (char_length(trim(comment)) >= 10),
  status      text NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'hidden')),
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- One review per user for the main platform (company_id IS NULL)
CREATE UNIQUE INDEX IF NOT EXISTS uq_platform_reviews_user_main
  ON public.platform_reviews (user_id)
  WHERE company_id IS NULL;

-- One review per user per tenant academy (company_id IS NOT NULL)
CREATE UNIQUE INDEX IF NOT EXISTS uq_platform_reviews_user_company
  ON public.platform_reviews (user_id, company_id)
  WHERE company_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_platform_reviews_company_status
  ON public.platform_reviews (company_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_platform_reviews_main_status
  ON public.platform_reviews (status, created_at DESC)
  WHERE company_id IS NULL;

-- Touch updated_at trigger
DROP TRIGGER IF EXISTS tr_platform_reviews_updated_at ON public.platform_reviews;
CREATE TRIGGER tr_platform_reviews_updated_at
  BEFORE UPDATE ON public.platform_reviews
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ----------------------------------------------------------------------------
-- 3. Row Level Security for platform_reviews
-- ----------------------------------------------------------------------------
ALTER TABLE public.platform_reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view published platform reviews" ON public.platform_reviews;
CREATE POLICY "Anyone can view published platform reviews"
  ON public.platform_reviews
  FOR SELECT
  TO anon, authenticated
  USING (status = 'published');

DROP POLICY IF EXISTS "Users can manage own reviews" ON public.platform_reviews;
CREATE POLICY "Users can manage own reviews"
  ON public.platform_reviews
  FOR ALL
  TO authenticated
  USING (user_id = (select auth.jwt() ->> 'sub'))
  WITH CHECK (user_id = (select auth.jwt() ->> 'sub'));

DROP POLICY IF EXISTS "Tenant admins can moderate own academy reviews" ON public.platform_reviews;
CREATE POLICY "Tenant admins can moderate own academy reviews"
  ON public.platform_reviews
  FOR UPDATE
  TO authenticated
  USING (
    company_id IS NOT NULL
    AND (
      (select public.is_tenant_role(company_id, ARRAY['company_admin']))
      OR EXISTS (
        SELECT 1 FROM public.companies c
        WHERE c.id = platform_reviews.company_id
          AND c.admin_id = (select auth.jwt() ->> 'sub')
      )
    )
  )
  WITH CHECK (
    company_id IS NOT NULL
    AND (
      (select public.is_tenant_role(company_id, ARRAY['company_admin']))
      OR EXISTS (
        SELECT 1 FROM public.companies c
        WHERE c.id = platform_reviews.company_id
          AND c.admin_id = (select auth.jwt() ->> 'sub')
      )
    )
  );

COMMIT;
