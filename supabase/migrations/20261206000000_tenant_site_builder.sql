-- ============================================================================
-- Migration: Multi-Page Tenant Site Builder (Puck) + Contact Inquiries
-- ============================================================================
-- Adds:
-- 1. `public.tenant_sites` — 1:1 site configuration per tenant (engine switch:
--    'legacy' | 'builder', starter template, theme, header, footer, contact info).
--    Defaults to 'legacy' so existing working tenant homepages are untouched.
-- 2. `public.tenant_pages` — multi-page Puck JSON storage (draft + published)
--    supporting Home, Courses, About, Contact, and unlimited custom pages.
-- 3. `public.tenant_contact_submissions` — inquiries submitted through each
--    tenant's public Contact Us page.
--
-- Idempotent: safe to re-run. Follows hardened RLS patterns using
-- `(select auth.jwt() ->> 'sub')` and `public.is_tenant_role(...)`.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. tenant_sites (1:1 with public.companies)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.tenant_sites (
  company_id     text PRIMARY KEY REFERENCES public.companies(id) ON DELETE CASCADE,
  site_engine    text NOT NULL DEFAULT 'legacy' CHECK (site_engine IN ('legacy', 'builder')),
  template_id    text NOT NULL DEFAULT 'atelier',
  theme          jsonb NOT NULL DEFAULT '{}'::jsonb,
  header_config  jsonb NOT NULL DEFAULT '{}'::jsonb,
  footer_config  jsonb NOT NULL DEFAULT '{}'::jsonb,
  contact_info   jsonb NOT NULL DEFAULT '{}'::jsonb,
  seo_defaults   jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 2. tenant_pages (multi-page builder content)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.tenant_pages (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id      text NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  slug            text NOT NULL,
  title           text NOT NULL,
  page_type       text NOT NULL DEFAULT 'custom'
                  CHECK (page_type IN ('home', 'courses', 'about', 'contact', 'custom')),
  status          text NOT NULL DEFAULT 'draft'
                  CHECK (status IN ('draft', 'published')),
  draft_data      jsonb NOT NULL DEFAULT '{"content":[],"root":{}}'::jsonb,
  published_data  jsonb,
  seo_title       text,
  seo_description text,
  show_in_nav     boolean NOT NULL DEFAULT true,
  nav_order       integer NOT NULL DEFAULT 0,
  published_at    timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_tenant_pages_company_slug UNIQUE (company_id, slug),
  CONSTRAINT chk_tenant_pages_slug_format CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')
);

CREATE INDEX IF NOT EXISTS idx_tenant_pages_company_status
  ON public.tenant_pages (company_id, status);

CREATE INDEX IF NOT EXISTS idx_tenant_pages_company_nav
  ON public.tenant_pages (company_id, show_in_nav, nav_order)
  WHERE show_in_nav = true;

-- ----------------------------------------------------------------------------
-- 3. tenant_contact_submissions
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.tenant_contact_submissions (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id  text NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  name        text NOT NULL,
  email       text NOT NULL,
  phone       text,
  subject     text,
  message     text NOT NULL,
  status      text NOT NULL DEFAULT 'new'
              CHECK (status IN ('new', 'read', 'replied', 'archived')),
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tenant_contact_submissions_company_created
  ON public.tenant_contact_submissions (company_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 4. updated_at trigger helper
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS tr_tenant_sites_updated_at ON public.tenant_sites;
CREATE TRIGGER tr_tenant_sites_updated_at
  BEFORE UPDATE ON public.tenant_sites
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS tr_tenant_pages_updated_at ON public.tenant_pages;
CREATE TRIGGER tr_tenant_pages_updated_at
  BEFORE UPDATE ON public.tenant_pages
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ----------------------------------------------------------------------------
-- 5. Row Level Security
-- ----------------------------------------------------------------------------
ALTER TABLE public.tenant_sites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenant_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenant_contact_submissions ENABLE ROW LEVEL SECURITY;

-- tenant_sites: public read for rendering public academy websites
DROP POLICY IF EXISTS "Public can view tenant sites" ON public.tenant_sites;
CREATE POLICY "Public can view tenant sites"
  ON public.tenant_sites
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Tenant admins manage own site" ON public.tenant_sites;
CREATE POLICY "Tenant admins manage own site"
  ON public.tenant_sites
  FOR ALL
  TO authenticated
  USING (
    (select public.is_tenant_role(company_id, ARRAY['company_admin']))
    OR EXISTS (
      SELECT 1 FROM public.companies c
      WHERE c.id = tenant_sites.company_id
        AND c.admin_id = (select auth.jwt() ->> 'sub')
    )
  )
  WITH CHECK (
    (select public.is_tenant_role(company_id, ARRAY['company_admin']))
    OR EXISTS (
      SELECT 1 FROM public.companies c
      WHERE c.id = tenant_sites.company_id
        AND c.admin_id = (select auth.jwt() ->> 'sub')
    )
  );

-- tenant_pages: public reads published pages; tenant admins manage all pages
DROP POLICY IF EXISTS "Public can view published tenant pages" ON public.tenant_pages;
CREATE POLICY "Public can view published tenant pages"
  ON public.tenant_pages
  FOR SELECT
  TO anon, authenticated
  USING (status = 'published');

DROP POLICY IF EXISTS "Tenant admins manage own pages" ON public.tenant_pages;
CREATE POLICY "Tenant admins manage own pages"
  ON public.tenant_pages
  FOR ALL
  TO authenticated
  USING (
    (select public.is_tenant_role(company_id, ARRAY['company_admin']))
    OR EXISTS (
      SELECT 1 FROM public.companies c
      WHERE c.id = tenant_pages.company_id
        AND c.admin_id = (select auth.jwt() ->> 'sub')
    )
  )
  WITH CHECK (
    (select public.is_tenant_role(company_id, ARRAY['company_admin']))
    OR EXISTS (
      SELECT 1 FROM public.companies c
      WHERE c.id = tenant_pages.company_id
        AND c.admin_id = (select auth.jwt() ->> 'sub')
    )
  );

-- tenant_contact_submissions: tenant admins read/update/delete; inserts happen via server action
DROP POLICY IF EXISTS "Tenant admins view own contact submissions" ON public.tenant_contact_submissions;
CREATE POLICY "Tenant admins view own contact submissions"
  ON public.tenant_contact_submissions
  FOR SELECT
  TO authenticated
  USING (
    (select public.is_tenant_role(company_id, ARRAY['company_admin']))
    OR EXISTS (
      SELECT 1 FROM public.companies c
      WHERE c.id = tenant_contact_submissions.company_id
        AND c.admin_id = (select auth.jwt() ->> 'sub')
    )
  );

DROP POLICY IF EXISTS "Tenant admins update own contact submissions" ON public.tenant_contact_submissions;
CREATE POLICY "Tenant admins update own contact submissions"
  ON public.tenant_contact_submissions
  FOR UPDATE
  TO authenticated
  USING (
    (select public.is_tenant_role(company_id, ARRAY['company_admin']))
    OR EXISTS (
      SELECT 1 FROM public.companies c
      WHERE c.id = tenant_contact_submissions.company_id
        AND c.admin_id = (select auth.jwt() ->> 'sub')
    )
  )
  WITH CHECK (
    (select public.is_tenant_role(company_id, ARRAY['company_admin']))
    OR EXISTS (
      SELECT 1 FROM public.companies c
      WHERE c.id = tenant_contact_submissions.company_id
        AND c.admin_id = (select auth.jwt() ->> 'sub')
    )
  );

DROP POLICY IF EXISTS "Tenant admins delete own contact submissions" ON public.tenant_contact_submissions;
CREATE POLICY "Tenant admins delete own contact submissions"
  ON public.tenant_contact_submissions
  FOR DELETE
  TO authenticated
  USING (
    (select public.is_tenant_role(company_id, ARRAY['company_admin']))
    OR EXISTS (
      SELECT 1 FROM public.companies c
      WHERE c.id = tenant_contact_submissions.company_id
        AND c.admin_id = (select auth.jwt() ->> 'sub')
    )
  );

COMMIT;
