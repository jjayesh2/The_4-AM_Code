import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Moon } from "lucide-react";

import { Panel } from "@/components/dashboard/widgets";
import { SLEEP_TARGET_HOURS, formatClock, formatHours, longDate, sleepHours, sleepSlots, slotMinutes, type DailyLog } from "@/lib/daily";
import { sfx } from "@/lib/sfx";
import { toDateKey } from "@/lib/streak";

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];
const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h! * 60 + m!;
};

function tint(h: number | null) {
  if (h === null) return "bg-white/[0.04] text-muted-foreground";
  if (h >= SLEEP_TARGET_HOURS) return "bg-emerald-300/40 text-foreground";
  if (h >= 5) return "bg-amber-300/35 text-foreground";
  return "bg-rose-400/40 text-foreground";
}

/** 24h bar with every sleep drawn in (a slot that passes midnight is drawn in two pieces). */
function Timeline({ log }: { log: DailyLog }) {
  const slots = sleepSlots(log);
  if (!slots.length) return null;
  const spans = slots.flatMap((x) => {
    const a = toMin(x.start), b = toMin(x.end);
    return a < b ? [[a, b]] : [[a, 1440], [0, b]];
  });
  return (
    <div className="mt-5">
      <div className="relative h-4 overflow-hidden rounded-full bg-white/10">
        {spans.map(([st, en], i) => (
          <motion.span
            key={i}
            initial={{ width: 0 }}
            animate={{ width: `${((en! - st!) / 1440) * 100}%` }}
            transition={{ duration: 0.9, delay: 0.15 + i * 0.25, ease: "easeOut" }}
            className="absolute top-0 h-full rounded-full bg-gradient-to-r from-indigo-300 to-sky-200"
            style={{ left: `${(st! / 1440) * 100}%` }}
          />
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[0.55rem] uppercase tracking-wider text-muted-foreground">
        <span>12 AM</span><span>6 AM</span><span>12 PM</span><span>6 PM</span><span>12 AM</span>
      </div>
    </div>
  );
}

function Detail({ date, log }: { date: string; log: DailyLog | undefined }) {
  const hrs = sleepHours(log);
  const slots = sleepSlots(log);
  return (
    <motion.div
      key={date}
      initial={{ opacity: 0, y: 24, rotateX: -18, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ type: "spring", stiffness: 220, damping: 22 }}
      style={{ transformPerspective: 800 }}
      className="rounded-2xl border border-border bg-white/[0.05] p-5"
    >
      <p className="label-caps">{longDate(date)}</p>
      {hrs === null || !log ? (
        <p className="mt-3 text-sm text-muted-foreground">No sleep was logged for this day.</p>
      ) : (
        <>
          <div className="mt-2 flex items-end gap-3">
            <motion.span
              initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 300, damping: 14, delay: 0.1 }}
              className="font-display text-5xl font-bold"
            >
              {formatHours(hrs)}
            </motion.span>
            <span className="pb-2 text-xs text-muted-foreground">
              {hrs >= SLEEP_TARGET_HOURS ? "goal reached ✓" : `goal ${SLEEP_TARGET_HOURS}h`}
              {slots.length > 1 ? ` · ${slots.length} sleeps` : ""}
            </span>
          </div>
          <ul className="mt-4 space-y-2">
            {slots.map((x, i) => (
              <motion.li key={i} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.1 }}
                className="flex items-center justify-between rounded-xl bg-white/5 px-4 py-2.5">
                <span className="font-display text-base font-bold">{formatClock(x.start)} → {formatClock(x.end)}</span>
                <span className="text-xs text-muted-foreground">{formatHours(slotMinutes(x) / 60)}</span>
              </motion.li>
            ))}
          </ul>
          {log.wake_time && (
            <p className="mt-3 text-xs text-muted-foreground">4 AM wake-up logged at {formatClock(log.wake_time)}</p>
          )}
          <Timeline log={log} />
        </>
      )}
    </motion.div>
  );
}

