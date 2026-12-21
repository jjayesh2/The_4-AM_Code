import { useMemo, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import { Minus, Plus } from "lucide-react";

import { AnimatedNumber } from "@/components/AnimatedNumber";
import { Reveal } from "@/components/Reveal";
import type { LogPatch } from "@/hooks/use-daily-logs";
import { CHAUPAI, CLOSING_DOHA, OPENING_DOHA, chalisaStats, devNumber } from "@/lib/chalisa";
import { toDateKey } from "@/lib/streak";
import type { DailyLog } from "@/lib/daily";
import { sfx } from "@/lib/sfx";

const dev = "font-[family-name:var(--font-deva)]";

function Stat({ label, value, big }: { label: string; value: number; big?: boolean }) {
  return (
    <div className="rounded-2xl border border-white/15 bg-black/20 px-4 py-3 text-center backdrop-blur">
      <div className={`font-display font-bold text-primary ${big ? "text-5xl" : "text-3xl"}`}>
        <AnimatedNumber value={value} />
      </div>
      <div className="mt-1 text-[0.6rem] uppercase tracking-[0.2em] text-muted-foreground">{label}</div>
    </div>
  );
}

export function ChalisaView({
  logs, today, save, available,
}: { logs: Record<string, DailyLog>; today: string; save: (p: LogPatch) => void; available: boolean }) {
  const stats = useMemo(() => chalisaStats(logs, today), [logs, today]);
  const [imgOk, setImgOk] = useState(true);
  const [size, setSize] = useState(1.35);
  const [bursts, setBursts] = useState<number[]>([]);
  const reader = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: reader, offset: ["start 80%", "end 40%"] });
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 24 });

  const last14 = useMemo(() => {
    const out: { key: string; n: number }[] = [];
    const d = new Date(`${today}T12:00:00`);
    for (let i = 13; i >= 0; i--) {
      const x = new Date(d);
      x.setDate(d.getDate() - i);
      const key = toDateKey(x);
      out.push({ key, n: logs[key]?.chalisa_count ?? 0 });
    }
    return out;
  }, [logs, today]);

  const setCount = (n: number) => save({ chalisa_count: Math.max(0, Math.min(200, n)) });

  const readIt = () => {
    sfx.conch();
    setCount(stats.today + 1);
    setBursts((b) => [...b, Date.now()]);
    const colors = ["#FF9933", "#FFD166", "#FFFFFF", "#E85D04"];
    confetti({ particleCount: 120, spread: 100, startVelocity: 38, origin: { y: 0.55 }, colors, shapes: ["circle"] });
    setTimeout(() => confetti({ particleCount: 70, angle: 60, spread: 70, origin: { x: 0, y: 0.7 }, colors }), 200);
    setTimeout(() => confetti({ particleCount: 70, angle: 120, spread: 70, origin: { x: 1, y: 0.7 }, colors }), 200);
  };

  return (
    <div className="flex flex-col gap-6">
      {!available && (
        <p className="glass rounded-2xl p-4 text-center text-sm text-muted-foreground">
          Read counts can't be saved yet — run the latest database migration (<code>0003_add_chalisa_count</code>) once.
        </p>
      )}

      {/* ---------- Hero ---------- */}
      <Reveal className="glass relative overflow-hidden rounded-[2rem] px-5 py-10 text-center sm:px-10">
        <div className="relative mx-auto h-48 w-48 sm:h-60 sm:w-60">
          <div className="absolute inset-[-28%] rays rounded-full opacity-70" aria-hidden />
          <motion.div
            animate={{ scale: [1, 1.04, 1] }} transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
            className="absolute inset-0 overflow-hidden rounded-full border-4 border-primary/70 bg-gradient-to-b from-amber-200/30 to-orange-700/40 shadow-[0_0_60px_oklch(0.8_0.16_65/55%)]"
          >
            {imgOk ? (
              <img src="/hanuman.jpg" alt="Shri Hanuman" className="h-full w-full object-cover object-top" onError={() => setImgOk(false)} />
            ) : (
              <div className={`grid h-full w-full place-items-center text-8xl text-primary ${dev}`}>ॐ</div>
            )}
          </motion.div>
        </div>
        <h2 className={`mt-8 text-4xl font-bold text-primary sm:text-5xl ${dev}`}>॥ श्री हनुमान चालीसा ॥</h2>
        <p className={`mt-1 text-lg text-muted-foreground ${dev}`}>जय श्री राम 🚩 जय हनुमान</p>

        <div className="mx-auto mt-8 grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-5">
          <div className="col-span-2 sm:col-span-1"><Stat big label="Times read" value={stats.total} /></div>
          <Stat label="Day streak" value={stats.streak} />
          <Stat label="Best streak" value={stats.best} />
          <Stat label="Today" value={stats.today} />
          <Stat label="This week" value={stats.week} />
        </div>

        <div className="relative mt-8 flex flex-col items-center gap-3">
          <motion.button
            whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.94 }} onClick={readIt}
            className="rounded-full bg-gradient-to-r from-amber-300 to-orange-500 px-10 py-4 font-display text-lg font-bold uppercase tracking-[0.15em] text-[oklch(0.25_0.06_40)] shadow-[0_0_40px_oklch(0.8_0.16_65/50%)]"
          >
            🙏 I read it today
          </motion.button>
          <button
            disabled={stats.today === 0} onClick={() => setCount(stats.today - 1)}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground disabled:opacity-30"
          >
            <Minus className="h-3 w-3" /> undo one reading
          </button>
          <AnimatePresence>
            {bursts.slice(-3).map((id) => (
              <motion.span
                key={id} initial={{ opacity: 1, y: 0, scale: 0.8 }} animate={{ opacity: 0, y: -90, scale: 1.4 }}
                exit={{ opacity: 0 }} transition={{ duration: 1.4 }}
                onAnimationComplete={() => setBursts((b) => b.filter((x) => x !== id))}
                className="pointer-events-none absolute -top-2 font-display text-3xl font-bold text-primary"
              >
                +1 🪔
              </motion.span>
            ))}
          </AnimatePresence>
        </div>

        <div className="mx-auto mt-8 flex max-w-xl items-end justify-center gap-1.5">
          {last14.map((d, i) => (
            <div key={d.key} className="flex flex-1 flex-col items-center gap-1" title={`${d.key}: ${d.n}`}>
              <motion.span
                initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: i * 0.03, type: "spring", stiffness: 350, damping: 16 }}
                className={`text-lg leading-none ${d.n ? "drop-shadow-[0_0_8px_orange]" : "opacity-20 grayscale"}`}
              >
                🪔
              </motion.span>
              <span className="text-[0.55rem] text-muted-foreground">{d.n || ""}</span>
            </div>
          ))}
        </div>
        <p className="mt-1 text-[0.6rem] uppercase tracking-[0.2em] text-muted-foreground">last 14 days</p>
      </Reveal>

      {/* ---------- Reader ---------- */}
      <section ref={reader} className="glass relative rounded-[2rem] px-4 py-8 sm:px-10">
        <div className="sticky top-3 z-10 mb-6 flex items-center gap-3 rounded-full border border-white/15 bg-black/30 px-4 py-2 backdrop-blur">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
            <motion.div style={{ scaleX: progress }} className="h-full origin-left rounded-full bg-gradient-to-r from-amber-300 to-orange-500" />
          </div>
          <button aria-label="Smaller text" onClick={() => setSize((s) => Math.max(0.95, s - 0.12))} className="grid h-7 w-7 place-items-center rounded-full border border-white/20"><Minus className="h-3 w-3" /></button>
          <span className={`text-sm ${dev}`}>अ</span>
          <button aria-label="Larger text" onClick={() => setSize((s) => Math.min(2.2, s + 0.12))} className="grid h-7 w-7 place-items-center rounded-full border border-white/20"><Plus className="h-3 w-3" /></button>
        </div>

        <div className={`mx-auto max-w-2xl text-center ${dev}`} style={{ fontSize: `${size}rem`, lineHeight: 1.9 }}>
          <p className="mb-2 text-sm tracking-[0.3em] text-primary">॥ दोहा ॥</p>
          {OPENING_DOHA.map((v, i) => (
            <Verse key={i} text={v} />
          ))}
          <p className="mb-2 mt-10 text-sm tracking-[0.3em] text-primary">॥ चौपाई ॥</p>
          {CHAUPAI.map((v, i) => (
            <Verse key={i} text={v} num={i + 1} />
          ))}
          <p className="mb-2 mt-10 text-sm tracking-[0.3em] text-primary">॥ दोहा ॥</p>
          <Verse text={CLOSING_DOHA} />
          <p className="mt-10 text-primary">॥ जय श्री राम ॥</p>
        </div>

        <div className="mt-10 flex justify-center">
          <motion.button whileTap={{ scale: 0.94 }} onClick={readIt}
            className="rounded-full border border-primary/60 px-6 py-3 font-display text-sm font-bold uppercase tracking-[0.15em] text-primary hover:bg-primary/10">
            🙏 Finished — count this reading
          </motion.button>
        </div>
      </section>
    </div>
  );
}

function Verse({ text, num }: { text: string; num?: number }) {
  const [a, b] = text.split("\n");
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false, margin: "-40px" }}
      transition={{ duration: 0.5 }}
      className="group my-5 rounded-2xl px-3 py-2 transition-colors hover:bg-white/[0.05]"
    >
      <p>{a}</p>
      <p>
        {b}
        {num !== undefined && <span className="ml-2 text-primary">॥{devNumber(num)}॥</span>}
      </p>
    </motion.div>
  );
}
