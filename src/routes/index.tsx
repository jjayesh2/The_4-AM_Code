import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import confetti from "canvas-confetti";
import type { Session } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";
import { AmbientBackground } from "@/components/AmbientBackground";
import { AuthCard } from "@/components/AuthCard";
import { Countdown } from "@/components/Countdown";
import { ContributionGrid } from "@/components/ContributionGrid";
import { CheckInButton } from "@/components/CheckInButton";
import { StreakBrokenModal } from "@/components/StreakBrokenModal";
import { AnimatedNumber } from "@/components/AnimatedNumber";
import { HabitCard } from "@/components/HabitCard";
import { GoalBars, WeekSummary } from "@/components/Progress";
import { useHabits } from "@/hooks/use-habits";
import { HABITS } from "@/lib/habits";
import { MESSAGES } from "@/lib/messages";
import {
  applyCheckIn,
  checkAndUpdateStreak,
  dayOfYear,
  isCheckInWindowOpen,
  statusFor,
  todayKey,
  type HistoryEntry,
  type StreakRow,
} from "@/lib/streak";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "4 AM Empire — Wake Up Early, Track Your Streak" },
      {
        name: "description",
        content:
          "Track your 3–5 AM wake-up streak with a GitHub-style year calendar, live countdown and daily discipline fuel. Synced across every device.",
      },
      { property: "og:title", content: "4 AM Empire — Wake Up Early, Track Your Streak" },
      {
        property: "og:description",
        content:
          "Every sunrise you conquer rewrites your future. Check in between 3 and 5 AM and build an unbreakable streak.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
  ssr: false,
});

const emptyRow = (userId: string): StreakRow => ({
  user_id: userId,
  current_streak: 0,
  longest_streak: 0,
  total_check_ins: 0,
  history: [],
  last_evaluated_date: null,
});

