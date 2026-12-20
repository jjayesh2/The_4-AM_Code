-- Additive: number of Hanuman Chalisa readings per day. No existing column or row is touched.
ALTER TABLE public.daily_logs
  ADD COLUMN IF NOT EXISTS chalisa_count integer NOT NULL DEFAULT 0;
ALTER TABLE public.daily_logs
  DROP CONSTRAINT IF EXISTS daily_logs_chalisa_count_range;
ALTER TABLE public.daily_logs
  ADD CONSTRAINT daily_logs_chalisa_count_range CHECK (chalisa_count >= 0 AND chalisa_count <= 200);
