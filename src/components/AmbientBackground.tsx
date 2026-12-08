// Animated hero-comic backdrop: drifting energy glow, rotating energy rings,
// twinkling sparks, rising speed lines and an occasional lightning flash.
// Everything here is original artwork built from CSS.

const ORBS = [
  { size: 340, top: "-6%", left: "-8%", delay: "0s", duration: "22s", tone: "bg-energy/15" },
  { size: 280, top: "38%", left: "78%", delay: "3s", duration: "27s", tone: "bg-primary/15" },
  { size: 220, top: "72%", left: "10%", delay: "6s", duration: "19s", tone: "bg-primary/10" },
  { size: 180, top: "10%", left: "55%", delay: "1.5s", duration: "24s", tone: "bg-accent/10" },
];

const RINGS = [
  { size: 520, duration: "60s", reverse: false, border: "border-accent/25", dash: "border-dashed" },
  { size: 760, duration: "90s", reverse: true, border: "border-energy/20", dash: "border-dotted" },
  { size: 1020, duration: "120s", reverse: false, border: "border-primary/15", dash: "border-dashed" },
];

// Deterministic pseudo-random sparks so renders are stable.
const SPARKS = Array.from({ length: 36 }, (_, i) => {
  const a = (i * 9301 + 49297) % 233280;
  const b = (i * 7919 + 12345) % 233280;
  return {
    left: `${(a / 233280) * 100}%`,
    top: `${(b / 233280) * 100}%`,
    size: 2 + (i % 3),
    delay: `${(i % 9) * 0.6}s`,
    duration: `${3 + (i % 5)}s`,
    gold: i % 4 === 0,
  };
});

export function AmbientBackground() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="aurora absolute inset-0" data-bg-motion />

      {ORBS.map((orb, i) => (
        <span
          key={i}
          data-bg-motion
          className={`absolute rounded-full blur-3xl ${orb.tone}`}
          style={{
            width: orb.size,
            height: orb.size,
            top: orb.top,
            left: orb.left,
            animation: `float-orb ${orb.duration} ease-in-out ${orb.delay} infinite`,
          }}
        />
      ))}

      {/* Rotating energy rings centred behind the hero. */}
      {RINGS.map((ring, i) => (
        <span
          key={i}
          data-bg-motion
          className={`absolute left-1/2 top-[22%] rounded-full border-2 ${ring.border} ${ring.dash}`}
          style={{
            width: ring.size,
            height: ring.size,
            transform: "translate(-50%, -50%)",
            animation: `${ring.reverse ? "spin-slow-rev" : "spin-slow"} ${ring.duration} linear infinite`,
          }}
        />
      ))}

      {/* Rising diagonal speed lines. */}
      <div
        data-bg-motion
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(115deg, transparent 0 38px, oklch(1 0 0) 38px 40px)",
          backgroundSize: "100% 240px",
          animation: "speed-lines 14s linear infinite",
        }}
      />

      {/* Halftone dots. */}
      <div
        className="absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, oklch(1 0 0 / 8%) 1px, transparent 0)",
          backgroundSize: "26px 26px",
        }}
      />

      {/* Twinkling sparks. */}
      {SPARKS.map((s, i) => (
        <span
          key={i}
          data-bg-motion
          className={`absolute rounded-full ${s.gold ? "bg-accent" : "bg-white"}`}
          style={{
            left: s.left,
            top: s.top,
            width: s.size,
            height: s.size,
            animation: `twinkle ${s.duration} ease-in-out ${s.delay} infinite`,
          }}
        />
      ))}

      {/* Occasional lightning flash. */}
      <div
        data-bg-motion
        className="absolute inset-0 bg-energy/20"
        style={{ animation: "lightning 11s linear infinite" }}
      />

      {/* Vignette keeps text readable. */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(120% 90% at 50% 40%, transparent 40%, oklch(0.08 0.03 265 / 70%) 100%)",
        }}
      />
    </div>
  );
}
