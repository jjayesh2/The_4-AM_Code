import { useEffect, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { AnimatePresence, motion } from "framer-motion";
import { Bell } from "lucide-react";

import { sfx } from "@/lib/sfx";

// Edit these two lines to change the celebration.
const BIRTHDAY_NAME = "Jayyy";
const BDAY = { month: 6, day: 29 }; // 29 July (month is 0-based)

export const isBirthday = (now = new Date()) => now.getMonth() === BDAY.month && now.getDate() === BDAY.day;

export function daysToBirthday(now = new Date()): number {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let next = new Date(now.getFullYear(), BDAY.month, BDAY.day);
  if (next < today) next = new Date(now.getFullYear() + 1, BDAY.month, BDAY.day);
  return Math.round((next.getTime() - today.getTime()) / 86400000);
}

/** A calendar file with a yearly all-day event and two alerts (day before 9 AM, and 9 AM on the day). */
function downloadReminder() {
  const y = new Date().getFullYear() + (new Date() > new Date(new Date().getFullYear(), BDAY.month, BDAY.day, 23) ? 1 : 0);
  const ds = `${y}${String(BDAY.month + 1).padStart(2, "0")}${String(BDAY.day).padStart(2, "0")}`;
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//4 AM Empire//Birthday//EN",
    "BEGIN:VEVENT", `UID:birthday-${ds}@the-4am-code`, `DTSTAMP:${ds}T000000Z`,
    `DTSTART;VALUE=DATE:${ds}`, "RRULE:FREQ=YEARLY", `SUMMARY:🎂 It's my birthday!`,
    "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Birthday tomorrow!", "TRIGGER:-PT15H", "END:VALARM",
    "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Happy Birthday!", "TRIGGER:PT9H", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  a.download = "birthday-reminder.ics";
  a.click();
  URL.revokeObjectURL(a.href);
}

export function BirthdayChip() {
  const [now] = useState(() => new Date());
  const left = daysToBirthday(now);
  const remind = async () => {
    downloadReminder();
    try {
      if ("Notification" in window && Notification.permission === "default") await Notification.requestPermission();
    } catch { /* ignore */ }
  };
  return (
    <div className="flex items-center gap-2">
      <span className="rounded-full border border-border bg-white/5 px-3 py-1 text-[0.65rem] uppercase tracking-wider text-muted-foreground">
        🎂 {left === 0 ? "Today!" : `${left} day${left === 1 ? "" : "s"} to your birthday`}
      </span>
      <button onClick={remind} title="Download a calendar reminder" aria-label="Add birthday reminder"
        className="grid h-7 w-7 place-items-center rounded-full border border-border text-muted-foreground hover:text-accent">
        <Bell className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

const BALLOONS = ["#FF6B6B", "#FFD166", "#4ECDC4", "#A78BFA", "#F472B6", "#60A5FA", "#FB923C"];

/** Full-screen party shown on 29 July: fireworks, balloons, fanfare. Replayable from the banner. */
export function BirthdayCelebration({ streak, year, total }: { streak: number; year: number; total: number }) {
  const key = `bday-${new Date().getFullYear()}`;
  const [open, setOpen] = useState(false);
  const timer = useRef<number | null>(null);

  const party = () => {
    setOpen(true);
    sfx.fanfare();
    try {
      if ("Notification" in window && Notification.permission === "granted")
        new Notification(`🎂 Happy Birthday, ${BIRTHDAY_NAME}!`, { body: "Today is your day. Go enjoy it." });
    } catch { /* ignore */ }
    const end = Date.now() + 9000;
    timer.current = window.setInterval(() => {
      if (Date.now() > end) return void (timer.current && clearInterval(timer.current));
      confetti({ particleCount: 60, startVelocity: 48, spread: 360, ticks: 90, origin: { x: Math.random(), y: Math.random() * 0.5 }, colors: BALLOONS });
      confetti({ particleCount: 30, angle: 60, spread: 60, origin: { x: 0, y: 0.8 }, colors: BALLOONS });
      confetti({ particleCount: 30, angle: 120, spread: 60, origin: { x: 1, y: 0.8 }, colors: BALLOONS });
    }, 650);
    try { localStorage.setItem(key, "1"); } catch { /* ignore */ }
  };

  useEffect(() => {
    if (!isBirthday()) return;
    let seen = false;
    try { seen = localStorage.getItem(key) === "1"; } catch { /* ignore */ }
    if (!seen) party();
    return () => { if (timer.current) clearInterval(timer.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!isBirthday()) return null;
  return (
    <>
      <motion.button
        initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} onClick={party}
        className="glass rounded-2xl px-5 py-3 text-center font-display text-lg font-bold text-gold"
      >
        🎉 Happy Birthday, {BIRTHDAY_NAME}! Tap to celebrate again 🎂
      </motion.button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_50%_40%,oklch(0.35_0.12_300),oklch(0.12_0.04_280))] p-6"
          >
            {Array.from({ length: 16 }, (_, i) => (
              <motion.span
                key={i} aria-hidden
                initial={{ y: "110vh", x: `${(i * 97) % 100}vw`, rotate: -10 }}
                animate={{ y: "-30vh", rotate: 10 }}
                transition={{ duration: 7 + (i % 5), delay: (i % 8) * 0.5, repeat: Infinity, ease: "linear" }}
                className="absolute text-6xl"
                style={{ filter: `drop-shadow(0 0 12px ${BALLOONS[i % BALLOONS.length]})` }}
              >
                🎈
              </motion.span>
            ))}
            <motion.div
              initial={{ scale: 0.5, opacity: 0, rotate: -6 }} animate={{ scale: 1, opacity: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 160, damping: 12 }}
              className="relative max-w-xl text-center"
            >
              <div className="text-7xl">🎂</div>
              <h2 className="mt-4 font-display text-5xl font-bold text-gold sm:text-6xl">Happy Birthday, {BIRTHDAY_NAME}!</h2>
              <p className="mt-4 text-lg text-foreground/90">
                Another lap around the sun — and you kept showing up at 4 AM.
              </p>
              <div className="mt-6 flex justify-center gap-3 text-sm">
                <span className="tile-cream rounded-xl px-4 py-2"><b className="font-display text-xl">{streak}</b><br />day streak</span>
                <span className="tile-cream rounded-xl px-4 py-2"><b className="font-display text-xl">{total}</b><br />4 AM wins</span>
                <span className="tile-cream rounded-xl px-4 py-2"><b className="font-display text-xl">{year}</b><br />your year</span>
              </div>
              <button onClick={() => setOpen(false)} className="mt-8 rounded-full bg-primary px-8 py-3 font-display text-sm font-bold uppercase tracking-[0.2em] text-primary-foreground">
                Let's go 🚀
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
