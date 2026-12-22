import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { useReveal } from "@/components/Reveal";

import { AnimatedNumber } from "@/components/AnimatedNumber";
import { formatMinutes } from "@/lib/habits";
import { WATER_TARGET_ML, shiftDate, weeksLeftInYear, type DailyLog } from "@/lib/daily";
import { sfx } from "@/lib/sfx";
import {
  applicable, balanceScores, energyFor, lastNDays, pct, weekKeys,
  type HabitStates, type TrackedHabit,
} from "@/lib/insights";
import { GOALS } from "@/components/Progress";
import { cycleFor } from "@/lib/yearcycle";

const DAY_LETTERS = ["M", "T", "W", "T", "F", "S", "S"];
const DAY_SHORT = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

export function Panel({
  title, children, className = "", right,
}: { title?: string; children: React.ReactNode; className?: string; right?: React.ReactNode }) {
  const { ref, controls } = useReveal();
  return (
    <motion.section
      ref={ref as React.RefObject<HTMLElement>}
      initial={{ opacity: 0, y: 44 }}
      animate={controls}
      whileHover={{ y: -3 }}
      className={`glass rounded-[1.6rem] p-5 transition-shadow duration-300 hover:shadow-[0_22px_60px_oklch(0_0_0/40%)] ${className}`}
    >
      {(title || right) && (
        <div className="mb-3 flex items-center justify-between">
          <h3 className="label-caps">{title}</h3>
          {right}
        </div>
      )}
      {children}
    </motion.section>
  );
}

/* ---------------- Vision ---------------- */
export function VisionCard({ affirmation }: { affirmation: string }) {
  const [hidden, setHidden] = useState(false);
  if (hidden) return null;
  return (
    <Panel className="relative lg:col-span-7">
      <button
        aria-label="Dismiss vision"
        onClick={() => setHidden(true)}
        className="absolute right-5 top-4 text-muted-foreground transition hover:text-foreground"
      >
        ×
      </button>
      <p className="label-caps">Project You · Vision</p>
      <p className="mt-1 font-display text-xs italic text-muted-foreground">You are your greatest project</p>
      <p className="mt-3 font-display text-2xl font-bold leading-snug sm:text-3xl">
        {affirmation ? (
          <>“{affirmation}”</>
        ) : (
          <>Today, I choose to <em>live</em>, not just to achieve.</>
        )}
      </p>
    </Panel>
  );
}

/* ---------------- In numbers ---------------- */
export function NumbersCard({
  year, streak, longest, total, states, logs,
}: {
  year: number; streak: number; longest: number; total: number;
  states: HabitStates; logs: Record<string, DailyLog>;
}) {
  const gymDays = states.gym.totalCheckIns;
  const waterL =
    Object.values(logs).reduce((n, l) => n + (l.date.startsWith(`${year}`) ? l.water_ml : 0), 0) / 1000;
  const tiles = [
    { v: streak, l: "day streak" },
    { v: longest, l: "best streak" },
    { v: total, l: "4 AM wins" },
    { v: formatMinutes(states.development.totalMinutes), l: "Java AI" },
    { v: formatMinutes(states.dsa.totalMinutes), l: "DSA" },
    { v: gymDays, l: "gym days" },
    { v: states.meditation.totalCheckIns, l: "meditations" },
    { v: `${waterL.toFixed(waterL >= 100 ? 0 : 1)}L`, l: "water drunk" },
  ];
  return (
    <Panel title={`${year} in numbers`} className="lg:col-span-5">
      <div className="grid grid-cols-4 gap-2.5">
        {tiles.map((t) => (
          <div key={t.l} className="tile-cream rounded-xl px-2.5 py-2">
            <div className="font-display text-xl font-bold leading-none sm:text-2xl">{typeof t.v === "number" ? <AnimatedNumber value={t.v} /> : t.v}</div>
            <div className="mt-1 truncate text-[0.58rem] uppercase tracking-wider opacity-60">{t.l}</div>
          </div>
        ))}
      </div>
    </Panel>
  );
}

