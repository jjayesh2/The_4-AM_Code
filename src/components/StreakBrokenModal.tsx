import { motion } from "framer-motion";

export function StreakBrokenModal({ onClose }: { onClose: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 px-4 backdrop-blur-md"
    >
      <motion.div
        initial={{ scale: 0.92, y: 16 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 220, damping: 20 }}
        className="glass w-full max-w-md rounded-2xl p-10 text-center"
      >
        <div className="text-5xl">💔</div>
        <h2 className="mt-4 font-display text-3xl font-bold uppercase tracking-wide text-primary text-glow">Streak Broken</h2>
        <p className="mt-3 text-sm text-muted-foreground">
          "A hero falls, then rises. Start again."
        </p>
        <button
          onClick={onClose}
          className="mt-8 w-full rounded-xl border border-border bg-secondary/60 py-3 font-display text-sm font-semibold uppercase tracking-widest transition hover:border-primary hover:text-primary"
        >
          Start again
        </button>
      </motion.div>
    </motion.div>
  );
}
