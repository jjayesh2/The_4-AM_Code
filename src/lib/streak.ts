export type HistoryStatus = "checked" | "missed";
export type HistoryEntry = { date: string; status: HistoryStatus };

export type StreakRow = {
  user_id: string;
  current_streak: number;
  longest_streak: number;
  total_check_ins: number;
  history: HistoryEntry[];
  last_evaluated_date: string | null;
};

export const CHECK_IN_START_MINUTES = 3 * 60; // 03:00
export const CHECK_IN_END_MINUTES = 5 * 60 + 30; // exclusive (03:00:00 - 05:29:59)
export const CHECK_IN_WINDOW_LABEL = "03:00 – 05:30";

export function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = `${d.getMonth() + 1}`.padStart(2, "0");
  const day = `${d.getDate()}`.padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function todayKey(now = new Date()): string {
  return toDateKey(now);
}

export function isCheckInWindowOpen(now = new Date()): boolean {
  const m = now.getHours() * 60 + now.getMinutes();
  return m >= CHECK_IN_START_MINUTES && m < CHECK_IN_END_MINUTES;
}

export function dayOfYear(now = new Date()): number {
  const start = new Date(now.getFullYear(), 0, 0);
  return Math.floor((now.getTime() - start.getTime()) / 86400000);
}

export function statusFor(history: HistoryEntry[], date: string): HistoryStatus | undefined {
  return history.find((h) => h.date === date)?.status;
}

/**
 * Client-side streak evaluation. Marks the previously evaluated day as missed
 * when no check-in was recorded for it and the 05:30 window has passed.
 */
export function checkAndUpdateStreak(row: StreakRow, now = new Date()) {
  const today = todayKey(now);
  if (row.last_evaluated_date === today) {
    return { row, broken: false };
  }

  let history = [...row.history];
  let currentStreak = row.current_streak;
  let broken = false;

  const last = row.last_evaluated_date;
  if (last && last < today) {
    const hasChecked = history.some((h) => h.date === last && h.status === "checked");
    if (!hasChecked) {
      // The 03:00-05:30 window of that day is long gone since today is a later day.
      if (!history.some((h) => h.date === last)) {
        history = [...history, { date: last, status: "missed" as const }];
      }
      if (currentStreak > 0) broken = true;
      currentStreak = 0;
    }

    // Backfill any untouched days between last_evaluated_date and today.
    const cursor = new Date(`${last}T12:00:00`);
    cursor.setDate(cursor.getDate() + 1);
    while (toDateKey(cursor) < today) {
      const key = toDateKey(cursor);
      if (!history.some((h) => h.date === key)) {
        history = [...history, { date: key, status: "missed" as const }];
        if (currentStreak > 0) broken = true;
        currentStreak = 0;
      }
      cursor.setDate(cursor.getDate() + 1);
    }
  }

  const updated: StreakRow = {
    ...row,
    history: history.sort((a, b) => a.date.localeCompare(b.date)),
    current_streak: currentStreak,
    last_evaluated_date: today,
  };

  const changed =
    updated.last_evaluated_date !== row.last_evaluated_date ||
    updated.current_streak !== row.current_streak ||
    updated.history.length !== row.history.length;

  return { row: updated, broken, changed };
}

export function applyCheckIn(row: StreakRow, now = new Date()): StreakRow {
  const today = todayKey(now);
  if (row.history.some((h) => h.date === today && h.status === "checked")) return row;

  const history = row.history.filter((h) => h.date !== today);
  history.push({ date: today, status: "checked" });
  const current = row.current_streak + 1;

  return {
    ...row,
    history: history.sort((a, b) => a.date.localeCompare(b.date)),
    current_streak: current,
    longest_streak: Math.max(current, row.longest_streak),
    total_check_ins: row.total_check_ins + 1,
    last_evaluated_date: today,
  };
}
