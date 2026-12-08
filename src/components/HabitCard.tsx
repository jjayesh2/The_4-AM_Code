import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import confetti from "canvas-confetti";

import { AnimatedNumber } from "@/components/AnimatedNumber";
import { CheckInDialog } from "@/components/CheckInDialog";
import { MiniHeatmap } from "@/components/MiniHeatmap";
import { todayKey } from "@/lib/streak";
import { formatMinutes, type HabitDef, type HabitState } from "@/lib/habits";
import type { CheckInOptions } from "@/hooks/use-habits";

export const HERO_CONFETTI = ["#E23636", "#F5C542", "#FFFFFF", "#3B9BF0"];

export function HabitCard({
  habit,
  state,
  loading,
  latestNote,
  onCheckIn,
}: {
  habit: HabitDef;
  state: HabitState;
  loading: boolean;
  latestNote: string;
  onCheckIn: (opts?: CheckInOptions) => void;
}) {
  const [open, setOpen] = useState(false);
  const needsDialog = habit.tracksTime || habit.tracksNote;
  const editable = needsDialog; // time / note can be edited after checking in

  const fire = () =>
    confetti({
      particleCount: 100,
      spread: 85,
      origin: { y: 0.7 },
      colors: HERO_CONFETTI,
    });

  const handleClick = () => {
    if (needsDialog) {
      setOpen(true);
      return;
    }
    if (state.checkedToday) return;
    fire();
    onCheckIn();
  };

  const handleSubmit = (values: { minutes: number; note: string }) => {
    if (!state.checkedToday) fire();
    onCheckIn({ minutes: values.minutes, note: values.note });
    setOpen(false);
  };

  const disabled = state.checkedToday && !editable;

  const buttonLabel = state.checkedToday
    ? editable
      ? habit.tracksTime
        ? `✅ Done · ${formatMinutes(state.todayMinutes)} · Edit`
        : "✅ Done · Edit"
      : "✅ Done Today"
    : habit.tracksTime
      ? "Log Time & Check In"
      : habit.tracksNote
        ? "Write & Check In"
        : "Check In";

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20, rotate: -0.6 }}
        whileInView={{ opacity: 1, y: 0, rotate: 0 }}
        whileHover={{ y: -4 }}
        viewport={{ once: true }}
        transition={{ duration: 0.45 }}
        className="glass flex flex-col gap-4 rounded-2xl p-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-2xl">{habit.icon}</span>
            <span className="font-display text-base font-bold uppercase tracking-[0.18em]">
              {habit.name}
            </span>
          </div>
          <div className="text-right">
            <div className="font-display text-4xl font-bold tracking-tight text-gold">
              {loading ? 0 : <AnimatedNumber value={state.currentStreak} />}
            </div>
            <div className="text-[0.6rem] uppercase tracking-[0.2em] text-muted-foreground">
              day streak
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[0.6rem] uppercase tracking-[0.2em] text-muted-foreground">
          <span>Longest · {state.longestStreak}</span>
          <span>Total · {state.totalCheckIns}</span>
          {habit.tracksTime && (
            <>
              <span>Week · {formatMinutes(state.weekMinutes)}</span>
              <span>All time · {formatMinutes(state.totalMinutes)}</span>
            </>
          )}
        </div>

        {habit.tracksNote && latestNote && (
          <p className="rounded-lg border border-border bg-secondary/40 px-3 py-2 text-xs italic text-muted-foreground">
            “{latestNote}”
          </p>
        )}

        <MiniHeatmap
          history={state.history}
          today={todayKey()}
          minutesByDate={habit.tracksTime ? state.minutesByDate : undefined}
        />

        <motion.button
          whileHover={{ scale: disabled ? 1 : 1.02 }}
          whileTap={{ scale: disabled ? 1 : 0.97 }}
          disabled={disabled}
          onClick={handleClick}
          className={[
            "mt-auto w-full rounded-xl px-4 py-2.5 font-display text-sm font-bold uppercase tracking-[0.14em] transition",
            disabled
              ? "cursor-not-allowed border border-border bg-secondary/50 text-muted-foreground"
              : state.checkedToday
                ? "border border-accent text-accent hover:bg-accent/10"
                : "pulse-glow shine bg-primary text-primary-foreground hover:brightness-110",
          ].join(" ")}
        >
          {buttonLabel}
        </motion.button>
      </motion.div>

      <AnimatePresence>
        {open && (
          <CheckInDialog
            habit={habit}
            initialMinutes={state.todayMinutes}
            initialNote={state.checkedToday ? latestNote : ""}
            isUpdate={state.checkedToday}
            onSubmit={handleSubmit}
            onClose={() => setOpen(false)}
          />
        )}
      </AnimatePresence>
    </>
  );
}
