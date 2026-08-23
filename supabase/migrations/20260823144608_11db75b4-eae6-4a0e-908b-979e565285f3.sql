CREATE TABLE public.checkins (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category text NOT NULL,
  date date NOT NULL,
  status text NOT NULL DEFAULT 'checked',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT checkins_category_check CHECK (category IN ('4am', 'dsa', 'development', 'meditation')),
  CONSTRAINT checkins_status_check CHECK (status IN ('checked', 'missed')),
  CONSTRAINT checkins_user_category_date_key UNIQUE (user_id, category, date)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.checkins TO authenticated;
GRANT ALL ON public.checkins TO service_role;
ALTER TABLE public.checkins ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own checkins" ON public.checkins FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);