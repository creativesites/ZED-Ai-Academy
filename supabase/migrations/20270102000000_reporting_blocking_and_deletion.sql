-- What app stores ask of an app where people write to each other and make accounts:
-- report a message, block a person, ask for an account to be deleted.
-- Safe to run before the code that uses it.
BEGIN;

CREATE TABLE IF NOT EXISTS public.message_reports (
  message_id uuid NOT NULL REFERENCES public.classroom_messages(id) ON DELETE CASCADE,
  reporter_id text NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  company_id text NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  reason text CHECK (char_length(reason) <= 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  dismissed_at timestamptz,
  PRIMARY KEY (message_id, reporter_id)
);
CREATE INDEX IF NOT EXISTS message_reports_open ON public.message_reports (company_id, created_at DESC) WHERE dismissed_at IS NULL;
ALTER TABLE public.message_reports ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "People report as themselves" ON public.message_reports;
CREATE POLICY "People report as themselves" ON public.message_reports
  FOR INSERT WITH CHECK (reporter_id = (auth.jwt() ->> 'sub') AND public.is_company_member(company_id));
DROP POLICY IF EXISTS "Staff see reports" ON public.message_reports;
CREATE POLICY "Staff see reports" ON public.message_reports FOR SELECT USING (public.is_company_staff(company_id));

CREATE TABLE IF NOT EXISTS public.blocked_people (
  blocker_id text NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  blocked_id text NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  company_id text NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (blocker_id, blocked_id)
);
ALTER TABLE public.blocked_people ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "People keep their own blocks" ON public.blocked_people;
CREATE POLICY "People keep their own blocks" ON public.blocked_people
  FOR ALL USING (blocker_id = (auth.jwt() ->> 'sub'))
  WITH CHECK (blocker_id = (auth.jwt() ->> 'sub') AND public.is_company_member(company_id));

-- Someone has to act on these: certificates and payment records are kept or removed by hand.
CREATE TABLE IF NOT EXISTS public.account_deletion_requests (
  profile_id text PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  company_id text REFERENCES public.companies(id) ON DELETE SET NULL,
  requested_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.account_deletion_requests ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "People see their own request" ON public.account_deletion_requests;
CREATE POLICY "People see their own request" ON public.account_deletion_requests
  FOR SELECT USING (profile_id = (auth.jwt() ->> 'sub'));

-- Room lists leave out what was said by someone the reader blocked.
CREATE OR REPLACE FUNCTION public.classroom_channel_news(p_profile text, p_channels uuid[])
RETURNS TABLE (channel_id uuid, unread int, last_name text, last_mine boolean, last_text text, last_attachments jsonb, last_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT c.id,
    (SELECT count(*)::int FROM (
      SELECT 1 FROM classroom_messages m
      WHERE m.channel_id = c.id AND m.user_id <> p_profile AND m.created_at > COALESCE(r.read_at, now() - interval '7 days')
        AND NOT EXISTS (SELECT 1 FROM blocked_people b WHERE b.blocker_id = p_profile AND b.blocked_id = m.user_id)
      LIMIT 100) n),
    l.full_name, l.user_id = p_profile, l.content, l.attachments, l.created_at
  FROM unnest(p_channels) AS c(id)
  LEFT JOIN classroom_channel_reads r ON r.channel_id = c.id AND r.profile_id = p_profile
  LEFT JOIN LATERAL (
    SELECT m.user_id, p.full_name, m.content, m.attachments, m.created_at
    FROM classroom_messages m JOIN profiles p ON p.id = m.user_id
    WHERE m.channel_id = c.id
      AND NOT EXISTS (SELECT 1 FROM blocked_people b WHERE b.blocker_id = p_profile AND b.blocked_id = m.user_id)
    ORDER BY m.created_at DESC, m.id DESC LIMIT 1) l ON true;
$$;
REVOKE EXECUTE ON FUNCTION public.classroom_channel_news(text, uuid[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.classroom_channel_news(text, uuid[]) TO service_role;

COMMIT;
