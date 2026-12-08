import { useEffect, useState } from "react";
import { motion } from "framer-motion";

import type { HabitDef } from "@/lib/habits";

const QUICK_MINUTES = [15, 30, 60, 90, 120];

export function CheckInDialog({
  habit,
  initialMinutes,
  initialNote,
  isUpdate,
  onSubmit,
  onClose,
}: {
  habit: HabitDef;
  initialMinutes: number;
  initialNote: string;
  isUpdate: boolean;
  onSubmit: (values: { minutes: number; note: string }) => void;
  onClose: () => void;
}) {
  const [minutes, setMinutes] = useState(initialMinutes > 0 ? String(initialMinutes) : "");
  const [note, setNote] = useState(initialNote);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const parsed = Number.parseInt(minutes, 10);
  const minutesValid = !habit.tracksTime || (Number.isFinite(parsed) && parsed > 0 && parsed <= 1440);
  const noteValid = !habit.tracksNote || note.trim().length > 0;
  const valid = minutesValid && noteValid;

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!valid) return;
    onSubmit({ minutes: habit.tracksTime ? parsed : 0, note: habit.tracksNote ? note.trim() : "" });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 px-4 backdrop-blur-md"
    >
      <motion.form
        role="dialog"
        aria-modal="true"
        aria-label={`${habit.name} check-in`}
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        initial={{ scale: 0.9, y: 20, rotate: -1 }}
        animate={{ scale: 1, y: 0, rotate: 0 }}
        exit={{ scale: 0.95, opacity: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 20 }}
        className="glass w-full max-w-md rounded-2xl p-7"
      >
        <div className="flex items-center gap-3">
          <span className="text-3xl">{habit.icon}</span>
          <h2 className="font-display text-2xl font-bold uppercase tracking-[0.12em] text-gold">
            {isUpdate ? "Update" : "Log"} {habit.name}
          </h2>
        </div>

        {habit.tracksTime && (
          <div className="mt-6">
            <label
              htmlFor="minutes"
              className="mb-2 block text-xs uppercase tracking-widest text-muted-foreground"
            >
              Minutes spent today
            </label>
            <input
              id="minutes"
              type="number"
              inputMode="numeric"
              min={1}
              max={1440}
              autoFocus
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              placeholder="e.g. 90"
              className="w-full rounded-xl border border-input bg-secondary/50 px-4 py-3 text-lg outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/40"
            />
            <div className="mt-3 flex flex-wrap gap-2">
              {QUICK_MINUTES.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMinutes(String(m))}
                  className={[
                    "rounded-full border px-3 py-1 text-xs transition",
                    parsed === m
                      ? "border-accent bg-accent text-accent-foreground"
                      : "border-border text-muted-foreground hover:border-accent hover:text-accent",
                  ].join(" ")}
                >
                  {m < 60 ? `${m}m` : `${m / 60}h${m % 60 ? ` ${m % 60}m` : ""}`}
                </button>
              ))}
            </div>
          </div>
        )}

        {habit.tracksNote && (
          <div className="mt-6">
            <label
              htmlFor="note"
              className="mb-2 block text-xs uppercase tracking-widest text-muted-foreground"
            >
              Today's affirmation
            </label>
            <textarea
              id="note"
              autoFocus
              rows={3}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="I am becoming a Java AI developer, and I show up every day."
              className="w-full resize-none rounded-xl border border-input bg-secondary/50 px-4 py-3 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/40"
            />
            <p className="mt-1 text-right text-[0.65rem] text-muted-foreground">
              {note.length}/500
            </p>
          </div>
        )}

        {!habit.tracksTime && !habit.tracksNote && (
          <p className="mt-6 text-sm text-muted-foreground">
            Confirm you completed {habit.name.toLowerCase()} today.
          </p>
        )}

        <div className="mt-7 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-border py-3 font-display text-sm font-semibold uppercase tracking-widest text-muted-foreground transition hover:border-accent hover:text-accent"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!valid}
            className="shine flex-1 rounded-xl bg-primary py-3 font-display text-sm font-bold uppercase tracking-widest text-primary-foreground transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isUpdate ? "Save" : "Check in"}
          </button>
        </div>
      </motion.form>
    </motion.div>
  );
}
