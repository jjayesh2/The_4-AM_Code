import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Droplets, Dumbbell, Moon, Plus, Utensils, X } from "lucide-react";

import { Panel } from "@/components/dashboard/widgets";
import type { LogPatch } from "@/hooks/use-daily-logs";

type Save = (p: LogPatch, date?: string) => void;
import {
  MEAL_FIELDS, MUSCLE_GROUPS, PROTEIN_TARGET_G, SLEEP_TARGET_HOURS, WATER_TARGET_ML, formatClock, formatHours, formatLogin,
  inWakeWindow, longDate, nowHHMM, sleepHours, slotMinutes, sleepSlots, type DailyLog, type SleepSlot,
} from "@/lib/daily";
import { todayKey } from "@/lib/streak";
import { CHECK_IN_WINDOW_LABEL } from "@/lib/streak";
import { sfx } from "@/lib/sfx";

const field =
  "w-full rounded-xl border border-input bg-white/5 px-3 py-2 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/30";
const btn =
  "rounded-xl border border-border px-3 py-2 text-xs font-semibold uppercase tracking-wider transition hover:border-accent hover:text-accent";
const primaryBtn =
  "rounded-xl bg-primary px-4 py-2 text-xs font-bold uppercase tracking-wider text-primary-foreground transition hover:brightness-110 disabled:opacity-50";

