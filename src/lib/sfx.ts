// Tiny synthesised sound effects (Web Audio) — no audio files, nothing to download or license.
type Opts = { type?: OscillatorType; gain?: number; slideTo?: number; attack?: number };

let ctx: AudioContext | null = null;
const subs = new Set<() => void>();
let muted = false;
try {
  muted = localStorage.getItem("sfx-muted") === "1";
} catch {
  /* storage unavailable */
}

export const isMuted = () => muted;
export const subscribeMuted = (fn: () => void) => {
  subs.add(fn);
  return () => void subs.delete(fn);
};
export function setMuted(v: boolean) {
  muted = v;
  try {
    localStorage.setItem("sfx-muted", v ? "1" : "0");
  } catch {
    /* ignore */
  }
  subs.forEach((f) => f());
}

function ac(): AudioContext | null {
  if (typeof window === "undefined" || muted) return null;
  if (!ctx) {
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(freq: number, at: number, dur: number, o: Opts = {}) {
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + at;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = o.type ?? "sine";
  osc.frequency.setValueAtTime(freq, t0);
  if (o.slideTo) osc.frequency.exponentialRampToValueAtTime(o.slideTo, t0 + dur);
  const peak = o.gain ?? 0.06;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(peak, t0 + (o.attack ?? 0.01));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const sfx = {
  tap: () => tone(820, 0, 0.07, { slideTo: 560, gain: 0.04 }),
  open: () => {
    tone(392, 0, 0.14, { type: "triangle", gain: 0.05 });
    tone(587, 0.06, 0.2, { type: "triangle", gain: 0.05 });
  },
  water: () => tone(420, 0, 0.18, { slideTo: 980, gain: 0.07 }),
  success: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.35, { type: "triangle", gain: 0.06 })),
  bell: () => {
    tone(880, 0, 1.4, { gain: 0.06 });
    tone(1760, 0, 0.9, { gain: 0.025 });
    tone(2640, 0, 0.5, { gain: 0.012 });
  },
  // Low sustained "shankh"-style blow followed by a bell.
  conch: () => {
    tone(196, 0, 1.8, { type: "sawtooth", gain: 0.03, attack: 0.35, slideTo: 208 });
    tone(392, 0.1, 1.6, { type: "sine", gain: 0.03, attack: 0.4 });
    setTimeout(() => sfx.bell(), 900);
  },
  fanfare: () => {
    [523, 523, 523, 659, 784, 659, 784, 1047].forEach((f, i) =>
      tone(f, i * 0.16, 0.3, { type: "square", gain: 0.035 }),
    );
    [262, 330, 392, 523].forEach((f, i) => tone(f, 1.3 + i * 0.05, 1.2, { type: "triangle", gain: 0.04 }));
  },
};

/** One global listener: every button / link / checkbox gets a soft tick; data-sfx="open" gives the "opening" sound. */
export function installTapSounds(): () => void {
  const onDown = (e: Event) => {
    const el = (e.target as Element | null)?.closest?.(
      'button, a, [role="button"], summary, input[type="checkbox"], [data-sfx]',
    );
    if (!el || el.hasAttribute("disabled") || el.getAttribute("data-sfx") === "none") return;
    if (el.getAttribute("data-sfx") === "open") sfx.open();
    else sfx.tap();
  };
  document.addEventListener("pointerdown", onDown, true);
  return () => document.removeEventListener("pointerdown", onDown, true);
}
