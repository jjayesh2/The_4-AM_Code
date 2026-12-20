import { CHECK_IN_END_MINUTES, CHECK_IN_START_MINUTES, toDateKey } from "@/lib/streak";
import { cycleFor } from "@/lib/yearcycle";

export const WATER_TARGET_ML = 3000;
export const SLEEP_TARGET_HOURS = 7;
export const PROTEIN_TARGET_G = 90; // change to your own daily goal

export const MUSCLE_GROUPS = [
  "Chest", "Back", "Shoulders", "Biceps", "Triceps", "Legs", "Glutes", "Core", "Cardio", "Full body",
] as const;

export interface DietLog {
  breakfast?: string;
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
  sleep_time: string | null; // "HH:MM" bedtime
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

/** Hours slept, bedtime -> wake (wraps past midnight). null when either is missing. */
export function sleepHours(log: DailyLog | undefined): number | null {
  if (!log?.sleep_time || !log.wake_time) return null;
  const [sh, sm] = log.sleep_time.split(":").map(Number);
  const [wh, wm] = log.wake_time.split(":").map(Number);
  let mins = wh! * 60 + wm! - (sh! * 60 + sm!);
  if (mins <= 0) mins += 24 * 60;
  return mins / 60;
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
