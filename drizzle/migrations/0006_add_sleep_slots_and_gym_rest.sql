ALTER TABLE public.daily_logs ADD COLUMN IF NOT EXISTS sleep_slots jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.daily_logs ADD COLUMN IF NOT EXISTS gym_rest boolean NOT NULL DEFAULT false;