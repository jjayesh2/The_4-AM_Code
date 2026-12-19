-- Additive: new per-day log table. Existing checkins / streak_data are NOT modified.
CREATE TABLE IF NOT EXISTS public.daily_logs (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date date NOT NULL,
  water_ml integer NOT NULL DEFAULT 0 CONSTRAINT daily_logs_water_range CHECK (water_ml >= 0 AND water_ml <= 20000),
  gym_muscles text[] NOT NULL DEFAULT '{}',
  gym_exercises text,
  gym_minutes integer CONSTRAINT daily_logs_gym_minutes_range CHECK (gym_minutes IS NULL OR (gym_minutes >= 0 AND gym_minutes <= 600)),
  diet jsonb NOT NULL DEFAULT '{}'::jsonb,
  sleep_time text CONSTRAINT daily_logs_sleep_time_fmt CHECK (sleep_time IS NULL OR sleep_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  wake_time text CONSTRAINT daily_logs_wake_time_fmt CHECK (wake_time IS NULL OR wake_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  login_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT daily_logs_user_date_key UNIQUE (user_id, date)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.daily_logs TO authenticated;
GRANT ALL ON public.daily_logs TO service_role;
ALTER TABLE public.daily_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own daily logs" ON public.daily_logs
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.touch_daily_logs_updated_at() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
CREATE TRIGGER daily_logs_touch BEFORE UPDATE ON public.daily_logs
  FOR EACH ROW EXECUTE FUNCTION public.touch_daily_logs_updated_at();
