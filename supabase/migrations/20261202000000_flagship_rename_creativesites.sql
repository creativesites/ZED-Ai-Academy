-- Rename the platform tenant to "CreativeSites Academy" with public slug 'creativesites'.
-- The Clerk org id (ZEDAI_TENANT_ID) is unchanged. Old URLs (/academy/zedai/*, zedai.<root>)
-- are redirected in src/proxy.ts. Idempotent.

BEGIN;

UPDATE public.companies
SET slug = 'creativesites',
    name = 'CreativeSites Academy',
    updated_at = now()
WHERE id = 'org_3LE1qkOTLeS7qWI8FiWW4hGHhvr'
  AND slug = 'zedai';

-- platform_tenant_id() used to find the platform tenant by slug 'zedai'. Look it up by the
-- stable org id instead so future slug changes can't break the platform-scenario guard.
CREATE OR REPLACE FUNCTION public.platform_tenant_id()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT co.id FROM public.companies co WHERE co.id = 'org_3LE1qkOTLeS7qWI8FiWW4hGHhvr' LIMIT 1;
$$;

COMMIT;
