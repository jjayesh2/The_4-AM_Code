import { motion } from "framer-motion";

import { formatMinutes, type HabitCategory, type HabitState } from "@/lib/habits";
import { todayKey, toDateKey } from "@/lib/streak";

type States = Record<HabitCategory, HabitState>;

function daysChecked(state: HabitState, today: string, span: number): number {
  let n = 0;
  const cursor = new Date(`${today}T12:00:00`);
  const set = new Set(state.history.filter((h) => h.status === "checked").map((h) => h.date));
  for (let i = 0; i < span; i++) {
    if (set.has(toDateKey(cursor))) n++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return n;
}

export function WeekSummary({ states }: { states: States }) {
  const today = todayKey();
  const items = [
    { label: "Java AI", value: formatMinutes(states.development.weekMinutes) },
    { label: "DSA", value: formatMinutes(states.dsa.weekMinutes) },
    { label: "Gym", value: `${daysChecked(states.gym, today, 7)}/7` },
    { label: "Meditation", value: `${daysChecked(states.meditation, today, 7)}/7` },
  ];
  return (
    <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
      {items.map((it) => (
        <div key={it.label} className="glass rounded-xl px-4 py-3 text-center">
          <div className="font-display text-2xl font-bold text-gold">{it.value}</div>
          <div className="text-[0.6rem] uppercase tracking-[0.2em] text-muted-foreground">
            This week · {it.label}
          </div>
        </div>
      ))}
    </div>
  );
}

export const GOALS = [
  { label: "DSA — medium level", id: "dsa" as const, start: "2026-12-08", end: "2027-05-31" },
  { label: "Java AI developer", id: "development" as const, start: "2026-12-08", end: "2027-07-31" },
];

export function GoalBars({ states }: { states: States }) {
  const now = Date.now();
  return (
    <div className="mb-6 grid gap-4 sm:grid-cols-2">
      {GOALS.map((g) => {
        const start = new Date(`${g.start}T00:00:00`).getTime();
        const end = new Date(`${g.end}T23:59:59`).getTime();
        const pct = Math.min(100, Math.max(0, Math.round(((now - start) / (end - start)) * 100)));
        const daysLeft = Math.max(0, Math.ceil((end - now) / 86400000));
        return (
          <div key={g.id} className="glass rounded-xl p-4">
            <div className="flex items-baseline justify-between">
              <span className="font-display text-sm font-bold uppercase tracking-[0.15em]">
                {g.label}
              </span>
              <span className="text-xs text-muted-foreground">{daysLeft} days left</span>
            </div>
            <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-secondary">
              <motion.div
                initial={{ width: 0 }}
                whileInView={{ width: `${pct}%` }}
                viewport={{ once: true }}
                transition={{ duration: 1, ease: "easeOut" }}
                className="h-full rounded-full bg-gradient-to-r from-primary to-accent"
              />
            </div>
            <div className="mt-2 flex justify-between text-[0.65rem] uppercase tracking-[0.15em] text-muted-foreground">
              <span>{pct}% of time elapsed</span>
              <span>{formatMinutes(states[g.id].totalMinutes)} logged</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
