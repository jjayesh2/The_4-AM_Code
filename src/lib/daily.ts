import { CHECK_IN_END_MINUTES, CHECK_IN_START_MINUTES, toDateKey } from "@/lib/streak";
import { cycleFor } from "@/lib/yearcycle";

export const WATER_TARGET_ML = 3000;
export const SLEEP_TARGET_HOURS = 7;
export const PROTEIN_TARGET_G = 90; // change to your own daily goal

export const MUSCLE_GROUPS = [
  "Chest", "Back", "Shoulders", "Biceps", "Triceps", "Legs", "Glutes", "Core", "Cardio", "Full body",
] as const;

/** Meals in the order they are eaten. "snacks" (evening snacks) keeps its old key so saved data still shows. */
export const MEAL_FIELDS = [
  { key: "breakfast", label: "Breakfast" },
  { key: "morning", label: "Morning food" },
  { key: "lunch", label: "Lunch" },
  { key: "snacks", label: "Evening snacks (if any)" },
  { key: "dinner", label: "Dinner" },
] as const;

export interface SleepSlot {
  start: string; // "HH:MM"
  end: string; // "HH:MM" (may be earlier than start = past midnight)
}

export interface DietLog {
  breakfast?: string;
  morning?: string;
  lunch?: string;
  dinner?: string;
  snacks?: string;
  on_track?: boolean;
  protein_g?: number;
}

export interface DailyLog {
  date: string;
  water_ml: number;
  gym_muscles: string[];
  gym_exercises: string | null;
  gym_minutes: number | null;
  diet: DietLog;
  sleep_slots: SleepSlot[]; // every sleep of the day (night + naps)
  gym_rest: boolean; // declared rest day — keeps the Gym streak alive
  sleep_time: string | null; // "HH:MM" bedtime (older single-sleep entries)
  wake_time: string | null; // "HH:MM"
  login_at: string | null; // ISO timestamp, first open of the day
  chalisa_count: number; // Hanuman Chalisa readings that day
}

export const emptyLog = (date: string): DailyLog => ({
  date,
  water_ml: 0,
  gym_muscles: [],
  gym_exercises: null,
  gym_minutes: null,
  diet: {},
  sleep_slots: [],
  gym_rest: false,
  sleep_time: null,
  wake_time: null,
  login_at: null,
  chalisa_count: 0,
});

export function nowHHMM(d = new Date()): string {
  return `${`${d.getHours()}`.padStart(2, "0")}:${`${d.getMinutes()}`.padStart(2, "0")}`;
}

export function formatClock(hhmm: string | null | undefined): string {
  if (!hhmm) return "--:--";
  const [h, m] = hhmm.split(":").map(Number);
  const ap = h! >= 12 ? "PM" : "AM";
  return `${((h! + 11) % 12) + 1}:${`${m}`.padStart(2, "0")} ${ap}`;
}

export function formatLogin(iso: string | null): string {
  if (!iso) return "--:--";
  const d = new Date(iso);
  return formatClock(nowHHMM(d));
}

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h! * 60 + m!;
};

/** Minutes in one slot; an end earlier than the start means it runs past midnight. */
export function slotMinutes(s: SleepSlot): number {
  let m = toMin(s.end) - toMin(s.start);
  if (m <= 0) m += 24 * 60;
  return m;
}

/** All sleeps of a day. Older entries (one bedtime + wake time) show up as a single slot. */
export function sleepSlots(log: DailyLog | undefined): SleepSlot[] {
  if (log?.sleep_slots?.length) return log.sleep_slots;
  if (log?.sleep_time && log.wake_time) return [{ start: log.sleep_time, end: log.wake_time }];
  return [];
}

/** Total hours slept across all slots. null when nothing is logged. */
export function sleepHours(log: DailyLog | undefined): number | null {
  const slots = sleepSlots(log);
  if (!slots.length) return null;
  return slots.reduce((n, s) => n + slotMinutes(s), 0) / 60;
}

export function shiftDate(key: string, days: number): string {
  const d = new Date(`${key}T12:00:00`);
  d.setDate(d.getDate() + days);
  return toDateKey(d);
}

export function formatHours(h: number | null): string {
  if (h === null) return "—";
  const hh = Math.floor(h);
  const mm = Math.round((h - hh) * 60);
  return mm === 0 ? `${hh}h` : `${hh}h ${mm}m`;
}

export const waterDone = (l?: DailyLog) => (l?.water_ml ?? 0) >= WATER_TARGET_ML;
export const dietDone = (l?: DailyLog) => l?.diet?.on_track === true;
export const sleepDone = (l?: DailyLog) => (sleepHours(l) ?? 0) >= SLEEP_TARGET_HOURS;
export const gymLogged = (l?: DailyLog) => (l?.gym_muscles?.length ?? 0) > 0 || !!l?.gym_exercises;

/** Monday-first list of the 7 date keys of the current week. */
export function weekKeys(today: string): string[] {
  const d = new Date(`${today}T12:00:00`);
  const offset = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - offset);
  return Array.from({ length: 7 }, () => {
    const k = toDateKey(d);
    d.setDate(d.getDate() + 1);
    return k;
  });
}

export function weeksLeftInYear(now = new Date()): number {
  return Math.max(0, Math.ceil((cycleFor(now).end.getTime() - now.getTime()) / (7 * 86400000)));
}

/** True when an "HH:MM" wake-up time lies inside the 03:00 – 05:30 check-in window. */
export function inWakeWindow(hhmm: string): boolean {
  const [h, m] = hhmm.split(":").map(Number);
  const mins = h! * 60 + m!;
  return mins >= CHECK_IN_START_MINUTES && mins < CHECK_IN_END_MINUTES;
}

export const proteinG = (l?: DailyLog) => l?.diet?.protein_g ?? 0;

export function longDate(key: string): string {
  return new Date(`${key}T12:00:00`).toLocaleDateString(undefined, {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });
}
