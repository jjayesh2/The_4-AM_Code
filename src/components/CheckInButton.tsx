import { motion } from "framer-motion";

import { CHECK_IN_WINDOW_LABEL } from "@/lib/streak";

export function CheckInButton({
  open,
  alreadyCheckedIn,
  saving,
  onCheckIn,
}: {
  open: boolean;
  alreadyCheckedIn: boolean;
  saving: boolean;
  onCheckIn: () => void;
}) {
  const disabled = !open || alreadyCheckedIn || saving;

  const label = alreadyCheckedIn
    ? "✅ Checked In Today"
    : open
      ? "✅ I WOKE UP AT 4 AM"
      : "Check-in Closed";

  return (
    <div className="flex flex-col items-center gap-3">
      <motion.button
        whileHover={{ scale: disabled ? 1 : 1.03 }}
        whileTap={{ scale: disabled ? 1 : 0.97 }}
        disabled={disabled}
        onClick={onCheckIn}
        className={[
          "w-full max-w-md rounded-2xl px-8 py-5 font-display text-base font-bold uppercase tracking-[0.15em] transition sm:text-lg",
          disabled
            ? "cursor-not-allowed border border-border bg-secondary/50 text-muted-foreground"
            : "pulse-glow bg-primary text-primary-foreground hover:brightness-110",
        ].join(" ")}
      >
        {saving ? "Saving…" : label}
      </motion.button>
      <p className="text-xs text-muted-foreground">
        Check-in window: {CHECK_IN_WINDOW_LABEL} your local time.
      </p>
    </div>
  );
}
