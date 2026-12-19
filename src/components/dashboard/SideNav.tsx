import { CalendarDays, Flame, LayoutDashboard, ListChecks, LogOut } from "lucide-react";

const items = [
  { href: "#top", icon: LayoutDashboard, label: "Dashboard" },
  { href: "#log", icon: ListChecks, label: "Today's log" },
  { href: "#streaks", icon: Flame, label: "Streaks" },
  { href: "#map", icon: CalendarDays, label: "Discipline map" },
];

export function SideNav({ onSignOut }: { onSignOut: () => void }) {
  return (
    <nav
      aria-label="Sections"
      className="glass fixed bottom-3 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-full px-3 py-2
                 lg:bottom-auto lg:left-5 lg:top-1/2 lg:-translate-x-0 lg:-translate-y-1/2 lg:flex-col lg:gap-3 lg:px-2 lg:py-4"
    >
      {items.map(({ href, icon: Icon, label }) => (
        <a key={href} href={href} title={label} aria-label={label}
          className="grid h-10 w-10 place-items-center rounded-full text-muted-foreground transition hover:bg-white/10 hover:text-foreground">
          <Icon className="h-5 w-5" />
        </a>
      ))}
      <button onClick={onSignOut} title="Sign out" aria-label="Sign out"
        className="grid h-10 w-10 place-items-center rounded-full text-muted-foreground transition hover:bg-white/10 hover:text-destructive">
        <LogOut className="h-5 w-5" />
      </button>
    </nav>
  );
}
