-- Changing the timetable from the CS Learn apps, and registers that outlive it.
--  * Deleting a timetable entry used to delete every register and live class record that came from it. Now they stay.
--  * One class of a weekly entry can be off.
-- Idempotent: safe to re-run.

BEGIN;

ALTER TABLE public.student_attendance DROP CONSTRAINT IF EXISTS student_attendance_schedule_id_fkey;
ALTER TABLE public.student_attendance ADD CONSTRAINT student_attendance_schedule_id_fkey
  FOREIGN KEY (schedule_id) REFERENCES public.class_schedules(id) ON DELETE SET NULL;

-- A record keeps the id of the entry it came from even after the entry is gone: recaps are found by it.
ALTER TABLE public.live_classes DROP CONSTRAINT IF EXISTS live_classes_schedule_id_fkey;
ALTER TABLE public.live_classes DROP CONSTRAINT IF EXISTS live_classes_status_check;
ALTER TABLE public.live_classes ADD CONSTRAINT live_classes_status_check
  CHECK (status IN ('planned', 'on', 'ended', 'done', 'off'));

-- A held class keeps its name too.
ALTER TABLE public.classroom_sessions ADD COLUMN IF NOT EXISTS title text;
UPDATE public.classroom_sessions s SET title = c.title FROM public.class_schedules c WHERE c.id = s.schedule_id AND s.title IS NULL;

CREATE OR REPLACE FUNCTION public.name_classroom_session() RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF NEW.title IS NULL AND NEW.schedule_id IS NOT NULL THEN
    SELECT c.title INTO NEW.title FROM public.class_schedules c WHERE c.id = NEW.schedule_id;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS name_classroom_session ON public.classroom_sessions;
CREATE TRIGGER name_classroom_session BEFORE INSERT ON public.classroom_sessions
  FOR EACH ROW EXECUTE FUNCTION public.name_classroom_session();

CREATE INDEX IF NOT EXISTS idx_student_attendance_session ON public.student_attendance(session_id);
CREATE INDEX IF NOT EXISTS idx_student_attendance_person ON public.student_attendance(company_id, profile_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_classroom_sessions_company ON public.classroom_sessions(company_id, started_at DESC);

COMMIT;