function Home() {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [row, setRow] = useState<StreakRow | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [broken, setBroken] = useState(false);
  const [windowOpen, setWindowOpen] = useState(false);
  const [pulse, setPulse] = useState(0);
  const today = todayKey();
  const streakRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const tick = () => setWindowOpen(isCheckInWindowOpen());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const habits = useHabits(session?.user.id);

  const save = useCallback(async (next: StreakRow) => {
    const { error } = await supabase.from("streak_data").upsert({
      user_id: next.user_id,
      current_streak: next.current_streak,
      longest_streak: next.longest_streak,
      total_check_ins: next.total_check_ins,
      history: next.history as unknown as never,
      last_evaluated_date: next.last_evaluated_date,
    });
    if (error) console.error(error);
  }, []);

  useEffect(() => {
    if (!session) {
      setRow(null);
      return;
    }
    let cancelled = false;
    setLoading(true);

    (async () => {
      const { data, error } = await supabase
        .from("streak_data")
        .select("*")
        .eq("user_id", session.user.id)
        .maybeSingle();
      if (cancelled) return;
      if (error) console.error(error);

      const fetched: StreakRow = data
        ? {
            user_id: data.user_id,
            current_streak: data.current_streak,
            longest_streak: data.longest_streak,
            total_check_ins: data.total_check_ins,
            history: (data.history as unknown as HistoryEntry[]) ?? [],
            last_evaluated_date: data.last_evaluated_date,
          }
        : emptyRow(session.user.id);

      const result = checkAndUpdateStreak(fetched);
      setRow(result.row);
      setBroken(result.broken);
      setLoading(false);
      if (!data || result.changed) await save(result.row);
    })();

    return () => {
      cancelled = true;
    };
  }, [session, save]);

  const handleCheckIn = async () => {
    if (!row || !isCheckInWindowOpen()) return;
    setSaving(true);
    const next = applyCheckIn(row);
    setRow(next);
    setPulse((p) => p + 1);
    confetti({ particleCount: 160, spread: 90, origin: { y: 0.6 }, colors: ["#E23636", "#F5C542", "#FFFFFF", "#3B9BF0"] });
    setTimeout(
      () => confetti({ particleCount: 90, spread: 120, origin: { y: 0.4 }, colors: ["#E23636", "#F5C542"] }),
      250,
    );
    await save(next);
    setSaving(false);
  };

  if (!authReady) {
    return (
      <main className="relative min-h-screen">
        <AmbientBackground />
        <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
          Loading…
        </div>
      </main>
    );
  }

  if (!session) {
    return (
      <main className="relative min-h-screen">
        <AmbientBackground />
        <AuthCard />
      </main>
    );
  }

  const message = MESSAGES[dayOfYear() % MESSAGES.length]!;
  const checkedToday = row ? statusFor(row.history, today) === "checked" : false;

  return (
    <main className="relative min-h-screen">
      <AmbientBackground />

      <AnimatePresence>
        {broken && <StreakBrokenModal onClose={() => setBroken(false)} />}
      </AnimatePresence>

      <div className="mx-auto flex max-w-5xl flex-col gap-14 px-4 py-10 sm:px-6 sm:py-16">
        <header className="flex items-center justify-between">
          <span className="font-display text-base font-bold uppercase tracking-[0.3em] text-gold">
            4 AM Empire
          </span>
          <button
            onClick={() => supabase.auth.signOut()}
            className="rounded-full border border-border px-4 py-1.5 text-xs text-muted-foreground transition hover:border-primary hover:text-primary"
          >
            Sign out
          </button>
        </header>

        {/* Hero */}
        <section className="text-center">
          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="title-pop font-display text-4xl font-bold uppercase leading-tight tracking-wide sm:text-6xl"
          >
            ⚡ Assemble Mode:{" "}
            <span className="text-primary text-glow">Activated.</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="mx-auto mt-4 max-w-xl text-sm text-muted-foreground sm:text-base"
          >
            Every sunrise you conquer rewrites your future.
          </motion.p>

          <motion.div
            key={pulse}
            ref={streakRef}
            initial={pulse ? { scale: 1 } : false}
            animate={pulse ? { scale: [1, 1.14, 1] } : {}}
            transition={{ duration: 0.7 }}
            className="mt-10 inline-flex flex-col items-center"
          >
            <div className="font-display text-6xl font-black tracking-tight text-primary text-glow sm:text-8xl">
              🔥 {loading ? 0 : <AnimatedNumber value={row?.current_streak ?? 0} />} Days
            </div>
            <div className="mt-4 flex gap-6 text-xs uppercase tracking-[0.2em] text-muted-foreground">
              <span>Longest · {row?.longest_streak ?? 0}</span>
              <span>Total · {row?.total_check_ins ?? 0}</span>
            </div>
          </motion.div>
        </section>

        <Countdown />

        {/* Check-in */}
        <section className="flex justify-center">
          <CheckInButton
            open={windowOpen}
            alreadyCheckedIn={checkedToday}
            saving={saving}
            onCheckIn={handleCheckIn}
          />
        </section>

        {/* Daily message */}
        <section className="glass rounded-3xl px-6 py-10 text-center sm:px-12 sm:py-14">
          <p className="mb-4 text-[0.65rem] uppercase tracking-[0.3em] text-accent">
            Today's fuel
          </p>
          <p className="font-display text-2xl font-bold leading-snug sm:text-4xl">{message}</p>
        </section>

        <ContributionGrid history={row?.history ?? []} today={today} />

        {/* Your Streaks — secondary habit trackers */}
        <section>
          <motion.h2
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="mb-6 text-center font-display text-xl font-bold uppercase tracking-[0.3em] text-gold"
          >
            Your Streaks
          </motion.h2>
          <WeekSummary states={habits.states} />
          <GoalBars states={habits.states} />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {HABITS.map((h) => (
              <HabitCard
                key={h.id}
                habit={h}
                state={habits.states[h.id]}
                loading={habits.loading}
                latestNote={habits.latestNote(h.id)}
                onCheckIn={(opts) => habits.checkIn(h.id, opts)}
              />
            ))}
          </div>
        </section>

        <footer className="pb-6 text-center text-xs text-muted-foreground">
          Wake between 3:00 and 5:00 AM. Check in. Repeat.
        </footer>
      </div>
    </main>
  );
}
