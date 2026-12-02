-- "Show on CS Learn home": studios flag courses for the main-domain homepage + /courses catalogue.
-- Fair-share selection happens in the app (src/lib/courses/main-home-selection.ts).

BEGIN;

ALTER TABLE public.courses
  ADD COLUMN IF NOT EXISTS show_on_main_home boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS main_home_flagged_at timestamptz;

CREATE INDEX IF NOT EXISTS courses_show_on_main_home_idx
  ON public.courses (main_home_flagged_at DESC)
  WHERE show_on_main_home AND status = 'published';

-- Keep main_home_flagged_at in step with the flag so ordering can't be spoofed by clients.
CREATE OR REPLACE FUNCTION public.courses_track_main_home_flag()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.show_on_main_home THEN
    IF TG_OP = 'INSERT' OR NOT COALESCE(OLD.show_on_main_home, false) THEN
      NEW.main_home_flagged_at := now();
    ELSE
      NEW.main_home_flagged_at := OLD.main_home_flagged_at;
    END IF;
  ELSE
    NEW.main_home_flagged_at := NULL;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS courses_track_main_home_flag ON public.courses;
CREATE TRIGGER courses_track_main_home_flag
  BEFORE INSERT OR UPDATE OF show_on_main_home, main_home_flagged_at ON public.courses
  FOR EACH ROW EXECUTE FUNCTION public.courses_track_main_home_flag();

COMMIT;
