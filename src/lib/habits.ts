import { toDateKey, type HistoryEntry } from "@/lib/streak";

export type HabitCategory = "dsa" | "development" | "meditation";

export const HABITS: { id: HabitCategory; name: string; icon: string }[] = [
  { id: "dsa", name: "DSA", icon: "🧠" },
  { id: "development", name: "Development", icon: "💻" },
  { id: "meditation", name: "Meditation", icon: "🧘" },
];

export interface CheckinRow {
  category: string;
  date: string; // YYYY-MM-DD
  status: string; // "checked" | "missed"
}

export interface HabitState {
  history: HistoryEntry[];
  currentStreak: number;
  longestStreak: number;
  totalCheckIns: number;
  checkedToday: boolean;
}

function dayBefore(key: string): string {
  const d = new Date(`${key}T12:00:00`);
  d.setDate(d.getDate() - 1);
  return toDateKey(d);
}

/**
 * Derive a category's streak state from its raw check-in rows.
 * Evaluation happens on load: any past day after the first check-in with no
 * row counts as missed, which automatically resets the current streak.
 */
export function computeHabitState(rows: CheckinRow[], today: string): HabitState {
  const checked = new Set(
    rows.filter((r) => r.status === "checked").map((r) => r.date),
  );
  const dates = [...checked].sort();
  const first = dates[0];

  // Current streak: consecutive checked days ending today (or yesterday if
  // today hasn't been checked yet).
  let currentStreak = 0;
  let anchor: string | null = null;
  if (checked.has(today)) anchor = today;
  else if (checked.has(dayBefore(today))) anchor = dayBefore(today);
  while (anchor !== null && checked.has(anchor)) {
    currentStreak++;
    anchor = dayBefore(anchor);
  }

  // Longest run of consecutive checked days.
  let longestStreak = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of dates) {
    run = prev !== null && dayBefore(d) === prev ? run + 1 : 1;
    if (run > longestStreak) longestStreak = run;
    prev = d;
  }

  // History for the heatmap: checked days plus derived misses between the
  // first ever check-in and yesterday.
  const history: HistoryEntry[] = [];
  if (first) {
    const cursor = new Date(`${first}T12:00:00`);
    while (toDateKey(cursor) < today) {
      const key = toDateKey(cursor);
      history.push({ date: key, status: checked.has(key) ? "checked" : "missed" });
      cursor.setDate(cursor.getDate() + 1);
    }
  }
  if (checked.has(today)) history.push({ date: today, status: "checked" });

  return {
    history,
    currentStreak,
    longestStreak,
    totalCheckIns: dates.length,
    checkedToday: checked.has(today),
  };
}
