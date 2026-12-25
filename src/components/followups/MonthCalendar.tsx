import { addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameMonth, startOfMonth, startOfWeek } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { EmptyState } from "@/components/common/States";
import { TONE_CLASS, TONE_DOT } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Tone } from "@/types/common";
import { formatTime, todayISO } from "@/utils/formatters";

export interface CalendarEvent {
  id: string;
  /** yyyy-MM-dd */
  date: string;
  /** HH:mm */
  time: string;
  title: string;
  subtitle?: string;
  tone: Tone;
  kind?: string;
  muted?: boolean;
  action?: ReactNode;
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Month grid with a detail list for the selected day. */
export function MonthCalendar({ events, onAdd }: { events: CalendarEvent[]; onAdd?: (date: string) => ReactNode }) {
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [selected, setSelected] = useState(todayISO);
  const today = todayISO();

  const byDay = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const event of events) {
      const list = map.get(event.date) ?? [];
      list.push(event);
      map.set(event.date, list);
    }
    for (const list of map.values()) list.sort((a, b) => a.time.localeCompare(b.time));
    return map;
  }, [events]);

  const days = eachDayOfInterval({ start: startOfWeek(month, { weekStartsOn: 1 }), end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }) });
  const dayEvents = byDay.get(selected) ?? [];

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="rounded-xl border bg-card shadow-card">
        <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
          <h2 className="text-sm font-semibold" aria-live="polite">{format(month, "MMMM yyyy")}</h2>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" onClick={() => { setMonth(startOfMonth(new Date())); setSelected(today); }}>Today</Button>
            <Button variant="outline" size="icon-sm" aria-label="Previous month" onClick={() => setMonth((m) => addMonths(m, -1))}><ChevronLeft /></Button>
            <Button variant="outline" size="icon-sm" aria-label="Next month" onClick={() => setMonth((m) => addMonths(m, 1))}><ChevronRight /></Button>
          </div>
        </div>
        <div className="grid grid-cols-7 border-b text-center text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          {WEEKDAYS.map((d) => <div key={d} className="py-2">{d}</div>)}
        </div>
        <div className="grid grid-cols-7">
          {days.map((day) => {
            const key = format(day, "yyyy-MM-dd");
            const list = byDay.get(key) ?? [];
            const inMonth = isSameMonth(day, month);
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelected(key)}
                aria-pressed={key === selected}
                aria-label={`${format(day, "d MMMM yyyy")}, ${list.length} ${list.length === 1 ? "item" : "items"}`}
                className={cn(
                  "min-h-16 border-b border-r p-1.5 text-left align-top focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:min-h-24 [&:nth-child(7n)]:border-r-0",
                  !inMonth && "bg-muted/40 text-muted-foreground",
                  key === selected ? "bg-primary-soft" : "hover:bg-accent/50",
                )}
              >
                <span className={cn("inline-flex size-6 items-center justify-center rounded-full text-xs font-medium tabular", key === today && "bg-primary text-primary-foreground")}>{format(day, "d")}</span>
                <span className="mt-1 hidden space-y-1 sm:block">
                  {list.slice(0, 2).map((e) => (
                    <span key={e.id} className={cn("block truncate rounded border px-1 py-0.5 text-[11px] font-medium", TONE_CLASS[e.tone], e.muted && "opacity-60")}>{formatTime(e.time)} {e.title}</span>
                  ))}
                  {list.length > 2 && <span className="block text-[11px] text-muted-foreground">+{list.length - 2} more</span>}
                </span>
                <span className="mt-1 flex flex-wrap gap-0.5 sm:hidden">
                  {list.slice(0, 4).map((e) => <span key={e.id} className={cn("size-1.5 rounded-full", TONE_DOT[e.tone])} />)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-xl border bg-card shadow-card">
        <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
          <h2 className="text-sm font-semibold">{format(new Date(`${selected}T00:00:00`), "EEEE, d MMMM")}</h2>
          {onAdd?.(selected)}
        </div>
        {dayEvents.length === 0 ? (
          <EmptyState title="Nothing scheduled" description="No follow-ups or visits on this day." className="py-10" />
        ) : (
          <ul className="divide-y">
            {dayEvents.map((e) => (
              <li key={e.id} className={cn("flex items-start gap-3 px-4 py-3", e.muted && "opacity-60")}>
                <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", TONE_DOT[e.tone])} aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{e.title}</p>
                  {e.subtitle && <p className="truncate text-xs text-muted-foreground">{e.subtitle}</p>}
                  <p className="mt-0.5 text-xs tabular text-muted-foreground">{formatTime(e.time)}{e.kind ? ` · ${e.kind}` : ""}</p>
                </div>
                {e.action}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