/* ---------------- Check-ins this week (stacked bars, any saved week) ---------------- */
const weekLabel = (a: string, b: string) => {
  const f = (k: string) => new Date(`${k}T12:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short" });
  return `${f(a)} – ${f(b)}`;
};

export function WeekTasksCard({
  tracked, today, earliest,
}: { tracked: TrackedHabit[]; today: string; earliest: string }) {
  const [offset, setOffset] = useState(0);
  const [dir, setDir] = useState(1);
  const days = weekKeys(shiftDate(today, -7 * offset));
  const canBack = days[0]! > weekKeys(earliest)[0]!;
  const elapsed = days.filter((d) => d <= today);
  const app = days.map((d) => applicable(tracked, d)); // a gym rest day drops the Gym slot
  const per = days.map((d, i) => (d > today ? null : app[i]!.filter((t) => t.done(d)).length));
  const done = per.reduce<number>((n, v) => n + (v ?? 0), 0);
  const total = elapsed.reduce((n, d) => n + applicable(tracked, d).length, 0);
  const p = pct(done, total);
  const go = (n: number) => {
    sfx.open();
    setDir(n);
    setOffset((o) => Math.max(0, o - n));
  };
  return (
    <Panel
      title={offset === 0 ? "Check-ins this week" : "Check-ins · past week"}
      className="lg:col-span-3"
      right={
        <span className="flex items-center gap-1">
          <button aria-label="Older week" disabled={!canBack} onClick={() => go(-1)} className="grid h-6 w-6 place-items-center rounded-full hover:bg-white/10 disabled:opacity-30"><ChevronLeft className="h-3.5 w-3.5" /></button>
          <button aria-label="Newer week" disabled={offset === 0} onClick={() => go(1)} className="grid h-6 w-6 place-items-center rounded-full hover:bg-white/10 disabled:opacity-30"><ChevronRight className="h-3.5 w-3.5" /></button>
        </span>
      }
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={offset} initial={{ opacity: 0, x: dir * 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -30 }} transition={{ duration: 0.2 }}>
          <p className="-mt-1 mb-2 text-[0.6rem] uppercase tracking-[0.18em] text-muted-foreground">{weekLabel(days[0]!, days[6]!)}</p>
          <div className="flex items-center justify-between">
            <p className="font-display text-lg">
              <span className="text-2xl font-bold">{done}</span> of {total} done
            </p>
            <Ring value={p} />
          </div>
          <div className="mt-4 grid grid-cols-7 gap-1.5">
            {days.map((d, i) => {
              const n = per[i] ?? null;
              const slots = app[i]!.length;
              const rested = slots < tracked.length;
              return (
                <div key={d} className="flex flex-col items-center gap-1">
                  <span className="text-[0.55rem] text-muted-foreground">{n === null ? "" : `${pct(n, slots)}%`}</span>
                  <div className="flex w-full flex-col-reverse gap-[2px]">
                    {app[i]!.map((_, s) => (
                      <span key={s} className={`h-[5px] rounded-full ${n !== null && s < n ? "bg-primary" : "bg-white/10"}`} />
                    ))}
                  </div>
                  <span className={`text-[0.55rem] tracking-wider ${d === today ? "font-bold text-accent" : "text-muted-foreground"}`}>
                    {DAY_SHORT[i]}
                  </span>
                  <span className="h-2 text-[0.5rem] leading-none" title={rested ? "Gym rest day — gym slot removed" : undefined}>{rested ? "😴" : ""}</span>
                </div>
              );
            })}
          </div>
        </motion.div>
      </AnimatePresence>
      <p className="mt-3 text-[0.58rem] text-muted-foreground">Every week stays saved — use ‹ › to open an older one.</p>
    </Panel>
  );
}

function Ring({ value }: { value: number }) {
  const r = 18, c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 44 44" className="h-11 w-11 -rotate-90">
      <circle cx="22" cy="22" r={r} fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="4" />
      <circle cx="22" cy="22" r={r} fill="none" stroke="var(--primary)" strokeWidth="4" strokeLinecap="round"
        strokeDasharray={`${(value / 100) * c} ${c}`} />
      <text x="22" y="22" transform="rotate(90 22 22)" textAnchor="middle" dominantBaseline="central"
        className="fill-foreground text-[9px] font-semibold">{value}%</text>
    </svg>
  );
}

/* ---------------- Habits this week (smooth lines) ---------------- */
function smooth(pts: [number, number][]): string {
  if (pts.length < 2) return "";
  let d = `M${pts[0]![0]},${pts[0]![1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i]!, p1 = pts[i]!, p2 = pts[i + 1]!, p3 = pts[i + 2] ?? p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p2[0]},${p2[1]}`;
  }
  return d;
}

export function HabitsLineCard({ tracked, today }: { tracked: TrackedHabit[]; today: string }) {
  const days = weekKeys(today);
  const series = [
    { name: "Wake", ids: ["wake"], color: "#f4c27a" },
    { name: "Body", ids: ["water", "gym", "diet", "sleep"], color: "#7fe0c3" },
    { name: "Mind", ids: ["development", "dsa", "meditation", "affirmation"], color: "#8fb8ff" },
  ];
  const W = 240, H = 100, pad = 8;
  const x = (i: number) => pad + (i * (W - pad * 2)) / 6;
  const y = (v: number) => H - pad - v * (H - pad * 2);
  return (
    <Panel title="Habits this week" className="lg:col-span-3">
      <svg viewBox={`0 0 ${W} ${H + 14}`} className="w-full">
        {[0, 0.5, 1].map((g) => (
          <line key={g} x1={pad} x2={W - pad} y1={y(g)} y2={y(g)} stroke="rgba(255,255,255,.1)" strokeDasharray="2 3" />
        ))}
        {series.map((s) => {
          const hs = tracked.filter((t) => s.ids.includes(t.id));
          const pts: [number, number][] = days
            .map((d, i) => [i, d] as const)
            .filter(([, d]) => d <= today)
            .map(([i, d]) => {
              const ap = applicable(hs, d);
              return [x(i), y(ap.length ? ap.filter((h) => h.done(d)).length / ap.length : 1)] as [number, number];
            });
          if (pts.length < 2) return null;
          const line = smooth(pts);
          return (
            <g key={s.name}>
              <path d={`${line} L${pts[pts.length - 1]![0]},${y(0)} L${pts[0]![0]},${y(0)} Z`} fill={s.color} opacity=".09" />
              <path d={line} fill="none" stroke={s.color} strokeWidth="2" strokeLinecap="round" />
              <circle cx={pts[pts.length - 1]![0]} cy={pts[pts.length - 1]![1]} r="3" fill={s.color} />
            </g>
          );
        })}
        {DAY_LETTERS.map((l, i) => (
          <text key={i} x={x(i)} y={H + 10} textAnchor="middle" className="fill-muted-foreground text-[8px]">{l}</text>
        ))}
      </svg>
      <div className="mt-2 flex gap-3 text-[0.6rem] text-muted-foreground">
        {series.map((s) => (
          <span key={s.name} className="flex items-center gap-1">
            <i className="h-1.5 w-3 rounded-full" style={{ background: s.color }} /> {s.name}
          </span>
        ))}
      </div>
    </Panel>
  );
}

/* ---------------- Energy ---------------- */
export function EnergyCard({
  tracked, logs, today,
}: { tracked: TrackedHabit[]; logs: Record<string, DailyLog>; today: string }) {
  const days = weekKeys(today);
  const vals = days.map((d) => (d > today ? null : energyFor(d, tracked, logs)));
  const shown = vals.filter((v): v is number => v !== null);
  const avg = shown.length ? Math.round(shown.reduce((a, b) => a + b, 0) / shown.length) : 0;
  const { yearAvg, best } = useMemo(() => {
    const year = today.slice(0, 4);
    const sums = Array(7).fill(0) as number[], counts = Array(7).fill(0) as number[];
    let total = 0, n = 0;
    const cursor = new Date(`${year}-01-01T12:00:00`);
    while (cursor.toISOString().slice(0, 10) <= today && n < 400) {
      const key = `${cursor.getFullYear()}-${`${cursor.getMonth() + 1}`.padStart(2, "0")}-${`${cursor.getDate()}`.padStart(2, "0")}`;
      if (key > today) break;
      const e = energyFor(key, tracked, logs);
      const wd = (cursor.getDay() + 6) % 7;
      sums[wd]! += e; counts[wd]! += 1; total += e; n++;
      cursor.setDate(cursor.getDate() + 1);
    }
    const avgs = sums.map((s, i) => (counts[i] ? s / counts[i]! : 0));
    return { yearAvg: n ? Math.round(total / n) : 0, best: DAY_SHORT[avgs.indexOf(Math.max(...avgs))] ?? "" };
  }, [tracked, logs, today]);
  return (
    <Panel title="Energy" className="lg:col-span-3">
      <p className="font-display text-3xl font-bold">
        {avg}% <span className="text-xs font-normal text-muted-foreground">this week</span>
      </p>
      <div className="mt-3 flex h-28 items-end gap-2">
        {vals.map((v, i) => (
          <div key={i} className="flex flex-1 flex-col items-center justify-end gap-1">
            <span className="text-[0.55rem] text-muted-foreground">{v ?? ""}</span>
            <motion.div
              initial={{ height: 0 }}
              whileInView={{ height: `${Math.max(v ?? 0, 4)}%` }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, delay: i * 0.05 }}
              className={`w-full rounded-md ${v === null ? "bg-white/5" : "bg-gradient-to-t from-white/50 to-primary"}`}
            />
            <span className="text-[0.55rem] text-muted-foreground">{DAY_LETTERS[i]}</span>
          </div>
        ))}
      </div>
      <p className="mt-2 text-[0.62rem] text-muted-foreground">Year average {yearAvg}% · best day {best.charAt(0) + best.slice(1).toLowerCase()}</p>
    </Panel>
  );
}

/* ---------------- Goals of the year ---------------- */
export function GoalsCard({
  states, logs, today, wakeTotalThisYear,
}: { states: HabitStates; logs: Record<string, DailyLog>; today: string; wakeTotalThisYear: number }) {
  const now = Date.now();
  const timeGoals = GOALS.map((g) => {
    const start = new Date(`${g.start}T00:00:00`).getTime();
    const end = new Date(`${g.end}T23:59:59`).getTime();
    return {
      label: g.label,
      value: Math.min(100, Math.max(0, Math.round(((now - start) / (end - start)) * 100))),
      sub: `${formatMinutes(states[g.id].totalMinutes)} logged`,
    };
  });
  const water7 = lastNDays(today, 7).reduce((n, d) => n + Math.min(1, (logs[d]?.water_ml ?? 0) / WATER_TARGET_ML), 0) / 7;
  const goals = [
    ...timeGoals,
    { label: "4 AM year", value: pct(wakeTotalThisYear, 365), sub: `${wakeTotalThisYear}/365 days` },
    { label: "Hydration", value: Math.round(water7 * 100), sub: "7-day average" },
  ];
  return (
    <Panel title="Goals of the year" className="lg:col-span-3">
      <div className="grid grid-cols-2 gap-x-4 gap-y-4">
        {goals.map((g) => (
          <div key={g.label}>
            <p className="font-display text-sm font-bold leading-tight">{g.label}</p>
            <p className="font-display text-lg">{g.value}%</p>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
              <motion.div initial={{ width: 0 }} whileInView={{ width: `${g.value}%` }} viewport={{ once: true }}
                transition={{ duration: 1 }} className="h-full rounded-full bg-primary" />
            </div>
            <p className="mt-1 text-[0.58rem] text-muted-foreground">{g.sub}</p>
          </div>
        ))}
      </div>
    </Panel>
  );
}

/* ---------------- Life balance (weeks grid + wheel) ---------------- */
export function LifeBalanceCard({ tracked, today }: { tracked: TrackedHabit[]; today: string }) {
  const year = cycleFor().year;
  const left = weeksLeftInYear();
  const elapsed = 52 - Math.min(52, left);
  const scores = balanceScores(tracked, today);
  const C = 100, R = 82, n = scores.length;
  const sector = (i: number, r: number) => {
    const a0 = (i / n) * 2 * Math.PI - Math.PI / 2, a1 = ((i + 1) / n) * 2 * Math.PI - Math.PI / 2;
    const p = (a: number) => [C + r * Math.cos(a), C + r * Math.sin(a)];
    const [x0, y0] = p(a0), [x1, y1] = p(a1);
    return `M${C},${C} L${x0},${y0} A${r},${r} 0 0 1 ${x1},${y1} Z`;
  };
  return (
    <Panel title={`${year} Life Balance`} className="lg:col-span-3 lg:row-span-2">
      <p className="label-caps -mt-2 mb-3 opacity-70">{left} weeks left</p>
      <div className="grid grid-cols-13 gap-[3px]" style={{ gridTemplateColumns: "repeat(13, 1fr)" }}>
        {Array.from({ length: 52 }, (_, i) => (
          <span key={i} className={`aspect-square rounded-[3px] ${i < elapsed ? "bg-white/45" : "bg-white/10"} ${i === elapsed ? "bg-accent" : ""}`} />
        ))}
      </div>
      <p className="mt-2 text-[0.58rem] text-muted-foreground">Each square is one week of {year}.</p>
      <svg viewBox="0 0 200 200" className="mx-auto mt-5 w-full max-w-[17rem]">
        <defs>
          <filter id="soft"><feGaussianBlur stdDeviation="5" /></filter>
        </defs>
        <circle cx={C} cy={C} r={R + 8} fill="none" stroke="rgba(255,255,255,.18)" />
        <g filter="url(#soft)" opacity=".9">
          {scores.map((s, i) => <path key={s.key} d={sector(i, Math.max(14, (s.value / 100) * R))} fill={s.color} />)}
        </g>
        {scores.map((s, i) => <path key={s.key + "o"} d={sector(i, R)} fill="none" stroke="rgba(255,255,255,.12)" />)}
        {scores.map((s, i) => {
          const a = ((i + 0.5) / n) * 2 * Math.PI - Math.PI / 2;
          return (
            <g key={s.key + "t"} className="fill-white">
              <text x={C + 58 * Math.cos(a)} y={C + 58 * Math.sin(a) - 3} textAnchor="middle" className="text-[11px] font-bold">{s.value}%</text>
              <text x={C + 58 * Math.cos(a)} y={C + 58 * Math.sin(a) + 8} textAnchor="middle" className="text-[6px] tracking-widest opacity-70">{s.label}</text>
            </g>
          );
        })}
      </svg>
      <p className="mt-1 text-center text-[0.58rem] text-muted-foreground">Last 7 days · each slice is how much of that area you showed up for.</p>
    </Panel>
  );
}

/* ---------------- All habits ---------------- */
export function AllHabitsCard({ tracked, today }: { tracked: TrackedHabit[]; today: string }) {
  const days = weekKeys(today);
  const groups = ["Discipline", "Health", "Mind", "Devotion"] as const;
  return (
    <Panel title="All habits · this week" className="lg:col-span-3 lg:row-span-2">
      <div className="space-y-5">
        {groups.map((g) => {
          const hs = tracked.filter((t) => t.group === g);
          const done = hs.reduce((n, h) => n + days.filter((d) => d <= today && h.done(d)).length, 0);
          return (
            <div key={g}>
              <div className="mb-1 flex items-baseline justify-between border-b border-white/10 pb-1">
                <h4 className="font-display text-base font-bold">{g}</h4>
                <span className="text-[0.6rem] text-muted-foreground">{done}/{hs.length * 7}</span>
              </div>
              <ul className="space-y-1.5">
                {hs.map((h) => {
                  const n = days.filter((d) => d <= today && h.done(d)).length;
                  return (
                    <li key={h.id} className="flex items-center gap-2 text-sm">
                      <span className="flex-1 truncate">{h.label}</span>
                      <span className="flex gap-[3px]">
                        {days.map((d) => (
                          <i key={d} className={`h-2 w-2 rounded-full ${d > today ? "bg-white/5" : h.done(d) ? "bg-primary" : "bg-white/15"} ${d === today ? "ring-1 ring-accent" : ""}`} />
                        ))}
                      </span>
                      <span className="w-7 text-right text-[0.6rem] text-muted-foreground">{n}/7</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}
