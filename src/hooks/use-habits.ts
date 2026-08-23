import { useCallback, useEffect, useMemo, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";
import { todayKey } from "@/lib/streak";
import {
  computeHabitState,
  HABITS,
  type CheckinRow,
  type HabitCategory,
  type HabitState,
} from "@/lib/habits";

// The generated Database types don't include the checkins table yet, so use
// an untyped handle for these queries.
const db = supabase as unknown as SupabaseClient;

export function useHabits(userId: string | undefined) {
  const [rows, setRows] = useState<CheckinRow[] | null>(null);
  const today = todayKey();

  useEffect(() => {
    if (!userId) {
      setRows(null);
      return;
    }
    let cancelled = false;
    db.from("checkins")
      .select("category,date,status")
      .eq("user_id", userId)
      .then(({ data, error }: { data: CheckinRow[] | null; error: unknown }) => {
        if (cancelled) return;
        if (error) console.error(error);
        setRows(data ?? []);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const states = useMemo(() => {
    const byCategory: Record<string, CheckinRow[]> = {};
    for (const r of rows ?? []) {
      (byCategory[r.category] ??= []).push(r);
    }
    return Object.fromEntries(
      HABITS.map((h) => [h.id, computeHabitState(byCategory[h.id] ?? [], today)]),
    ) as Record<HabitCategory, HabitState>;
  }, [rows, today]);

  const checkIn = useCallback(
    async (category: HabitCategory) => {
      if (!userId) return;
      // Optimistic update.
      setRows((prev) => [
        ...(prev ?? []).filter((r) => !(r.category === category && r.date === today)),
        { category, date: today, status: "checked" },
      ]);
      const { error } = await db.from("checkins").upsert(
        { user_id: userId, category, date: today, status: "checked" },
        { onConflict: "user_id,category,date" },
      );
      if (error) console.error(error);
    },
    [userId, today],
  );

  return { states, loading: rows === null, checkIn };
}
