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
import { SideNav } from "@/components/dashboard/SideNav";
import { LogPanels } from "@/components/dashboard/LogPanels";
import {
  AllHabitsCard, EnergyCard, GoalsCard, HabitsLineCard, LifeBalanceCard,
  NumbersCard, VisionCard, WeekTasksCard,
} from "@/components/dashboard/widgets";
import { useHabits } from "@/hooks/use-habits";
import { useDailyLogs } from "@/hooks/use-daily-logs";
import { nowHHMM } from "@/lib/daily";
import { buildTracked } from "@/lib/insights";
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
          "Track your 03:00–05:30 wake-up streak with a GitHub-style year calendar, live countdown and daily discipline fuel. Synced across every device.",
      },
      { property: "og:title", content: "4 AM Empire — Wake Up Early, Track Your Streak" },
      {
        property: "og:description",
        content:
          "Every sunrise you conquer rewrites your future. Check in between 3:00 and 5:30 AM and build an unbreakable streak.",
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
  const daily = useDailyLogs(session?.user.id);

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
    if (!daily.today.wake_time) void daily.save({ wake_time: nowHHMM() });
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
  const year = new Date().getFullYear();
  const wakeHistory = row?.history ?? [];
  const tracked = buildTracked(wakeHistory, habits.states, daily.logs);
  const wakeThisYear = wakeHistory.filter((h) => h.status === "checked" && h.date.startsWith(`${year}`)).length;

  return (
    <main id="top" className="relative min-h-screen">
      <AmbientBackground />
      <SideNav onSignOut={() => supabase.auth.signOut()} />

      <AnimatePresence>
        {broken && <StreakBrokenModal onClose={() => setBroken(false)} />}
      </AnimatePresence>

      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 pb-28 pt-8 sm:px-6 lg:pb-12 lg:pl-24 lg:pr-8">
        <header className="flex items-center justify-between">
          <span className="font-display text-base font-bold uppercase tracking-[0.3em] text-gold">4 AM Empire</span>
          <span className="label-caps">{new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}</span>
        </header>

        {/* Row 1 — vision + year in numbers */}
        <div className="grid gap-5 lg:grid-cols-12">
          <VisionCard affirmation={habits.latestNote("affirmation")} />
          <NumbersCard
            year={year}
            streak={row?.current_streak ?? 0}
            longest={row?.longest_streak ?? 0}
            total={row?.total_check_ins ?? 0}
            states={habits.states}
            logs={daily.logs}
          />
        </div>

        {/* Row 2 — the 4 AM check-in (unchanged behaviour) */}
        <section className="glass rounded-[1.6rem] px-5 py-8 text-center sm:px-10">
          <motion.div
            key={pulse}
            ref={streakRef}
            initial={pulse ? { scale: 1 } : false}
            animate={pulse ? { scale: [1, 1.1, 1] } : {}}
            transition={{ duration: 0.7 }}
            className="inline-flex flex-col items-center"
          >
            <div className="font-display text-5xl font-bold tracking-tight text-gold sm:text-7xl">
              🔥 {loading ? 0 : <AnimatedNumber value={row?.current_streak ?? 0} />} Days
            </div>
            <div className="mt-3 flex gap-6 text-xs uppercase tracking-[0.2em] text-muted-foreground">
              <span>Longest · {row?.longest_streak ?? 0}</span>
              <span>Total · {row?.total_check_ins ?? 0}</span>
            </div>
          </motion.div>
          <div className="mt-8"><Countdown /></div>
          <div className="mt-8 flex justify-center">
            <CheckInButton open={windowOpen} alreadyCheckedIn={checkedToday} saving={saving} onCheckIn={handleCheckIn} />
          </div>
          <p className="mx-auto mt-8 max-w-2xl font-display text-xl italic text-muted-foreground sm:text-2xl">{message}</p>
        </section>

        {/* Row 3 — bento widgets */}
        <div className="grid gap-5 lg:grid-cols-12">
          <WeekTasksCard tracked={tracked} today={today} />
          <HabitsLineCard tracked={tracked} today={today} />
          <LifeBalanceCard tracked={tracked} today={today} />
          <AllHabitsCard tracked={tracked} today={today} />
          <GoalsCard states={habits.states} logs={daily.logs} today={today} wakeTotalThisYear={wakeThisYear} />
          <EnergyCard tracked={tracked} logs={daily.logs} today={today} />
        </div>

        {/* New daily trackers */}
        <LogPanels
          log={daily.today}
          save={daily.save}
          available={daily.available}
          gymChecked={habits.states.gym.checkedToday}
          onGymSession={() => {
            if (!habits.states.gym.checkedToday) {
              confetti({ particleCount: 100, spread: 85, origin: { y: 0.7 }, colors: ["#EEF3E2", "#E8C98B", "#FFFFFF", "#8FB8FF"] });
              void habits.checkIn("gym");
            }
          }}
        />

        <div id="map" className="scroll-mt-6"><ContributionGrid history={row?.history ?? []} today={today} /></div>

        {/* Your Streaks — all habit trackers, data untouched */}
        <section id="streaks" className="scroll-mt-6">
          <h2 className="mb-6 text-center font-display text-xl font-bold uppercase tracking-[0.3em] text-gold">Your Streaks</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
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
          Wake between 3:00 and 5:30 AM. Check in. Repeat.
        </footer>
      </div>
    </main>
  );
}
