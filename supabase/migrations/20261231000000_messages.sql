-- Messages in the apps: what each person has read, and rooms that belong to a group stay in that group.
-- Safe to run before or after the code that uses it.
BEGIN;

CREATE TABLE IF NOT EXISTS public.classroom_channel_reads (
  channel_id uuid NOT NULL REFERENCES public.classroom_channels(id) ON DELETE CASCADE,
  profile_id text NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  company_id text NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  read_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (channel_id, profile_id)
);
ALTER TABLE public.classroom_channel_reads ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "People keep their own place" ON public.classroom_channel_reads;
CREATE POLICY "People keep their own place" ON public.classroom_channel_reads
  FOR ALL USING (profile_id = (auth.jwt() ->> 'sub'))
  WITH CHECK (profile_id = (auth.jwt() ->> 'sub') AND public.is_company_member(company_id));

-- For each room: how many messages someone hasn't seen (100 means 100 or more), and the newest one.
-- Someone who has never opened a room starts with the last week.
CREATE OR REPLACE FUNCTION public.classroom_channel_news(p_profile text, p_channels uuid[])
RETURNS TABLE (channel_id uuid, unread int, last_name text, last_mine boolean, last_text text, last_attachments jsonb, last_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT c.id,
    (SELECT count(*)::int FROM (
      SELECT 1 FROM classroom_messages m
      WHERE m.channel_id = c.id AND m.user_id <> p_profile AND m.created_at > COALESCE(r.read_at, now() - interval '7 days')
      LIMIT 100) n),
    l.full_name, l.user_id = p_profile, l.content, l.attachments, l.created_at
  FROM unnest(p_channels) AS c(id)
  LEFT JOIN classroom_channel_reads r ON r.channel_id = c.id AND r.profile_id = p_profile
  LEFT JOIN LATERAL (
    SELECT m.user_id, p.full_name, m.content, m.attachments, m.created_at
    FROM classroom_messages m JOIN profiles p ON p.id = m.user_id
    WHERE m.channel_id = c.id ORDER BY m.created_at DESC, m.id DESC LIMIT 1) l ON true;
$$;
REVOKE EXECUTE ON FUNCTION public.classroom_channel_news(text, uuid[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.classroom_channel_news(text, uuid[]) TO service_role;

-- Until now any member of an academy could read, and write in, the rooms of a group they aren't in.
CREATE OR REPLACE FUNCTION public.can_open_channel(p_channel uuid, p_company text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM classroom_channels c
    WHERE c.id = p_channel AND c.company_id = p_company
      AND (is_platform_super_admin() OR is_company_staff(c.company_id)
        OR (is_company_member(c.company_id) AND (c.cohort_id IS NULL OR EXISTS (
          SELECT 1 FROM classroom_group_members g WHERE g.group_id = c.cohort_id AND g.profile_id::text = (auth.jwt() ->> 'sub'))))));
$$;
DROP POLICY IF EXISTS "Members can view company channels" ON public.classroom_channels;
CREATE POLICY "Members can view company channels" ON public.classroom_channels
  FOR SELECT USING (public.can_open_channel(id, company_id));
DROP POLICY IF EXISTS "Members can view company messages" ON public.classroom_messages;
CREATE POLICY "Members can view company messages" ON public.classroom_messages
  FOR SELECT USING (public.can_open_channel(channel_id, company_id));
DROP POLICY IF EXISTS "Members can post company messages" ON public.classroom_messages;
CREATE POLICY "Members can post company messages" ON public.classroom_messages
  FOR INSERT WITH CHECK (user_id = (auth.jwt() ->> 'sub') AND public.can_open_channel(channel_id, company_id));

COMMIT;
