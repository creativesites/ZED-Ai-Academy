-- Throttle guessing of the 8-digit staff join code (src/actions/tenants.ts validateAndJoinStaff).
-- Only failed attempts are stored; rows older than a day are useless and pruned by the action.
CREATE TABLE IF NOT EXISTS public.staff_code_attempts (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  company_id text NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  profile_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS staff_code_attempts_user_idx
  ON public.staff_code_attempts (company_id, profile_id, created_at DESC);
CREATE INDEX IF NOT EXISTS staff_code_attempts_company_idx
  ON public.staff_code_attempts (company_id, created_at DESC);

-- Service role only.
ALTER TABLE public.staff_code_attempts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.staff_code_attempts FROM anon, authenticated;
