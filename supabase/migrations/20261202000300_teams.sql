-- Teams: company training inside an academy (LAUNCH_PLAN §5.6).
-- A company creates a team in an academy, shares an invite link, assigns courses and
-- follows progress. Writes go through server actions (service role) with explicit checks;
-- RLS allows reads for the team's own members/managers, academy staff and super admins.

BEGIN;

CREATE TABLE IF NOT EXISTS public.teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id text NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 120),
  org_name text CHECK (org_name IS NULL OR char_length(org_name) <= 160),
  size_band text CHECK (size_band IS NULL OR size_band IN ('1-10', '11-50', '51-200', '201+')),
  created_by text NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  invite_code text NOT NULL UNIQUE CHECK (invite_code ~ '^[A-Za-z0-9]{10,32}$'),
  invites_enabled boolean NOT NULL DEFAULT true,
  -- Reserved for seat licensing once payments exist; NULL = unlimited.
  seat_limit integer CHECK (seat_limit IS NULL OR seat_limit > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS teams_company_idx ON public.teams (company_id);

CREATE TABLE IF NOT EXISTS public.team_members (
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  profile_id text NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('manager', 'member')),
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (team_id, profile_id)
);
CREATE INDEX IF NOT EXISTS team_members_profile_idx ON public.team_members (profile_id);

CREATE TABLE IF NOT EXISTS public.team_course_assignments (
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  due_date date,
  assigned_by text REFERENCES public.profiles(id) ON DELETE SET NULL,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (team_id, course_id)
);

-- Helper: is the current user in this team (optionally as manager)?
CREATE OR REPLACE FUNCTION public.is_team_member(p_team_id uuid, p_manager_only boolean DEFAULT false)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.team_members tm
    WHERE tm.team_id = p_team_id
      AND tm.profile_id = (auth.jwt() ->> 'sub')
      AND (NOT p_manager_only OR tm.role = 'manager')
  );
$$;

ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_course_assignments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Team members read their team" ON public.teams;
CREATE POLICY "Team members read their team" ON public.teams FOR SELECT
  USING (public.is_team_member(id) OR public.is_company_staff(company_id) OR public.is_platform_super_admin());

DROP POLICY IF EXISTS "Team members read the roster" ON public.team_members;
CREATE POLICY "Team members read the roster" ON public.team_members FOR SELECT
  USING (
    profile_id = (auth.jwt() ->> 'sub')
    OR public.is_team_member(team_id, true)
    OR public.is_platform_super_admin()
    OR EXISTS (SELECT 1 FROM public.teams t WHERE t.id = team_id AND public.is_company_staff(t.company_id))
  );

DROP POLICY IF EXISTS "Team members read assignments" ON public.team_course_assignments;
CREATE POLICY "Team members read assignments" ON public.team_course_assignments FOR SELECT
  USING (
    public.is_team_member(team_id)
    OR public.is_platform_super_admin()
    OR EXISTS (SELECT 1 FROM public.teams t WHERE t.id = team_id AND public.is_company_staff(t.company_id))
  );

COMMIT;
