import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { Panel } from "@/components/dashboard/widgets";
import { PROTEIN_TARGET_G, WATER_TARGET_ML, formatHours, proteinG, sleepHours, weekKeys, type DailyLog } from "@/lib/daily";
import { applicable, energyFor, pct, type TrackedHabit } from "@/lib/insights";
import { sfx } from "@/lib/sfx";
import { toDateKey } from "@/lib/streak";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const shift = (key: string, days: number) => {
  const d = new Date(`${key}T12:00:00`);
  d.setDate(d.getDate() + days);
  return toDateKey(d);
};
const short = (key: string) =>
  new Date(`${key}T12:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short" });

/** Browse the check-ins of any past week — every week is already stored, this just lets you open it. */
export function WeekExplorer({
  tracked, logs, today, earliest,
}: { tracked: TrackedHabit[]; logs: Record<string, DailyLog>; today: string; earliest: string }) {
  const [offset, setOffset] = useState(0);
  const [dir, setDir] = useState(1);
  const days = useMemo(() => weekKeys(shift(today, -7 * offset)), [today, offset]);
  const oldest = weekKeys(earliest)[0]!;
  const canBack = days[0]! > oldest;

  const go = (n: number) => {
    sfx.open();
    setDir(n);
    setOffset((o) => Math.max(0, o - n));
  };

  const live = days.filter((d) => d <= today);
  const done = tracked.reduce((n, t) => n + live.filter((d) => t.done(d)).length, 0);
  const total = live.reduce((n, d) => n + applicable(tracked, d).length, 0); // rest-day gym slots don't count
  const perDay = days.map((d) => (d > today ? null : tracked.filter((t) => t.done(d)).length));
  const bestIdx = perDay.reduce<number>((b, v, i) => (v !== null && v > (perDay[b] ?? -1) ? i : b), 0);

  return (
    <Panel title="Week explorer">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button aria-label="Older week" disabled={!canBack} onClick={() => go(-1)}
            className="grid h-9 w-9 place-items-center rounded-full border border-border hover:bg-white/10 disabled:opacity-30">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[11rem] text-center font-display text-lg font-bold">
            {short(days[0]!)} – {short(days[6]!)}
          </span>
          <button aria-label="Newer week" disabled={offset === 0} onClick={() => go(1)}
            className="grid h-9 w-9 place-items-center rounded-full border border-border hover:bg-white/10 disabled:opacity-30">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        {offset > 0 && (
          <button className="rounded-full border border-border px-3 py-1 text-xs uppercase tracking-wider hover:border-accent hover:text-accent"
            onClick={() => { setDir(1); setOffset(0); }}>This week</button>
        )}
        <p className="text-sm text-muted-foreground">
          <span className="font-display text-xl font-bold text-foreground">{done}</span> of {total} done · {pct(done, total)}%
        </p>
      </div>

      <div className="overflow-x-auto">
        <AnimatePresence mode="wait" initial={false}>
          <motion.table
            key={offset}
            initial={{ opacity: 0, x: dir * 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -40 }}
            transition={{ duration: 0.22 }}
            className="w-full min-w-[34rem] text-sm"
          >
            <thead>
              <tr className="text-[0.6rem] uppercase tracking-wider text-muted-foreground">
                <th className="pb-2 text-left font-semibold" />
                {days.map((d, i) => (
                  <th key={d} className={`pb-2 font-semibold ${d === today ? "text-accent" : ""} ${i === bestIdx && perDay[i] ? "text-primary" : ""}`}>
                    {DAYS[i]}<div className="font-normal opacity-70">{d.slice(8)}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tracked.map((t, r) => (
                <tr key={t.id} className="border-t border-white/5">
                  <td className="py-1.5 pr-2 text-left text-xs">{t.label}</td>
                  {days.map((d, c) => (
                    <td key={d} className="py-1.5 text-center">
                      {t.rest?.(d) && !t.done(d) ? (
                        <span title="Rest day" className="text-[0.6rem] font-bold text-accent">R</span>
                      ) : (
                        <motion.i
                          initial={{ scale: 0 }} animate={{ scale: 1 }}
                          transition={{ delay: (r * 7 + c) * 0.01, type: "spring", stiffness: 400, damping: 18 }}
                          className={`inline-block h-3 w-3 rounded-full ${d > today ? "bg-white/5" : t.done(d) ? "bg-primary shadow-[0_0_8px_var(--primary)]" : "bg-white/15"}`}
                        />
                      )}
                    </td>
                  ))}
                </tr>
              ))}
              {[
                ["Water", (d: string) => (logs[d]?.water_ml ? `${(logs[d]!.water_ml / 1000).toFixed(1)}L` : "–"), (d: string) => (logs[d]?.water_ml ?? 0) >= WATER_TARGET_ML],
                ["Protein", (d: string) => (proteinG(logs[d]) ? `${proteinG(logs[d])}g` : "–"), (d: string) => proteinG(logs[d]) >= PROTEIN_TARGET_G],
                ["Sleep", (d: string) => { const h = sleepHours(logs[d]); return h === null ? "–" : formatHours(h); }, () => false],
                ["Energy", (d: string) => `${energyFor(d, tracked, logs)}%`, () => false],
              ].map(([label, f, ok]) => (
                <tr key={label as string} className="border-t border-white/5 text-xs">
                  <td className="py-1.5 pr-2 text-left text-muted-foreground">{label as string}</td>
                  {days.map((d) => (
                    <td key={d} className={`py-1.5 text-center tabular-nums ${d > today ? "opacity-20" : (ok as (d: string) => boolean)(d) ? "text-primary" : ""}`}>
                      {d > today ? "·" : (f as (d: string) => string)(d)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </motion.table>
        </AnimatePresence>
      </div>
    </Panel>
  );
}
