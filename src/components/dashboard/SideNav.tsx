import { useSyncExternalStore } from "react";
import { CalendarDays, CalendarRange, Flame, LayoutDashboard, ListChecks, LogOut, Moon, Snowflake, Volume2, VolumeX } from "lucide-react";

import { isMuted, setMuted, sfx, subscribeMuted } from "@/lib/sfx";
import { setSnow, snowOn, subscribeSnow } from "@/lib/snow";

type Item = { id: string; label: string; icon?: typeof Flame; glyph?: string };
const items: Item[] = [
  { id: "top", icon: LayoutDashboard, label: "Dashboard" },
  { id: "log", icon: ListChecks, label: "Today's log" },
  { id: "sleep", icon: Moon, label: "Sleep history" },
  { id: "weeks", icon: CalendarRange, label: "Week explorer" },
  { id: "streaks", icon: Flame, label: "Streaks" },
  { id: "map", icon: CalendarDays, label: "Discipline map" },
  { id: "chalisa", glyph: "ॐ", label: "Hanuman Chalisa" },
];

export function SideNav({
  view, onNavigate, onSignOut,
}: { view: "home" | "chalisa"; onNavigate: (id: string) => void; onSignOut: () => void }) {
  const muted = useSyncExternalStore(subscribeMuted, isMuted, () => false);
  const snow = useSyncExternalStore(subscribeSnow, snowOn, () => false);
  const base = "grid h-9 w-9 shrink-0 place-items-center rounded-full transition hover:bg-white/10 lg:h-10 lg:w-10";
  return (
    <nav
      aria-label="Sections"
      className="glass fixed bottom-3 left-1/2 z-40 flex max-w-[96vw] -translate-x-1/2 items-center gap-0.5 rounded-full px-2 py-1.5
                 lg:bottom-auto lg:left-5 lg:top-1/2 lg:max-w-none lg:-translate-x-0 lg:-translate-y-1/2 lg:flex-col lg:gap-2 lg:px-2 lg:py-4"
    >
      {items.map(({ id, icon: Icon, glyph, label }) => {
        const active = id === "chalisa" && view === "chalisa";
        return (
          <button key={id} data-sfx="open" title={label} aria-label={label} onClick={() => onNavigate(id)}
            className={`${base} ${active ? "bg-primary/20 text-primary" : "text-muted-foreground hover:text-foreground"}`}>
            {Icon ? <Icon className="h-[1.15rem] w-[1.15rem]" /> : <span className="font-[family-name:var(--font-deva)] text-lg leading-none">{glyph}</span>}
          </button>
        );
      })}
      <button title={muted ? "Sounds off" : "Sounds on"} aria-label="Toggle sounds" data-sfx="none"
        onClick={() => { const next = !muted; setMuted(next); if (!next) sfx.success(); }}
        className={`${base} text-muted-foreground hover:text-foreground`}>
        {muted ? <VolumeX className="h-[1.15rem] w-[1.15rem]" /> : <Volume2 className="h-[1.15rem] w-[1.15rem]" />}
      </button>
      <button title={snow ? "Snow on" : "Snow off"} aria-label="Toggle snow" onClick={() => setSnow(!snow)}
        className={`${base} ${snow ? "text-sky-200" : "text-muted-foreground"} hover:text-foreground`}>
        <Snowflake className="h-[1.15rem] w-[1.15rem]" />
      </button>
      <button onClick={onSignOut} title="Sign out" aria-label="Sign out" className={`${base} text-muted-foreground hover:text-destructive`}>
        <LogOut className="h-[1.15rem] w-[1.15rem]" />
      </button>
    </nav>
  );
}