export function SleepHistory({ logs, today }: { logs: Record<string, DailyLog>; today: string }) {
  const [cursor, setCursor] = useState(() => new Date(`${today}T12:00:00`));
  const [dir, setDir] = useState(1);
  const [selected, setSelected] = useState(today);
  const y = cursor.getFullYear(), m = cursor.getMonth();
  const first = new Date(y, m, 1);
  const lead = (first.getDay() + 6) % 7;
  const days = new Date(y, m + 1, 0).getDate();

  const stats = useMemo(() => {
    const hs = Object.values(logs).map((l) => ({ d: l.date, h: sleepHours(l) })).filter((x): x is { d: string; h: number } => x.h !== null);
    const avg = hs.length ? hs.reduce((n, x) => n + x.h, 0) / hs.length : null;
    const best = hs.reduce<{ d: string; h: number } | null>((b, x) => (!b || x.h > b.h ? x : b), null);
    return { nights: hs.length, avg, best };
  }, [logs]);

  const go = (n: number) => {
    sfx.open();
    setDir(n);
    setCursor(new Date(y, m + n, 1, 12));
  };

  return (
    <Panel title="Sleep history" right={<Moon className="h-4 w-4 text-energy" />}>
      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <div className="mb-3 flex items-center justify-between">
            <button aria-label="Previous month" onClick={() => go(-1)} className="grid h-8 w-8 place-items-center rounded-full hover:bg-white/10"><ChevronLeft className="h-4 w-4" /></button>
            <span className="font-display text-lg font-bold">{first.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</span>
            <button aria-label="Next month" onClick={() => go(1)} className="grid h-8 w-8 place-items-center rounded-full hover:bg-white/10"><ChevronRight className="h-4 w-4" /></button>
          </div>
          <div className="mb-1 grid grid-cols-7 gap-1.5 text-center text-[0.55rem] text-muted-foreground">
            {WEEKDAYS.map((w, i) => <span key={i}>{w}</span>)}
          </div>
          <AnimatePresence mode="wait" custom={dir} initial={false}>
            <motion.div
              key={`${y}-${m}`}
              initial={{ opacity: 0, x: dir * 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -30 }}
              transition={{ duration: 0.22 }}
              className="grid grid-cols-7 gap-1.5"
            >
              {Array.from({ length: lead }, (_, i) => <span key={`b${i}`} />)}
              {Array.from({ length: days }, (_, i) => {
                const key = toDateKey(new Date(y, m, i + 1, 12));
                const h = sleepHours(logs[key]);
                const sel = key === selected;
                return (
                  <motion.button
                    key={key}
                    initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.012, type: "spring", stiffness: 350, damping: 20 }}
                    whileHover={{ scale: 1.12 }} whileTap={{ scale: 0.92 }}
                    onClick={() => { setSelected(key); sfx.open(); }}
                    disabled={key > today}
                    aria-label={`${key}${h !== null ? `, ${formatHours(h)} sleep` : ", no sleep logged"}`}
                    className={`aspect-square rounded-lg text-[0.7rem] font-semibold disabled:opacity-30 ${tint(h)} ${sel ? "ring-2 ring-accent" : ""} ${key === today ? "outline outline-1 outline-white/40" : ""}`}
                  >
                    {i + 1}
                  </motion.button>
                );
              })}
            </motion.div>
          </AnimatePresence>
          <div className="mt-3 flex flex-wrap gap-3 text-[0.6rem] text-muted-foreground">
            <span><i className="mr-1 inline-block h-2 w-2 rounded-sm bg-emerald-300/60" />{SLEEP_TARGET_HOURS}h+</span>
            <span><i className="mr-1 inline-block h-2 w-2 rounded-sm bg-amber-300/55" />5–{SLEEP_TARGET_HOURS}h</span>
            <span><i className="mr-1 inline-block h-2 w-2 rounded-sm bg-rose-400/60" />under 5h</span>
            <span><i className="mr-1 inline-block h-2 w-2 rounded-sm bg-white/10" />not logged</span>
          </div>
        </div>

        <div>
          <AnimatePresence mode="wait"><Detail key={selected} date={selected} log={logs[selected]} /></AnimatePresence>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            {[
              ["Nights logged", String(stats.nights)],
              ["Average", formatHours(stats.avg)],
              ["Best night", stats.best ? formatHours(stats.best.h) : "—"],
            ].map(([l, v]) => (
              <div key={l} className="rounded-xl bg-white/5 py-2">
                <div className="font-display text-lg font-bold">{v}</div>
                <div className="text-[0.55rem] uppercase tracking-wider text-muted-foreground">{l}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Panel>
  );
}
