import { toDateKey, type HistoryEntry } from "@/lib/streak";

export type HabitCategory = "development" | "dsa" | "gym" | "meditation" | "affirmation";

export interface HabitDef {
  id: HabitCategory;
  name: string;
  icon: string;
  /** Ask for minutes spent when checking in. */
  tracksTime: boolean;
  /** Ask for a short written note (the affirmation text). */
  tracksNote?: boolean;
}

// "development" keeps its old id so existing check-ins and streaks stay intact;
// it is now shown as Java AI Dev.
export const HABITS: HabitDef[] = [
  { id: "development", name: "Java AI Dev", icon: "⚡", tracksTime: true },
  { id: "dsa", name: "DSA", icon: "🧠", tracksTime: true },
  { id: "gym", name: "Gym", icon: "🛡️", tracksTime: false },
  { id: "meditation", name: "Meditation", icon: "🧘", tracksTime: false },
  { id: "affirmation", name: "Affirmation", icon: "✨", tracksTime: false, tracksNote: true },
];

export interface CheckinRow {
  category: string;
  date: string; // YYYY-MM-DD
  status: string; // "checked" | "missed"
  minutes?: number | null;
  note?: string | null;
}

export interface HabitState {
  history: HistoryEntry[];
  currentStreak: number;
  longestStreak: number;
  totalCheckIns: number;
  checkedToday: boolean;
  /** Minutes logged per checked day (YYYY-MM-DD → minutes). */
  minutesByDate: Record<string, number>;
  todayMinutes: number;
  totalMinutes: number;
  /** Minutes logged in the last 7 days including today. */
  weekMinutes: number;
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
export function computeHabitState(
  rows: CheckinRow[],
  today: string,
  /** Declared rest days: they don't break the streak, but they don't add to it either. */
  restDates: ReadonlySet<string> = new Set(),
): HabitState {
  const checkedRows = rows.filter((r) => r.status === "checked");
  const checked = new Set(checkedRows.map((r) => r.date));
  const dates = [...checked].sort();
  const first = dates[0];

  const minutesByDate: Record<string, number> = {};
  for (const r of checkedRows) {
    minutesByDate[r.date] = Math.max(0, r.minutes ?? 0);
  }
  const totalMinutes = Object.values(minutesByDate).reduce((a, b) => a + b, 0);
  let weekMinutes = 0;
  {
    let cursor = today;
    for (let i = 0; i < 7; i++) {
      weekMinutes += minutesByDate[cursor] ?? 0;
      cursor = dayBefore(cursor);
    }
  }

  // Current streak: consecutive checked days ending today (or yesterday if
  // today hasn't been checked yet).
  const holds = (d: string) => checked.has(d) || restDates.has(d);
  let currentStreak = 0;
  let anchor: string | null = null;
  if (holds(today)) anchor = today;
  else if (holds(dayBefore(today))) anchor = dayBefore(today);
  while (anchor !== null && holds(anchor)) {
    if (checked.has(anchor)) currentStreak++;
    anchor = dayBefore(anchor);
  }

  // Longest run of consecutive checked days (rest days bridge a gap without counting).
  let longestStreak = 0;
  if (first) {
    let run = 0;
    const cursor = new Date(`${first}T12:00:00`);
    while (toDateKey(cursor) <= today) {
      const key = toDateKey(cursor);
      if (checked.has(key)) {
        run++;
        if (run > longestStreak) longestStreak = run;
      } else if (!restDates.has(key)) {
        run = 0;
      }
      cursor.setDate(cursor.getDate() + 1);
    }
  }

  // History for the heatmap: checked days plus derived misses between the
  // first ever check-in and yesterday.
  const history: HistoryEntry[] = [];
  if (first) {
    const cursor = new Date(`${first}T12:00:00`);
    while (toDateKey(cursor) < today) {
      const key = toDateKey(cursor);
      if (checked.has(key)) history.push({ date: key, status: "checked" });
      else if (!restDates.has(key)) history.push({ date: key, status: "missed" });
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
    minutesByDate,
    todayMinutes: minutesByDate[today] ?? 0,
    totalMinutes,
    weekMinutes,
  };
}

export function formatMinutes(total: number): string {
  if (total < 60) return `${total}m`;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}
