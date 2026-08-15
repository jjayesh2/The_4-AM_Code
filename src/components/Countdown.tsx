import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

const TARGET = new Date("2026-12-31T00:00:00").getTime();

function diff() {
  const ms = Math.max(0, TARGET - Date.now());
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

  useEffect(() => {
    const id = setInterval(() => setTime(diff()), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <section className="flex flex-col items-center">
      <h2 className="mb-4 text-center text-sm uppercase tracking-[0.3em] text-muted-foreground">
        Time Left Until 31 December 2026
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
    </section>
  );
}
