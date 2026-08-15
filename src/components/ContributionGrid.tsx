import { useMemo, useState } from "react";
import { toDateKey, type HistoryEntry } from "@/lib/streak";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Mon", "Wed", "Fri"];

type Cell = { key: string; date: Date; status: "checked" | "missed" | "empty" | "future" };

function formatLong(d: Date) {
  return `${d.getDate()} ${MONTHS[d.getMonth()]!} ${d.getFullYear()}`;
}

export function ContributionGrid({
  history,
  today,
}: {
  history: HistoryEntry[];
  today: string;
}) {
  const [hovered, setHovered] = useState<{ cell: Cell; x: number; y: number } | null>(null);

  const weeks = useMemo(() => {
    const year = new Date().getFullYear();
    const start = new Date(year, 0, 1);
    const end = new Date(year, 11, 31);
    const map = new Map(history.map((h) => [h.date, h.status]));

    // Align to the Sunday on/before Jan 1.
    const cursor = new Date(start);
    cursor.setDate(cursor.getDate() - cursor.getDay());

    const cols: (Cell | null)[][] = [];
    while (cursor <= end) {
      const col: (Cell | null)[] = [];
      for (let d = 0; d < 7; d++) {
        const date = new Date(cursor);
        if (date.getFullYear() !== year) {
          col.push(null);
        } else {
          const key = toDateKey(date);
          const status = map.get(key);
          col.push({
            key,
            date,
            status: status ?? (key > today ? "future" : "empty"),
          });
        }
        cursor.setDate(cursor.getDate() + 1);
      }
      cols.push(col);
    }
    return cols;
  }, [history, today]);

  const monthLabels = useMemo(() => {
    const labels: { index: number; label: string }[] = [];
    let lastMonth = -1;
    weeks.forEach((col, i) => {
      const first = col.find((c) => c !== null);
      if (!first) return;
      const m = first.date.getMonth();
      if (m !== lastMonth) {
        labels.push({ index: i, label: MONTHS[m]! });
        lastMonth = m;
      }
    });
    return labels;
  }, [weeks]);

  const cellClass = (cell: Cell) => {
    if (cell.status === "checked") return "bg-grid-checked";
    if (cell.status === "missed") return "bg-grid-missed";
    if (cell.status === "future") return "bg-grid-future";
    return "bg-grid-empty";
  };

  return (
    <div className="glass relative rounded-3xl p-4 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-4">
        <h3 className="font-display text-base font-semibold sm:text-lg">
          {new Date().getFullYear()} Discipline Map
        </h3>
        <div className="flex items-center gap-2 text-[0.65rem] text-muted-foreground">
          <span className="h-2.5 w-2.5 rounded-[3px] bg-grid-checked" /> Checked
          <span className="ml-2 h-2.5 w-2.5 rounded-[3px] bg-grid-missed" /> Missed
          <span className="ml-2 h-2.5 w-2.5 rounded-[3px] bg-grid-future" /> Future
        </div>
      </div>

      <div className="overflow-x-auto pb-2">
        <div className="inline-block min-w-max">
          <div className="flex">
            <div className="w-8 shrink-0" />
            <div className="flex gap-[3px]">
              {weeks.map((_, i) => {
                const label = monthLabels.find((m) => m.index === i);
                return (
                  <div key={i} className="w-[11px] text-[0.6rem] text-muted-foreground">
                    {label ? label.label : ""}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-1 flex">
            <div className="flex w-8 shrink-0 flex-col gap-[3px] pr-1 text-[0.6rem] text-muted-foreground">
              {Array.from({ length: 7 }).map((_, r) => (
                <div key={r} className="h-[11px] leading-[11px]">
                  {r === 1 ? WEEKDAYS[0] : r === 3 ? WEEKDAYS[1] : r === 5 ? WEEKDAYS[2] : ""}
                </div>
              ))}
            </div>

            <div className="flex gap-[3px]">
              {weeks.map((col, i) => (
                <div key={i} className="flex flex-col gap-[3px]">
                  {col.map((cell, r) =>
                    cell === null ? (
                      <div key={r} className="h-[11px] w-[11px]" />
                    ) : (
                      <div
                        key={r}
                        onMouseEnter={(e) => {
                          const rect = e.currentTarget.getBoundingClientRect();
                          setHovered({ cell, x: rect.left + rect.width / 2, y: rect.top });
                        }}
                        onMouseLeave={() => setHovered(null)}
                        className={[
                          "h-[11px] w-[11px] rounded-[3px] transition-transform",
                          cellClass(cell),
                          cell.status === "future"
                            ? "pointer-events-none opacity-60"
                            : "hover:scale-[1.35]",
                          cell.key === today
                            ? "ring-2 ring-primary ring-offset-1 ring-offset-background glow-primary"
                            : "",
                        ].join(" ")}
                      />
                    ),
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {hovered && (
        <div
          className="glass pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-[130%] rounded-xl px-3 py-2 text-center"
          style={{ left: hovered.x, top: hovered.y }}
        >
          <div className="text-[0.65rem] text-muted-foreground">{formatLong(hovered.cell.date)}</div>
          <div className="text-xs font-semibold">
            {hovered.cell.status === "checked"
              ? "✅ Checked In"
              : hovered.cell.status === "missed"
                ? "❌ Missed"
                : hovered.cell.status === "future"
                  ? "⭕ Future"
                  : "— No entry"}
          </div>
        </div>
      )}
    </div>
  );
}
