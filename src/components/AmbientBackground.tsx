const ORBS = [
  { size: 340, top: "-6%", left: "-8%", delay: "0s", duration: "22s" },
  { size: 260, top: "35%", left: "78%", delay: "3s", duration: "27s" },
  { size: 200, top: "72%", left: "12%", delay: "6s", duration: "19s" },
  { size: 160, top: "12%", left: "55%", delay: "1.5s", duration: "24s" },
];




export function AmbientBackground() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="aurora absolute inset-0" />
      {ORBS.map((orb, i) => (
        <span
          key={i}
          className="absolute rounded-full bg-primary/10 blur-3xl"
          style={{
            width: orb.size,
            height: orb.size,
            top: orb.top,
            left: orb.left,
            animation: `float-orb ${orb.duration} ease-in-out ${orb.delay} infinite`,
          }}
        />
      ))}
      <div
        className="absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, oklch(1 0 0 / 7%) 1px, transparent 0)",
          backgroundSize: "38px 38px",
        }}
      />
    </div>
  );
}
