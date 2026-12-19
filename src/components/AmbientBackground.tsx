// Soft drifting teal/blue glow behind the glass dashboard.
export function AmbientBackground() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-[linear-gradient(160deg,oklch(0.24_0.035_225),oklch(0.17_0.03_250))]" />
      <div className="aurora absolute inset-0" data-bg-motion />
    </div>
  );
}