/* ---------------- Water ---------------- */
function WaterPanel({ log, save }: { log: DailyLog; save: Save }) {
  const ml = log.water_ml;
  const p = Math.min(100, Math.round((ml / WATER_TARGET_ML) * 100));
  const [custom, setCustom] = useState("");
  const add = (d: number) => {
    if (d > 0) sfx.water();
    save({ water_ml: Math.max(0, Math.min(20000, ml + d)) });
  };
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
function RestDays({ log, save, restDates }: { log: DailyLog; save: Save; restDates: string[] }) {
  const today = todayKey();
  const [date, setDate] = useState(today);
  const shown = [...restDates].sort().reverse().slice(0, 8);
  return (
    <div className="mt-4 border-t border-white/10 pt-3">
      <div className="flex items-center justify-between gap-3">
        <span className="label-caps">Rest day</span>
        <button
          onClick={() => save({ gym_rest: !log.gym_rest })}
          className={`rounded-full border px-3 py-1.5 text-xs font-semibold uppercase tracking-wider transition ${log.gym_rest ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-accent hover:text-accent"}`}
        >
          {log.gym_rest ? "😴 Today is a rest day ✓" : "Mark today as rest day"}
        </button>
      </div>
      <p className="mt-1.5 text-[0.65rem] leading-relaxed text-muted-foreground">
        A rest day never breaks your Gym streak, and it isn't counted as a workout. Not sure which day yet? Add it whenever you decide.
      </p>
      <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (date) save({ gym_rest: true }, date); }}>
        <input type="date" className={field} value={date} onChange={(e) => setDate(e.target.value)} />
        <button className={btn} type="submit">Add rest day</button>
      </form>
      {shown.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {shown.map((d) => (
            <span key={d} className="flex items-center gap-1 rounded-full bg-white/8 px-2.5 py-1 text-[0.65rem]" title={longDate(d)}>
              😴 {new Date(`${d}T12:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short" })}
              <button aria-label={`Remove rest day ${d}`} onClick={() => save({ gym_rest: false }, d)} className="text-muted-foreground hover:text-destructive">
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function GymPanel({
  log, save, onSessionSaved, gymChecked, restDates,
}: { log: DailyLog; save: Save; onSessionSaved: () => void; gymChecked: boolean; restDates: string[] }) {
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
            sfx.success();
            onSessionSaved();
          }}>
          {gymChecked ? "Update session" : "Save & check in gym"}
        </button>
      </div>
      <RestDays log={log} save={save} restDates={restDates} />
    </Panel>
  );
}

/* ---------------- Diet + protein ---------------- */
const MEAL_KEYS = MEAL_FIELDS.map((m) => m.key);
type Meals = Record<(typeof MEAL_FIELDS)[number]["key"], string>;

function DietPanel({ log, save }: { log: DailyLog; save: Save }) {
  const pick = (d: DailyLog["diet"]) => Object.fromEntries(MEAL_KEYS.map((k) => [k, d[k] ?? ""])) as Meals;
  const [meals, setMeals] = useState(() => pick(log.diet));
  const [synced, setSynced] = useState(false);
  const [custom, setCustom] = useState("");
  const hasSavedMeals = MEAL_KEYS.some((k) => !!log.diet[k]);
  useEffect(() => {
    // Hydrate typed meals once, when saved meals arrive (protein updates never overwrite typing).
    if (!synced && hasSavedMeals) { setMeals(pick(log.diet)); setSynced(true); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasSavedMeals, synced]);

  const protein = log.diet.protein_g ?? 0;
  const p = Math.min(100, Math.round((protein / PROTEIN_TARGET_G) * 100));
  const setProtein = (n: number) => save({ diet: { ...log.diet, protein_g: Math.max(0, Math.min(500, n)) } });
  const addProtein = (d: number) => { if (d > 0) sfx.water(); setProtein(protein + d); };

  return (
    <Panel title="Diet · Protein" right={<Utensils className="h-4 w-4 text-accent" />}>
      <div className="grid gap-2 sm:grid-cols-2">
        {MEAL_FIELDS.map(({ key, label }) => (
          <label key={key} className={`text-[0.62rem] uppercase tracking-wider text-muted-foreground ${key === "dinner" ? "sm:col-span-2" : ""}`}>
            {label}
            <input className={`${field} mt-1 normal-case tracking-normal text-foreground`} maxLength={160}
              placeholder={key === "snacks" ? "Optional" : `What did you have?`}
              value={meals[key]} onChange={(e) => setMeals((m) => ({ ...m, [key]: e.target.value }))} />
          </label>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between gap-3">
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" className="h-4 w-4 accent-[var(--primary)]" checked={!!log.diet.on_track}
            onChange={(e) => save({ diet: { ...log.diet, on_track: e.target.checked } })} />
          Stayed on plan today
        </label>
        <button className={primaryBtn} onClick={() => { sfx.success(); save({ diet: { ...log.diet, ...meals } }); }}>Save meals</button>
      </div>

      <div className="mt-5 border-t border-white/10 pt-4">
        <div className="flex items-end justify-between">
          <p className="font-display text-3xl font-bold">
            {protein}<span className="text-base font-normal text-muted-foreground"> / {PROTEIN_TARGET_G} g protein</span>
          </p>
          <span className="text-sm text-muted-foreground">{p}%</span>
        </div>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/10">
          <motion.div animate={{ width: `${p}%` }} transition={{ duration: 0.5 }} className="h-full rounded-full bg-gradient-to-r from-accent to-primary" />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {[10, 25, 50].map((v) => <button key={v} className={btn} onClick={() => addProtein(v)}>+{v} g</button>)}
          <button className={btn} onClick={() => addProtein(-10)}>−10</button>
        </div>
        <form className="mt-3 flex gap-2" onSubmit={(e) => {
          e.preventDefault();
          const v = Number.parseInt(custom, 10);
          if (Number.isFinite(v) && v > 0) { addProtein(v); setCustom(""); }
        }}>
          <input className={field} inputMode="numeric" placeholder="Custom grams" value={custom} onChange={(e) => setCustom(e.target.value)} />
          <button className={primaryBtn} type="submit">Add</button>
        </form>
      </div>
    </Panel>
  );
}

/* ---------------- Sleep / wake / login ---------------- */
export type WakeResult = "checked" | "already" | "outside" | "error";
const MAX_SLOTS = 6;

function SleepPanel({
  log, save, onWakeSaved,
}: { log: DailyLog; save: Save; onWakeSaved: (hhmm: string) => Promise<WakeResult> }) {
  const saved = sleepSlots(log);
  const savedKey = JSON.stringify(saved);
  const blank: SleepSlot = { start: "", end: "" };
  const [slots, setSlots] = useState<SleepSlot[]>(saved.length ? saved : [blank]); // always show one row to type into
  const [wake, setWake] = useState(log.wake_time ?? "");
  const [note, setNote] = useState<string | null>(null);
  const [slotNote, setSlotNote] = useState<string | null>(null);
  useEffect(() => {
    const fromDb = JSON.parse(savedKey) as SleepSlot[];
    setSlots(fromDb.length ? fromDb : [{ start: "", end: "" }]);
  }, [savedKey]);
  useEffect(() => { setWake(log.wake_time ?? ""); }, [log.wake_time]);

  const complete = slots.filter((x) => x.start && x.end && x.start !== x.end);
  const totalLocal = complete.reduce((n, x) => n + slotMinutes(x), 0) / 60;
  const dirty = JSON.stringify(complete) !== savedKey;
  const setSlot = (i: number, patch: Partial<SleepSlot>) => {
    setSlotNote(null);
    setSlots((cur) => cur.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  };

  const commitWake = async () => {
    if (!wake) return;
    const inside = inWakeWindow(wake);
    save({ wake_time: wake });
    const r = await onWakeSaved(wake);
    setNote(
      r === "checked" ? `Wake-up ${formatClock(wake)} is inside ${CHECK_IN_WINDOW_LABEL} — today's 4 AM check-in was added automatically.`
      : r === "already" ? "Saved. Today's 4 AM check-in was already done."
      : !inside ? `Saved. ${formatClock(wake)} is outside ${CHECK_IN_WINDOW_LABEL}, so no check-in was added.`
      : "Saved, but the check-in could not be added — try again in a moment.",
    );
  };

  return (
    <Panel title="Sleep · Wake · Login" right={<Moon className="h-4 w-4 text-energy" />}>
      <div className="grid grid-cols-3 gap-2 text-center">
        <Stat label="Slept today" value={formatHours(sleepHours(log))} />
        <Stat label="Woke" value={formatClock(log.wake_time)} />
        <Stat label="Logged in" value={formatLogin(log.login_at)} />
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between">
          <span className="label-caps">Sleep slots</span>
          <span className="text-xs text-muted-foreground">
            Total <span className="font-semibold text-foreground">{formatHours(complete.length ? totalLocal : null)}</span> · goal {SLEEP_TARGET_HOURS}h
          </span>
        </div>
        <p className="mt-1 text-[0.65rem] text-muted-foreground">Add every time you slept today — night sleep and naps. For example 1:00 AM → 6:00 AM, then 2:00 PM → 4:00 PM.</p>
        <ul className="mt-3 space-y-3">
          {slots.map((x, i) => {
            const half = (!x.start || !x.end) && (x.start || x.end);
            const same = !!x.start && x.start === x.end;
            return (
              <motion.li key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                <div className="grid grid-cols-[1fr_auto_1fr_auto] items-center gap-2">
                  <input type="time" aria-label={`Sleep ${i + 1} from`} className={`${field} min-w-0`} value={x.start} onChange={(e) => setSlot(i, { start: e.target.value })} />
                  <span className="text-xs text-muted-foreground">to</span>
                  <input type="time" aria-label={`Sleep ${i + 1} to`} className={`${field} min-w-0`} value={x.end} onChange={(e) => setSlot(i, { end: e.target.value })} />
                  <button aria-label={`Remove sleep ${i + 1}`}
                    onClick={() => { setSlotNote(null); setSlots((cur) => (cur.length > 1 ? cur.filter((_, j) => j !== i) : [{ start: "", end: "" }])); }}
                    className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground hover:bg-white/10 hover:text-destructive">
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <p className="mt-1.5 text-right text-[0.65rem] text-muted-foreground">
                  {x.start && x.end && !same ? `${formatHours(slotMinutes(x) / 60)} (to the next day if “to” is earlier)`
                    : half ? "Fill in both times for this slot."
                    : same ? "Start and end can't be the same."
                    : "Slot " + (i + 1)}
                </p>
              </motion.li>
            );
          })}
        </ul>
        <div className="mt-2 flex flex-wrap gap-2">
          <button className={btn} disabled={slots.length >= MAX_SLOTS}
            onClick={() => setSlots((cur) => [...cur, { start: "", end: "" }])}>
            <Plus className="mr-1 inline h-3 w-3" />Add slot
          </button>
          <button className={`${primaryBtn} ml-auto`} disabled={!dirty && !slotNote}
            onClick={() => { save({ sleep_slots: complete }); setSlotNote(complete.length ? `Saved ${complete.length} sleep slot${complete.length > 1 ? "s" : ""} — ${formatHours(totalLocal)} in total.` : "Sleep cleared for today."); sfx.success(); }}>
            Save sleep
          </button>
        </div>
        {slotNote && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-2 text-xs text-muted-foreground">{slotNote}</motion.p>}
      </div>

      <div className="mt-5 border-t border-white/10 pt-4">
        <label className="text-[0.62rem] uppercase tracking-wider text-muted-foreground">
          Wake-up time (for the 4 AM check-in)
          <input type="time" className={`${field} mt-1`} value={wake}
            onChange={(e) => { setWake(e.target.value); setNote(null); }}
            onKeyDown={(e) => { if (e.key === "Enter") void commitWake(); }} />
        </label>
        <div className="mt-3 flex gap-2">
          <button className={`${primaryBtn} flex-1`} disabled={!wake || wake === log.wake_time && !!note} onClick={() => void commitWake()}>
            Save wake-up time
          </button>
          {!log.wake_time && <button className={btn} onClick={() => setWake(nowHHMM())}>Now</button>}
        </div>
        <p className="mt-2 text-[0.65rem] leading-relaxed text-muted-foreground">
          Entering a wake-up time between {CHECK_IN_WINDOW_LABEL} adds today's 4 AM check-in — even if you log it later in the day.
        </p>
        {note && (
          <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-2 rounded-xl bg-white/5 p-3 text-xs">
            {note}
          </motion.p>
        )}
      </div>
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
  log, save, available, gymChecked, onGymSession, onWakeSaved, restDates,
}: {
  log: DailyLog; save: Save; available: boolean; gymChecked: boolean; onGymSession: () => void;
  onWakeSaved: (hhmm: string) => Promise<WakeResult>; restDates: string[];
}) {
  return (
    <section id="log" className="scroll-mt-6">
      <h2 className="mb-4 text-center font-display text-lg font-bold uppercase tracking-[0.3em] text-gold">Today's Log</h2>
      {!available && (
        <p className="glass mb-4 rounded-2xl p-4 text-center text-sm text-muted-foreground">
          Daily logging isn't fully set up yet — run the latest database migrations (<code>daily_logs</code>, <code>0003</code>, <code>0004</code>) once and these panels will start saving.
          Your streaks and check-ins are unaffected.
        </p>
      )}
      <div className="grid gap-5 md:grid-cols-2">
        <WaterPanel log={log} save={save} />
        <GymPanel log={log} save={save} gymChecked={gymChecked} onSessionSaved={onGymSession} restDates={restDates} />
        <DietPanel log={log} save={save} />
        <SleepPanel log={log} save={save} onWakeSaved={onWakeSaved} />
      </div>
    </section>
  );
}
