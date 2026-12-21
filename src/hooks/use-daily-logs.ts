import { useCallback, useEffect, useRef, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";
import { todayKey } from "@/lib/streak";
import { emptyLog, type DailyLog } from "@/lib/daily";

// daily_logs isn't in the generated types yet — use an untyped handle (same pattern as use-habits).
const db = supabase as unknown as SupabaseClient;

export type LogPatch = Partial<Omit<DailyLog, "date">>;

export function useDailyLogs(userId: string | undefined) {
  const [logs, setLogs] = useState<Record<string, DailyLog> | null>(null);
  // false when the daily_logs table hasn't been migrated yet — the rest of the app keeps working.
  const [available, setAvailable] = useState(true);
  const today = todayKey();
  const stamped = useRef<string | null>(null);

  useEffect(() => {
    if (!userId) {
      setLogs(null);
      return;
    }
    let cancelled = false;
    db.from("daily_logs")
      .select("*")
      .eq("user_id", userId)
      .order("date", { ascending: false })
      .limit(800)
      .then(({ data, error }: { data: DailyLog[] | null; error: unknown }) => {
        if (cancelled) return;
        if (error) {
          console.error(error);
          setAvailable(false);
          setLogs({});
          return;
        }
        setAvailable(true);
        const map: Record<string, DailyLog> = {};
        for (const r of data ?? []) {
          map[r.date] = {
            ...emptyLog(r.date),
            ...r,
            gym_muscles: r.gym_muscles ?? [],
            diet: (r.diet as DailyLog["diet"]) ?? {},
            chalisa_count: r.chalisa_count ?? 0,
            sleep_slots: Array.isArray(r.sleep_slots) ? r.sleep_slots : [],
            gym_rest: r.gym_rest ?? false,
          };
        }
        setLogs(map);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  /** Merge a patch into a day's row (today by default). Upsert only sends the patched columns, so nothing else is overwritten. */
  const save = useCallback(
    async (patch: LogPatch, date: string = today) => {
      if (!userId) return;
      setLogs((prev) => ({
        ...(prev ?? {}),
        [date]: { ...(prev?.[date] ?? emptyLog(date)), ...patch },
      }));
      const { error } = await db
        .from("daily_logs")
        .upsert({ user_id: userId, date, ...patch }, { onConflict: "user_id,date" });
      if (error) {
        console.error(error);
        setAvailable(false);
      }
    },
    [userId, today],
  );

  // Stamp the first login of the day.
  useEffect(() => {
    if (!userId || logs === null || !available) return;
    if (stamped.current === `${userId}:${today}`) return;
    stamped.current = `${userId}:${today}`;
    if (!logs[today]?.login_at) void save({ login_at: new Date().toISOString() });
  }, [userId, logs, available, today, save]);

  return {
    logs: logs ?? {},
    loading: logs === null,
    available,
    today: logs?.[today] ?? emptyLog(today),
    save,
  };
}
