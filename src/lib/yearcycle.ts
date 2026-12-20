/**
 * The yearly timer. 2026 ends on 31 Dec 2026 (as before); from then on each cycle runs
 * from 1 Jan to 30 Dec and rolls over automatically — 2027 ends 30 December 2027.
 */
const endOf = (y: number) => new Date(y, 11, y === 2026 ? 31 : 30, 0, 0, 0);

export function cycleFor(now = new Date()) {
  let year = now.getFullYear();
  let end = endOf(year);
  if (now.getTime() >= end.getTime()) {
    year += 1;
    end = endOf(year);
  }
  const start = new Date(year, 0, 1, 0, 0, 0);
  const dayMs = 86400000;
  const total = Math.round((end.getTime() - start.getTime()) / dayMs);
  const day = Math.min(total, Math.max(1, Math.floor((now.getTime() - start.getTime()) / dayMs) + 1));
  return {
    year,
    start,
    end,
    total,
    day,
    label: end.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }),
  };
}
