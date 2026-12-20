// Soft drifting glow behind the dashboard. "saffron" is used by the Hanuman Chalisa tab.
export function AmbientBackground({ variant = "glass" }: { variant?: "glass" | "saffron" }) {
  const saffron = variant === "saffron";
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div
        className={`absolute inset-0 transition-colors duration-700 ${
          saffron
            ? "bg-[linear-gradient(160deg,oklch(0.28_0.07_45),oklch(0.15_0.04_25))]"
            : "bg-[linear-gradient(160deg,oklch(0.24_0.035_225),oklch(0.17_0.03_250))]"
        }`}
      />
      <div className={`${saffron ? "aurora-saffron" : "aurora"} absolute inset-0`} data-bg-motion />
    </div>
  );
}
