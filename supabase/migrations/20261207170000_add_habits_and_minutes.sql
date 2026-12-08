-- Add gym + affirmation habits and a per-day minutes value (used by DSA and Development / Java AI).
ALTER TABLE public.checkins DROP CONSTRAINT IF EXISTS checkins_category_check;
ALTER TABLE public.checkins
  ADD CONSTRAINT checkins_category_check
  CHECK (category IN ('4am', 'dsa', 'development', 'meditation', 'gym', 'affirmation'));

ALTER TABLE public.checkins
  ADD COLUMN IF NOT EXISTS minutes integer NOT NULL DEFAULT 0
  CONSTRAINT checkins_minutes_range CHECK (minutes >= 0 AND minutes <= 1440);

-- Optional free-text note per check-in (e.g. the affirmation you wrote).
ALTER TABLE public.checkins
  ADD COLUMN IF NOT EXISTS note text;
