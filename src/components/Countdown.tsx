import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import confetti from "canvas-confetti";

import { sfx } from "@/lib/sfx";
import { cycleFor } from "@/lib/yearcycle";

function diff() {
  const ms = Math.max(0, cycleFor().end.getTime() - Date.now());
  return {
    days: Math.floor(ms / 86400000),
    hours: Math.floor((ms / 3600000) % 24),
    minutes: Math.floor((ms / 60000) % 60),
    seconds: Math.floor((ms / 1000) % 60),
  };
}

function Unit({ value, label }: { value: number; label: string }) {
  const text = label === "Days" ? `${value}` : `${value}`.padStart(2, "0");
  return (
    <div className="flex flex-col items-center">
      <div className="glass relative flex h-16 min-w-[4.25rem] items-center justify-center overflow-hidden rounded-2xl px-3 sm:h-20 sm:min-w-[5.5rem]">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={text}
            initial={{ y: "-70%", opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "70%", opacity: 0 }}
            transition={{ duration: 0.28, ease: "easeOut" }}
            className="font-display text-2xl font-bold tabular-nums text-foreground sm:text-4xl"
          >
            {text}
          </motion.span>
        </AnimatePresence>
      </div>
      <span className="mt-2 text-[0.65rem] uppercase tracking-[0.2em] text-muted-foreground sm:text-xs">
        {label}
      </span>
    </div>
  );
}

export function Countdown() {
  const [time, setTime] = useState(() => diff());
  const [cycle, setCycle] = useState(() => cycleFor());

  useEffect(() => {
    const id = setInterval(() => {
      setTime(diff());
      setCycle(cycleFor()); // rolls to the next year's timer automatically
    }, 1000);
    return () => clearInterval(id);
  }, []);

  // First open of a new yearly timer: small celebration, once.
  useEffect(() => {
    const k = `cycle-${cycle.year}`;
    try {
      if (localStorage.getItem("last-cycle") === null) return void localStorage.setItem("last-cycle", String(cycle.year));
      if (localStorage.getItem("last-cycle") !== String(cycle.year)) {
        localStorage.setItem("last-cycle", String(cycle.year));
        sfx.fanfare();
        confetti({ particleCount: 220, spread: 120, origin: { y: 0.4 } });
        void k;
      }
    } catch { /* ignore */ }
  }, [cycle.year]);

  return (
    <section className="flex flex-col items-center">
      <h2 className="mb-4 text-center text-sm uppercase tracking-[0.3em] text-muted-foreground">
        Time Left Until {cycle.label}
      </h2>
      <div className="flex items-start gap-2 sm:gap-4">
        <Unit value={time.days} label="Days" />
        <span className="pt-4 font-display text-2xl text-primary sm:pt-5 sm:text-3xl">:</span>
        <Unit value={time.hours} label="Hours" />
        <span className="pt-4 font-display text-2xl text-primary sm:pt-5 sm:text-3xl">:</span>
        <Unit value={time.minutes} label="Minutes" />
        <span className="pt-4 font-display text-2xl text-primary sm:pt-5 sm:text-3xl">:</span>
        <Unit value={time.seconds} label="Seconds" />
      </div>
      <div className="mt-5 w-full max-w-md">
        <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
          <motion.div
            animate={{ width: `${Math.round((cycle.day / cycle.total) * 100)}%` }}
            transition={{ duration: 1 }}
            className="h-full rounded-full bg-gradient-to-r from-primary to-accent"
          />
        </div>
        <p className="mt-1 text-center text-[0.6rem] uppercase tracking-[0.2em] text-muted-foreground">
          {cycle.year} · day {cycle.day} of {cycle.total}
        </p>
      </div>
    </section>
  );
}
