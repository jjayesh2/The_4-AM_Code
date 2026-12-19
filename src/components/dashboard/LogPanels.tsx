import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Droplets, Dumbbell, Moon, Utensils } from "lucide-react";

import { Panel } from "@/components/dashboard/widgets";
import type { LogPatch } from "@/hooks/use-daily-logs";
import {
  MUSCLE_GROUPS, SLEEP_TARGET_HOURS, WATER_TARGET_ML, formatClock, formatHours, formatLogin,
  nowHHMM, sleepHours, type DailyLog, type DietLog,
} from "@/lib/daily";

const field =
  "w-full rounded-xl border border-input bg-white/5 px-3 py-2 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/30";
const btn =
  "rounded-xl border border-border px-3 py-2 text-xs font-semibold uppercase tracking-wider transition hover:border-accent hover:text-accent";
const primaryBtn =
  "rounded-xl bg-primary px-4 py-2 text-xs font-bold uppercase tracking-wider text-primary-foreground transition hover:brightness-110 disabled:opacity-50";

/* ---------------- Water ---------------- */
function WaterPanel({ log, save }: { log: DailyLog; save: (p: LogPatch) => void }) {
  const ml = log.water_ml;
  const p = Math.min(100, Math.round((ml / WATER_TARGET_ML) * 100));
  const [custom, setCustom] = useState("");
  const add = (d: number) => save({ water_ml: Math.max(0, Math.min(20000, ml + d)) });
  return (
    <Panel title="Hydration" right={<Droplets className="h-4 w-4 text-energy" />}>
      <div className="flex items-end justify-between">
        <p className="font-display text-4xl font-bold">
          {(ml / 1000).toFixed(2).replace(/\.?0+$/, "")}
          <span className="text-base font-normal text-muted-foreground"> / {WATER_TARGET_ML / 1000} L</span>
        </p>
        <span className="text-sm text-muted-foreground">{p}%</span>
      </div>
      <div className="mt-3 h-3 overflow-hidden rounded-full bg-white/10">
        <motion.div animate={{ width: `${p}%` }} transition={{ duration: 0.5 }}
          className="h-full rounded-full bg-gradient-to-r from-energy to-primary" />
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {[250, 500, 750].map((v) => (
          <button key={v} className={btn} onClick={() => add(v)}>+{v} ml</button>
        ))}
        <button className={btn} onClick={() => add(-250)}>−250</button>
      </div>
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const v = Number.parseInt(custom, 10);
          if (Number.isFinite(v) && v > 0) { add(v); setCustom(""); }
        }}
      >
        <input className={field} inputMode="numeric" placeholder="Custom ml" value={custom} onChange={(e) => setCustom(e.target.value)} />
        <button className={primaryBtn} type="submit">Add</button>
      </form>
    </Panel>
  );
}

/* ---------------- Gym ---------------- */
function GymPanel({
  log, save, onSessionSaved, gymChecked,
}: { log: DailyLog; save: (p: LogPatch) => void; onSessionSaved: () => void; gymChecked: boolean }) {
  const [muscles, setMuscles] = useState<string[]>(log.gym_muscles);
  const [exercises, setExercises] = useState(log.gym_exercises ?? "");
  const [minutes, setMinutes] = useState(log.gym_minutes ? String(log.gym_minutes) : "");
  const [synced, setSynced] = useState(false);
  useEffect(() => {
    // Hydrate once the saved row arrives.
    if (synced) return;
    if (log.gym_muscles.length || log.gym_exercises || log.gym_minutes) {
      setMuscles(log.gym_muscles); setExercises(log.gym_exercises ?? "");
      setMinutes(log.gym_minutes ? String(log.gym_minutes) : ""); setSynced(true);
    }
  }, [log, synced]);
  const toggle = (m: string) => setMuscles((cur) => (cur.includes(m) ? cur.filter((x) => x !== m) : [...cur, m]));
  const mins = Number.parseInt(minutes, 10);
  const valid = muscles.length > 0 || exercises.trim().length > 0;
  return (
    <Panel title="Gym session" right={<Dumbbell className="h-4 w-4 text-accent" />}>
      <div className="flex flex-wrap gap-1.5">
        {MUSCLE_GROUPS.map((m) => (
          <button key={m} type="button" onClick={() => toggle(m)}
            className={`rounded-full border px-3 py-1 text-xs transition ${muscles.includes(m) ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:border-accent hover:text-accent"}`}>
            {m}
          </button>
        ))}
      </div>
      <textarea rows={3} className={`${field} mt-3 resize-none`} maxLength={600}
        placeholder="Exercises — e.g. Bench press 4×8, Incline DB 3×10, Cable fly 3×12"
        value={exercises} onChange={(e) => setExercises(e.target.value)} />
      <div className="mt-3 flex items-center gap-2">
        <input className={`${field} max-w-[8rem]`} inputMode="numeric" placeholder="Minutes" value={minutes}
          onChange={(e) => setMinutes(e.target.value)} />
        <button className={`${primaryBtn} ml-auto`} disabled={!valid}
          onClick={() => {
            save({
              gym_muscles: muscles,
              gym_exercises: exercises.trim() || null,
              gym_minutes: Number.isFinite(mins) && mins > 0 ? Math.min(600, mins) : null,
            });
            onSessionSaved();
          }}>
          {gymChecked ? "Update session" : "Save & check in gym"}
        </button>
      </div>
    </Panel>
  );
}

