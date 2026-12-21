import { useEffect, useRef, useSyncExternalStore } from "react";

import { snowOn, subscribeSnow } from "@/lib/snow";

type Flake = { x: number; y: number; r: number; vy: number; sway: number; phase: number; a: number };

/** Gentle snow over the whole site. Canvas, click-through, paused when the tab is hidden. */
export function SnowFall() {
  const enabled = useSyncExternalStore(subscribeSnow, snowOn, () => false);
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!enabled || !canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 0, h = 0, raf = 0, t = 0;
    let flakes: Flake[] = [];
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const make = (fromTop: boolean): Flake => ({
      x: Math.random() * w,
      y: fromTop ? -10 : Math.random() * h,
      r: 0.8 + Math.random() * 2.6,
      vy: 0.35 + Math.random() * 1.1,
      sway: 8 + Math.random() * 26,
      phase: Math.random() * Math.PI * 2,
      a: 0.35 + Math.random() * 0.55,
    });
    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(150, Math.max(50, (w * h) / 14000)));
      flakes = Array.from({ length: count }, () => make(false));
    };

    const frame = () => {
      t += 0.01;
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.vy;
        const x = f.x + Math.sin(t * 1.4 + f.phase) * f.sway;
        if (f.y > h + 10) Object.assign(f, make(true));
        ctx.beginPath();
        ctx.fillStyle = `rgba(255,255,255,${f.a})`;
        ctx.shadowColor = "rgba(255,255,255,0.6)";
        ctx.shadowBlur = f.r * 2;
        ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    };
    const onVis = () => {
      cancelAnimationFrame(raf);
      if (document.visibilityState === "visible") raf = requestAnimationFrame(frame);
    };

    resize();
    raf = requestAnimationFrame(frame);
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [enabled]);

  if (!enabled) return null;
  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-30" />;
}
