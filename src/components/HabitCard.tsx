import { motion } from "framer-motion";
import confetti from "canvas-confetti";

import { AnimatedNumber } from "@/components/AnimatedNumber";
import { MiniHeatmap } from "@/components/MiniHeatmap";
import { todayKey } from "@/lib/streak";
import type { HabitState } from "@/lib/habits";

export function HabitCard({
  icon,
  name,
  state,
  loading,
  onCheckIn,
}: {
  icon: string;
  name: string;
  state: HabitState;
  loading: boolean;
  onCheckIn: () => void;
}) {
  const handleClick = () => {
    if (state.checkedToday) return;
    confetti({
      particleCount: 90,
      spread: 80,
      origin: { y: 0.7 },
      colors: ["#22C55E", "#4ADE80", "#FFFFFF"],
    });
    onCheckIn();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5 }}
      className="glass flex flex-col gap-4 rounded-3xl p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-2xl">{icon}</span>
          <span className="font-display text-sm font-bold uppercase tracking-[0.2em]">
            {name}
          </span>
        </div>
        <div className="text-right">
          <div className="font-display text-3xl font-black tracking-tight text-primary text-glow">
            {loading ? 0 : <AnimatedNumber value={state.currentStreak} />}
          </div>
          <div className="text-[0.6rem] uppercase tracking-[0.2em] text-muted-foreground">
            day streak
          </div>
        </div>
      </div>

      <div className="flex gap-4 text-[0.6rem] uppercase tracking-[0.2em] text-muted-foreground">
        <span>Longest · {state.longestStreak}</span>
        <span>Total · {state.totalCheckIns}</span>
      </div>

      <MiniHeatmap history={state.history} today={todayKey()} />

      <motion.button
        whileHover={{ scale: state.checkedToday ? 1 : 1.02 }}
        whileTap={{ scale: state.checkedToday ? 1 : 0.97 }}
        disabled={state.checkedToday}
        onClick={handleClick}
        className={[
          "mt-auto w-full rounded-xl px-4 py-2.5 font-display text-xs font-bold uppercase tracking-[0.15em] transition",
          state.checkedToday
            ? "cursor-not-allowed border border-border bg-secondary/50 text-muted-foreground"
            : "pulse-glow bg-primary text-primary-foreground hover:brightness-110",
        ].join(" ")}
      >
        {state.checkedToday ? "✅ Done Today" : "Check In"}
      </motion.button>
    </motion.div>
  );
}