/* ---------------- Diet ---------------- */
function DietPanel({ log, save }: { log: DailyLog; save: (p: LogPatch) => void }) {
  const [diet, setDiet] = useState<DietLog>(log.diet);
  const [synced, setSynced] = useState(false);
  useEffect(() => {
    if (!synced && Object.keys(log.diet).length) { setDiet(log.diet); setSynced(true); }
  }, [log.diet, synced]);
  const set = (k: keyof DietLog, v: string) => setDiet((d) => ({ ...d, [k]: v }));
  return (
    <Panel title="Diet" right={<Utensils className="h-4 w-4 text-accent" />}>
      <div className="grid gap-2 sm:grid-cols-2">
        {(["breakfast", "lunch", "dinner", "snacks"] as const).map((k) => (
          <input key={k} className={field} maxLength={160} placeholder={k.charAt(0).toUpperCase() + k.slice(1)}
            value={(diet[k] as string | undefined) ?? ""} onChange={(e) => set(k, e.target.value)} />
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between gap-3">
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" className="h-4 w-4 accent-[var(--primary)]" checked={!!diet.on_track}
            onChange={(e) => { const next = { ...diet, on_track: e.target.checked }; setDiet(next); save({ diet: next }); }} />
          Stayed on plan today
        </label>
        <button className={primaryBtn} onClick={() => save({ diet })}>Save meals</button>
      </div>
    </Panel>
  );
}

/* ---------------- Sleep / wake / login ---------------- */
function SleepPanel({ log, save }: { log: DailyLog; save: (p: LogPatch) => void }) {
  const hrs = sleepHours(log);
  const [bed, setBed] = useState(log.sleep_time ?? "");
  const [wake, setWake] = useState(log.wake_time ?? "");
  useEffect(() => { setBed(log.sleep_time ?? ""); }, [log.sleep_time]);
  useEffect(() => { setWake(log.wake_time ?? ""); }, [log.wake_time]);
  return (
    <Panel title="Sleep · Wake · Login" right={<Moon className="h-4 w-4 text-energy" />}>
      <div className="grid grid-cols-3 gap-2 text-center">
        <Stat label="Slept" value={formatClock(log.sleep_time)} />
        <Stat label="Woke" value={formatClock(log.wake_time)} />
        <Stat label="Logged in" value={formatLogin(log.login_at)} />
      </div>
      <p className="mt-3 text-center text-sm text-muted-foreground">
        Sleep: <span className="font-semibold text-foreground">{formatHours(hrs)}</span> (goal {SLEEP_TARGET_HOURS}h)
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <label className="text-[0.62rem] uppercase tracking-wider text-muted-foreground">
          Bedtime last night
          <input type="time" className={`${field} mt-1`} value={bed}
            onChange={(e) => { setBed(e.target.value); if (e.target.value) save({ sleep_time: e.target.value }); }} />
        </label>
        <label className="text-[0.62rem] uppercase tracking-wider text-muted-foreground">
          Wake-up time
          <input type="time" className={`${field} mt-1`} value={wake}
            onChange={(e) => { setWake(e.target.value); if (e.target.value) save({ wake_time: e.target.value }); }} />
        </label>
      </div>
      {!log.wake_time && (
        <button className={`${btn} mt-3 w-full`} onClick={() => save({ wake_time: nowHHMM() })}>Set wake-up to now</button>
      )}
    </Panel>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white/5 px-2 py-2">
      <div className="font-display text-base font-bold">{value}</div>
      <div className="text-[0.55rem] uppercase tracking-wider text-muted-foreground">{label}</div>
    </div>
  );
}

export function LogPanels({
  log, save, available, gymChecked, onGymSession,
}: {
  log: DailyLog; save: (p: LogPatch) => void; available: boolean; gymChecked: boolean; onGymSession: () => void;
}) {
  return (
    <section id="log" className="scroll-mt-6">
      <h2 className="mb-4 text-center font-display text-lg font-bold uppercase tracking-[0.3em] text-gold">Today's Log</h2>
      {!available && (
        <p className="glass mb-4 rounded-2xl p-4 text-center text-sm text-muted-foreground">
          Daily logging isn't set up yet — run the <code>daily_logs</code> migration once and these panels will start saving.
          Your streaks and check-ins are unaffected.
        </p>
      )}
      <div className="grid gap-5 md:grid-cols-2">
        <WaterPanel log={log} save={save} />
        <GymPanel log={log} save={save} gymChecked={gymChecked} onSessionSaved={onGymSession} />
        <DietPanel log={log} save={save} />
        <SleepPanel log={log} save={save} />
      </div>
    </section>
  );
}
