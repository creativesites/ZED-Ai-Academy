-- Live classes for the CS Learn apps: the teacher's plan, where the class is now, votes, hands, questions, groups and the recap.
--  * One row per class that happens: a timetable entry and its start time. The timetable itself stays in class_schedules.
--  * The call (sound and pictures) is LiveKit's. Nothing about it is stored here.
--  * The register is written to student_attendance when the teacher finishes, so the website sees it too.
-- Idempotent: safe to re-run. All access is through the server (service role); RLS is on with no policies.

BEGIN;

CREATE TABLE IF NOT EXISTS public.live_classes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id text NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  schedule_id uuid NOT NULL REFERENCES public.class_schedules(id) ON DELETE CASCADE,
  -- Copied from the timetable, so changing next week's class doesn't change what happened.
  title text NOT NULL,
  topic text,
  group_id uuid REFERENCES public.classroom_groups(id) ON DELETE SET NULL,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'on', 'ended', 'done')),
  plan jsonb NOT NULL DEFAULT '[]',
  leader_id text REFERENCES public.profiles(id) ON DELETE SET NULL,
  session_id uuid REFERENCES public.classroom_sessions(id) ON DELETE SET NULL,
  started_at timestamptz,
  ended_at timestamptz,
  -- Where the class is now.
  step int NOT NULL DEFAULT 0,
  step_at timestamptz,
  slide int NOT NULL DEFAULT 0,
  shown boolean NOT NULL DEFAULT false,
  again_at timestamptz,
  speaker_id text REFERENCES public.profiles(id) ON DELETE SET NULL,
  open_mics boolean NOT NULL DEFAULT false,
  table_count int NOT NULL DEFAULT 0,
  question_id uuid,
  board jsonb NOT NULL DEFAULT '[]',
  -- What was done and when, for the recap.
  log jsonb NOT NULL DEFAULT '[]',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (schedule_id, starts_at)
);
CREATE INDEX IF NOT EXISTS live_classes_company ON public.live_classes (company_id, starts_at DESC);

CREATE TABLE IF NOT EXISTS public.live_class_people (
  class_id uuid NOT NULL REFERENCES public.live_classes(id) ON DELETE CASCADE,
  profile_id text NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  company_id text NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  joined_at timestamptz NOT NULL DEFAULT now(),
  -- Null once they leave. Old means their connection dropped.
  seen_at timestamptz DEFAULT now(),
  hand_at timestamptz,
  lost_at timestamptz,
  table_no int,
  spoke boolean NOT NULL DEFAULT false,
  notes text,
  PRIMARY KEY (class_id, profile_id)
);
CREATE INDEX IF NOT EXISTS live_class_people_profile ON public.live_class_people (profile_id);

-- A vote, how a task is going, or how sure they feel. One per person per step.
CREATE TABLE IF NOT EXISTS public.live_class_answers (
  class_id uuid NOT NULL REFERENCES public.live_classes(id) ON DELETE CASCADE,
  step_id text NOT NULL,
  profile_id text NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  company_id text NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  value int NOT NULL CHECK (value BETWEEN 0 AND 9),
  at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (class_id, step_id, profile_id)
);

CREATE TABLE IF NOT EXISTS public.live_class_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id uuid NOT NULL REFERENCES public.live_classes(id) ON DELETE CASCADE,
  company_id text NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  profile_id text NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  quiet boolean NOT NULL DEFAULT false,
  body text NOT NULL,
  answered_at timestamptz,
  answer text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS live_class_questions_class ON public.live_class_questions (class_id, created_at);

CREATE TABLE IF NOT EXISTS public.live_class_question_votes (
  question_id uuid NOT NULL REFERENCES public.live_class_questions(id) ON DELETE CASCADE,
  profile_id text NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  company_id text NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  PRIMARY KEY (question_id, profile_id)
);

ALTER TABLE public.live_classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.live_class_people ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.live_class_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.live_class_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.live_class_question_votes ENABLE ROW LEVEL SECURITY;

COMMIT;
