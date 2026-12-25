import { createFileRoute, Link } from "@tanstack/react-router";
import { ListChecks, MapPinned } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "@/components/common/PageHeader";
import { ErrorState, LoadingBlock } from "@/components/common/States";
import { MonthCalendar, type CalendarEvent } from "@/components/followups/MonthCalendar";
import { FollowUpDialog, SiteVisitDialog } from "@/components/followups/ScheduleDialogs";
import { pageHead } from "@/components/layout/pageHead";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useFollowUps, useSiteVisits } from "@/hooks/useWorkspace";
import { todayISO } from "@/utils/formatters";

export const Route = createFileRoute("/_authenticated/calendar")({
  head: () => pageHead("Calendar", "Follow-ups and site visits on one calendar."),
  component: CalendarPage,
});

function CalendarPage() {
  const followUps = useFollowUps();
  const visits = useSiteVisits();
  const [create, setCreate] = useState<{ kind: "followup" | "visit"; date: string } | null>(null);
  const today = todayISO();

  const events: CalendarEvent[] = [
    ...(followUps.data ?? []).filter((f) => f.status !== "cancelled").map((f): CalendarEvent => ({
      id: f.id, date: f.date, time: f.time, title: f.customerName, subtitle: f.reason, kind: "Follow-up",
      tone: f.status === "completed" ? "success" : f.date < today ? "danger" : "warning", muted: f.status === "completed",
      action: <Button asChild variant="ghost" size="xs"><Link to="/leads/$leadId" params={{ leadId: f.leadId }}>Open</Link></Button>,
    })),
    ...(visits.data ?? []).filter((v) => v.status !== "cancelled").map((v): CalendarEvent => ({
      id: v.id, date: v.date, time: v.time, title: v.customerName, subtitle: v.propertyName, kind: "Site visit",
      tone: v.status === "completed" ? "success" : "info", muted: v.status === "completed",
      action: <Button asChild variant="ghost" size="xs"><Link to="/leads/$leadId" params={{ leadId: v.leadId }}>Open</Link></Button>,
    })),
  ];

  return (
    <>
      <PageHeader
        title="Calendar"
        subtitle="Follow-ups and site visits in one place."
        actions={
          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-warning" /> Follow-up</span>
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-info" /> Site visit</span>
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-danger" /> Overdue</span>
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-success" /> Completed</span>
          </div>
        }
      />
      {followUps.isPending || visits.isPending ? (
        <LoadingBlock rows={8} />
      ) : followUps.isError || visits.isError ? (
        <ErrorState error={followUps.error ?? visits.error} onRetry={() => { void followUps.refetch(); void visits.refetch(); }} />
      ) : (
        <MonthCalendar
          events={events}
          onAdd={(date) => (
            <DropdownMenu>
              <DropdownMenuTrigger asChild><Button size="sm" variant="outline">Add</Button></DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => setCreate({ kind: "followup", date })}><ListChecks /> Follow-up</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setCreate({ kind: "visit", date })}><MapPinned /> Site visit</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        />
      )}
      <FollowUpDialog open={create?.kind === "followup"} onOpenChange={(o) => !o && setCreate(null)} {...(create ? { defaultDate: create.date } : {})} />
      <SiteVisitDialog open={create?.kind === "visit"} onOpenChange={(o) => !o && setCreate(null)} {...(create ? { defaultDate: create.date } : {})} />
    </>
  );
}
