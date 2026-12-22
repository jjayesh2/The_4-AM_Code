import type { HabitCategory, HabitState } from "@/lib/habits";
import {
  dietDone, gymLogged, sleepDone, sleepHours, waterDone, weekKeys,
  SLEEP_TARGET_HOURS, WATER_TARGET_ML, type DailyLog,
} from "@/lib/daily";
import { toDateKey, type HistoryEntry } from "@/lib/streak";

export type HabitStates = Record<HabitCategory, HabitState>;

export interface TrackedHabit {
  id: string;
  label: string;
  group: "Discipline" | "Health" | "Mind" | "Devotion";
  done: (date: string) => boolean;
  /** Optional: day is a declared rest day (shown as "R" instead of an empty dot). */
  rest?: (date: string) => boolean;
}

/** Every habit shown in the dashboard, with a per-day "done" test. Old streak data is read as-is. */
export function buildTracked(
  wakeHistory: HistoryEntry[],
  states: HabitStates,
  logs: Record<string, DailyLog>,
): TrackedHabit[] {
  const wake = new Set(wakeHistory.filter((h) => h.status === "checked").map((h) => h.date));
  const fromState = (id: HabitCategory) => {
    const s = new Set(states[id].history.filter((h) => h.status === "checked").map((h) => h.date));
    return (d: string) => s.has(d);
  };
  const gymStreak = fromState("gym");
  return [
    { id: "wake", label: "4 AM wake-up", group: "Discipline", done: (d) => wake.has(d) },
    { id: "water", label: "Water", group: "Health", done: (d) => waterDone(logs[d]) },
    { id: "gym", label: "Gym", group: "Health", done: (d) => gymStreak(d) || gymLogged(logs[d]), rest: (d) => !!logs[d]?.gym_rest },
    { id: "diet", label: "Diet on plan", group: "Health", done: (d) => dietDone(logs[d]) },
    { id: "sleep", label: "Sleep", group: "Health", done: (d) => sleepDone(logs[d]) },
    { id: "development", label: "Java AI Dev", group: "Mind", done: fromState("development") },
    { id: "dsa", label: "DSA", group: "Mind", done: fromState("dsa") },
    { id: "meditation", label: "Meditation", group: "Mind", done: fromState("meditation") },
    { id: "affirmation", label: "Affirmation", group: "Mind", done: fromState("affirmation") },
    { id: "chalisa", label: "Hanuman Chalisa", group: "Devotion", done: (d) => (logs[d]?.chalisa_count ?? 0) > 0 },
  ];
}

/** Habits that count on a given day: a declared rest day removes that habit (e.g. Gym) unless it was done anyway. */
export const applicable = (tracked: TrackedHabit[], date: string) =>
  tracked.filter((t) => !(t.rest?.(date) && !t.done(date)));

export const pct = (n: number, d: number) => (d === 0 ? 0 : Math.round((n / d) * 100));

/** Composite 0-100 "energy" for a day: habits, hydration and (when logged) sleep. */
export function energyFor(date: string, tracked: TrackedHabit[], logs: Record<string, DailyLog>): number {
  const log = logs[date];
  const app = applicable(tracked, date);
  const habits = app.length ? app.filter((t) => t.done(date)).length / app.length : 1;
  const water = Math.min(1, (log?.water_ml ?? 0) / WATER_TARGET_ML);
  const hrs = sleepHours(log);
  if (hrs === null) return Math.round((habits * 0.6 + water * 0.4) * 100);
  const sleep = Math.min(1, hrs / SLEEP_TARGET_HOURS);
  return Math.round((habits * 0.4 + water * 0.25 + sleep * 0.35) * 100);
}

export function lastNDays(today: string, n: number): string[] {
  const d = new Date(`${today}T12:00:00`);
  return Array.from({ length: n }, () => {
    const k = toDateKey(d);
    d.setDate(d.getDate() - 1);
    return k;
  });
}

export const BALANCE_AXES = [
  { key: "discipline", label: "WAKE", ids: ["wake"], color: "#f4c27a" },
  { key: "craft", label: "CRAFT", ids: ["development"], color: "#7fb7ff" },
  { key: "mind", label: "MIND", ids: ["dsa", "meditation", "affirmation"], color: "#b79cff" },
  { key: "body", label: "BODY", ids: ["gym", "sleep"], color: "#ff9d8a" },
  { key: "fuel", label: "FUEL", ids: ["water", "diet"], color: "#7fe0c3" },
] as const;

export function balanceScores(tracked: TrackedHabit[], today: string) {
  const days = lastNDays(today, 7);
  return BALANCE_AXES.map((a) => {
    const hs = tracked.filter((t) => (a.ids as readonly string[]).includes(t.id));
    const done = days.reduce((n, d) => n + hs.filter((h) => h.done(d)).length, 0);
    const possible = days.reduce((n, d) => n + applicable(hs, d).length, 0);
    return { ...a, value: possible ? pct(done, possible) : 100 };
  });
}

export { weekKeys };
