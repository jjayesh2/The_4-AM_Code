import { useMemo } from "react";
import { toDateKey, type HistoryEntry } from "@/lib/streak";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKS = 22;

type Cell = { key: string; date: Date; status: "checked" | "missed" | "empty" | "future" };

function formatLong(d: Date) {
  return `${d.getDate()} ${MONTHS[d.getMonth()]!} ${d.getFullYear()}`;
}

/** Compact heatmap: the last ~22 weeks ending with the current week. */
/** Shade a checked day by minutes logged (0 = plain check-in, full brightness). */
function intensity(minutes: number | undefined): number {
  if (!minutes) return 1;
  if (minutes < 30) return 0.55;
  if (minutes < 60) return 0.7;
  if (minutes < 120) return 0.85;
  return 1;
}

export function MiniHeatmap({
  history,
  today,
  minutesByDate,
}: {
  history: HistoryEntry[];
  today: string;
  minutesByDate?: Record<string, number> | undefined;
}) {
  const weeks = useMemo(() => {
    const map = new Map(history.map((h) => [h.date, h.status]));

    // Sunday of the current week.
    const end = new Date(`${today}T12:00:00`);
    end.setDate(end.getDate() - end.getDay());

    const cursor = new Date(end);
    cursor.setDate(cursor.getDate() - (WEEKS - 1) * 7);

    const cols: Cell[][] = [];
    for (let w = 0; w < WEEKS; w++) {
      const col: Cell[] = [];
      for (let d = 0; d < 7; d++) {
        const date = new Date(cursor);
        const key = toDateKey(date);
        const status = map.get(key);
        col.push({ key, date, status: status ?? (key > today ? "future" : "empty") });
        cursor.setDate(cursor.getDate() + 1);
      }
      cols.push(col);
    }
    return cols;
  }, [history, today]);

  const cellClass = (cell: Cell) => {
    if (cell.status === "checked") return "bg-grid-checked";
    if (cell.status === "missed") return "bg-grid-missed";
    if (cell.status === "future") return "bg-grid-future";
    return "bg-grid-empty";
  };

  const label = (cell: Cell) =>
    `${formatLong(cell.date)} — ${
      cell.status === "checked"
        ? `✅ Checked In${minutesByDate?.[cell.key] ? ` · ${minutesByDate[cell.key]} min` : ""}`
        : cell.status === "missed"
          ? "❌ Missed"
          : cell.status === "future"
            ? "⭕ Future"
            : "— No entry"
    }`;

  return (
    <div className="overflow-x-auto pb-1">
      <div className="flex gap-[2px]">
        {weeks.map((col, i) => (
          <div key={i} className="flex flex-col gap-[2px]">
            {col.map((cell, r) => (
              <div
                key={r}
                title={label(cell)}
                style={
                  cell.status === "checked"
                    ? { opacity: intensity(minutesByDate?.[cell.key]) }
                    : undefined
                }
                className={[
                  "h-[8px] w-[8px] rounded-[2px] transition-transform",
                  cellClass(cell),
                  cell.status === "future" ? "opacity-60" : "hover:scale-[1.4]",
                  cell.key === today
                    ? "ring-1 ring-primary ring-offset-1 ring-offset-background glow-primary"
                    : "",
                ].join(" ")}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
