-- Site Studio V2: brand kit, block-based academy pages, publish history.
--
-- Rollout: every academy switches to V2 (site_version = 2). Academies with no saved V2 page
-- render a homepage converted on the fly from their V1 home_content, so nothing goes blank.
-- Rollback for one academy: UPDATE companies SET site_version = 1 WHERE slug = '...';
-- V1 columns (home_template, home_content) are kept untouched for one release.

-- 1. Brand kit + academy profile + renderer switch -----------------------------------------
ALTER TABLE public.companies
  ADD COLUMN IF NOT EXISTS brand jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS site_version smallint NOT NULL DEFAULT 2;

-- Existing academies: switch to V2 (the column default already covers new ones).
UPDATE public.companies SET site_version = 2 WHERE site_version IS DISTINCT FROM 2;

ALTER TABLE public.companies
  DROP CONSTRAINT IF EXISTS companies_site_version_check;
ALTER TABLE public.companies
  ADD CONSTRAINT companies_site_version_check CHECK (site_version IN (1, 2));

-- 2. Pages ------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.academy_pages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id text NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  -- '' is the homepage; otherwise a lowercase URL segment such as 'about' or 'contact'.
  slug text NOT NULL DEFAULT '',
  title text NOT NULL,
  position smallint NOT NULL DEFAULT 0,
  show_in_nav boolean NOT NULL DEFAULT true,
  -- Page data in Puck-compatible JSON: { root: { props }, content: [{ type, props }] }.
  draft jsonb NOT NULL DEFAULT '{"root":{"props":{}},"content":[]}'::jsonb,
  published jsonb,
  seo jsonb NOT NULL DEFAULT '{}'::jsonb,
  published_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT academy_pages_slug_format CHECK (slug = '' OR slug ~ '^[a-z0-9][a-z0-9-]{0,39}$'),
  CONSTRAINT academy_pages_draft_size CHECK (pg_column_size(draft) < 262144),
  CONSTRAINT academy_pages_unique_slug UNIQUE (company_id, slug)
);

CREATE INDEX IF NOT EXISTS academy_pages_company_idx ON public.academy_pages (company_id, position);

-- 3. Publish history (the app keeps the latest 20 per page) ------------------------------------
CREATE TABLE IF NOT EXISTS public.academy_page_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  page_id uuid NOT NULL REFERENCES public.academy_pages(id) ON DELETE CASCADE,
  company_id text NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  data jsonb NOT NULL,
  seo jsonb NOT NULL DEFAULT '{}'::jsonb,
  published_by text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS academy_page_versions_page_idx
  ON public.academy_page_versions (page_id, created_at DESC);

-- 4. RLS ----------------------------------------------------------------------------------------
-- Server code uses the service role and authorizes in code (src/actions/site.ts). These policies
-- only matter for anon/authenticated keys: visitors may read published pages, nobody writes.
ALTER TABLE public.academy_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academy_page_versions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Published academy pages are public" ON public.academy_pages;
CREATE POLICY "Published academy pages are public"
  ON public.academy_pages FOR SELECT
  USING (published IS NOT NULL);

-- Drafts and history are never readable through the public API.
REVOKE ALL ON public.academy_page_versions FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.academy_pages FROM anon, authenticated;
-- Column-level: the draft column stays private even for published rows.
REVOKE SELECT ON public.academy_pages FROM anon, authenticated;
GRANT SELECT (id, company_id, slug, title, position, show_in_nav, published, seo, published_at)
  ON public.academy_pages TO anon, authenticated;
