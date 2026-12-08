ALTER TABLE public.checkins DROP CONSTRAINT checkins_category_check;
ALTER TABLE public.checkins ADD CONSTRAINT checkins_category_check CHECK (category IN ('4am', 'dsa', 'development', 'meditation', 'gym', 'affirmation'));
ALTER TABLE public.checkins ADD COLUMN minutes integer NOT NULL DEFAULT 0;
ALTER TABLE public.checkins ADD CONSTRAINT checkins_minutes_range_check CHECK (minutes BETWEEN 0 AND 1440);
ALTER TABLE public.checkins ADD COLUMN note text;