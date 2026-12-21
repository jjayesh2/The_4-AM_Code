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

export interface CheckInOptions {
  minutes?: number;
  note?: string;
}

export function useHabits(userId: string | undefined, gymRestDates: string[] = []) {
  const [rows, setRows] = useState<CheckinRow[] | null>(null);
  const today = todayKey();

  useEffect(() => {
    if (!userId) {
      setRows(null);
      return;
    }
    let cancelled = false;
    db.from("checkins")
      .select("category,date,status,minutes,note")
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

  const restKey = gymRestDates.join(",");
  const states = useMemo(() => {
    const gymRest = new Set(restKey ? restKey.split(",") : []);
    const byCategory: Record<string, CheckinRow[]> = {};
    for (const r of rows ?? []) {
      (byCategory[r.category] ??= []).push(r);
    }
    return Object.fromEntries(
      HABITS.map((h) => [h.id, computeHabitState(byCategory[h.id] ?? [], today, h.id === "gym" ? gymRest : undefined)]),
    ) as Record<HabitCategory, HabitState>;
  }, [rows, today, restKey]);

  /** Latest note (e.g. affirmation text) saved for a category. */
  const latestNote = useCallback(
    (category: HabitCategory): string => {
      const withNotes = (rows ?? [])
        .filter((r) => r.category === category && r.note)
        .sort((a, b) => b.date.localeCompare(a.date));
      return withNotes[0]?.note ?? "";
    },
    [rows],
  );

  /**
   * Check in for today. Calling it again for the same day updates the minutes
   * or note instead of creating a duplicate (the table is unique per day).
   */
  const checkIn = useCallback(
    async (category: HabitCategory, opts: CheckInOptions = {}) => {
      if (!userId) return;
      const minutes = Math.min(1440, Math.max(0, Math.round(opts.minutes ?? 0)));
      const note = opts.note?.trim() ? opts.note.trim().slice(0, 500) : null;

      // Optimistic update.
      setRows((prev) => [
        ...(prev ?? []).filter((r) => !(r.category === category && r.date === today)),
        { category, date: today, status: "checked", minutes, note },
      ]);
      const { error } = await db.from("checkins").upsert(
        { user_id: userId, category, date: today, status: "checked", minutes, note },
        { onConflict: "user_id,category,date" },
      );
      if (error) console.error(error);
    },
    [userId, today],
  );

  return { states, loading: rows === null, checkIn, latestNote };
}
