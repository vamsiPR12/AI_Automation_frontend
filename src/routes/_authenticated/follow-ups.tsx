import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarClock, CalendarDays, Check, List, MoreHorizontal, Pencil, Plus, Sparkles, X } from "lucide-react";
import { useState } from "react";
import { DataTable, type Column } from "@/components/common/DataTable";
import { ConfirmDialog } from "@/components/common/Misc";
import { PageHeader } from "@/components/common/PageHeader";
import { stringSearch } from "@/components/common/search";
import { Section } from "@/components/common/Section";
import { QueryState } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { MonthCalendar, type CalendarEvent } from "@/components/followups/MonthCalendar";
import { FollowUpDialog } from "@/components/followups/ScheduleDialogs";
import { pageHead } from "@/components/layout/pageHead";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useFollowUps, useTeam, useUpdateFollowUp } from "@/hooks/useWorkspace";
import type { FollowUp } from "@/types/followup";
import { formatDate, formatTime, todayISO } from "@/utils/formatters";
import { FOLLOWUP_STATUS } from "@/utils/labels";

export const Route = createFileRoute("/_authenticated/follow-ups")({
  validateSearch: stringSearch(["tab", "view"] as const),
  head: () => pageHead("Follow-ups", "Today's, upcoming, overdue and completed customer follow-ups."),
  component: FollowUpsPage,
});

const TABS = ["today", "upcoming", "overdue", "completed"] as const;
type Tab = (typeof TABS)[number];

function bucket(f: FollowUp, today: string): Tab | "cancelled" {
  if (f.status === "completed") return "completed";
  if (f.status === "cancelled") return "cancelled";
  return f.date === today ? "today" : f.date < today ? "overdue" : "upcoming";
}

function FollowUpsPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const tab: Tab = TABS.find((t) => t === search.tab) ?? "today";
  const view = search.view === "calendar" ? "calendar" : "list";
  const followUps = useFollowUps();
  const team = useTeam();
  const complete = useUpdateFollowUp("Follow-up marked completed");
  const cancel = useUpdateFollowUp("Follow-up cancelled");
  const [dialog, setDialog] = useState<{ followUp?: FollowUp; date?: string } | null>(null);
  const [cancelling, setCancelling] = useState<FollowUp | null>(null);
  const today = todayISO();
  const memberName = (id: string | null) => team.data?.find((m) => m.id === id)?.name ?? "Unassigned";
  const counts = (t: Tab) => (followUps.data ?? []).filter((f) => bucket(f, today) === t).length;

  const menu = (f: FollowUp) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label={`Actions for follow-up with ${f.customerName}`}><MoreHorizontal /></Button></DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem disabled={f.status !== "pending"} onSelect={() => complete.mutate({ id: f.id, patch: { status: "completed" } })}><Check /> Complete</DropdownMenuItem>
        <DropdownMenuItem disabled={f.status !== "pending"} onSelect={() => setDialog({ followUp: f })}><CalendarClock /> Reschedule</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => setDialog({ followUp: f })}><Pencil /> Edit</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={f.status !== "pending"} className="text-danger focus:text-danger" onSelect={() => setCancelling(f)}><X /> Cancel</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const columns: Column<FollowUp>[] = [
    { key: "customer", header: "Customer", sortValue: (f) => f.customerName, cell: (f) => <Link to="/leads/$leadId" params={{ leadId: f.leadId }} className="font-medium text-foreground hover:text-primary hover:underline">{f.customerName}</Link> },
    { key: "phone", header: "Phone", cell: (f) => <span className="tabular">{f.phone}</span> },
    { key: "date", header: "Follow-up Date", sortValue: (f) => `${f.date} ${f.time}`, cell: (f) => <span className={bucket(f, today) === "overdue" ? "font-medium text-danger" : undefined}>{formatDate(f.date)}</span> },
    { key: "time", header: "Follow-up Time", cell: (f) => <span className="tabular">{formatTime(f.time)}</span> },
    { key: "assigned", header: "Assigned Executive", cell: (f) => memberName(f.assignedToId) },
    { key: "reason", header: "Reason", className: "max-w-[260px]", cell: (f) => <span className="flex items-center gap-1.5">{f.source === "ai_recommendation" && <Sparkles className="size-3.5 shrink-0 text-ai" aria-label="AI recommended" />}<span className="truncate">{f.reason}</span></span> },
    { key: "notes", header: "Notes", className: "max-w-[220px]", cell: (f) => <span className="line-clamp-1 text-muted-foreground">{f.notes || "—"}</span> },
    { key: "status", header: "Status", cell: (f) => (bucket(f, today) === "overdue" ? <StatusBadge tone="danger" dot>Overdue</StatusBadge> : <StatusBadge tone={FOLLOWUP_STATUS[f.status].tone} dot>{FOLLOWUP_STATUS[f.status].label}</StatusBadge>) },
    { key: "actions", header: "Actions", align: "right", cell: menu },
  ];

  const events: CalendarEvent[] = (followUps.data ?? []).filter((f) => f.status !== "cancelled").map((f) => {
    const b = bucket(f, today);
    return { id: f.id, date: f.date, time: f.time, title: f.customerName, subtitle: f.reason, tone: b === "overdue" ? "danger" : b === "completed" ? "success" : "warning", muted: b === "completed", kind: b === "overdue" ? "Overdue" : FOLLOWUP_STATUS[f.status].label, action: menu(f) };
  });

  return (
    <>
      <PageHeader
        title="Follow-ups"
        subtitle="Keep every customer conversation moving."
        actions={
          <>
            <ToggleGroup type="single" variant="outline" size="sm" value={view} onValueChange={(v) => v && void navigate({ search: (prev) => ({ ...prev, view: v === "calendar" ? "calendar" : undefined }), replace: true })} aria-label="View">
              <ToggleGroupItem value="list" aria-label="List view"><List /> List</ToggleGroupItem>
              <ToggleGroupItem value="calendar" aria-label="Calendar view"><CalendarDays /> Calendar</ToggleGroupItem>
            </ToggleGroup>
            <Button onClick={() => setDialog({})}><Plus /> Create Follow-up</Button>
          </>
        }
      />

      {view === "list" ? (
        <>
          <Tabs value={tab} onValueChange={(v) => void navigate({ search: (prev) => ({ ...prev, tab: v === "today" ? undefined : v }), replace: true })}>
            <TabsList className="h-auto flex-wrap justify-start">
              {TABS.map((t) => (
                <TabsTrigger key={t} value={t} className="capitalize">
                  {t}
                  <span className={`ml-1.5 rounded-full px-1.5 text-[11px] tabular ${t === "overdue" && counts(t) > 0 ? "bg-destructive text-destructive-foreground" : "bg-background text-muted-foreground"}`}>{counts(t)}</span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <Section flush>
            <QueryState query={followUps}>
              {(rows) => (
                <DataTable
                  key={tab}
                  columns={columns}
                  rows={rows.filter((f) => bucket(f, today) === tab)}
                  rowKey={(f) => f.id}
                  minWidth="min-w-[1180px]"
                  initialSort={{ key: "date", dir: tab === "completed" ? "desc" : "asc" }}
                  emptyTitle={tab === "overdue" ? "Nothing overdue" : `No ${tab} follow-ups`}
                  {...(tab === "today" ? { emptyDescription: "You have no follow-ups scheduled for today." } : {})}
                />
              )}
            </QueryState>
          </Section>
        </>
      ) : (
        <QueryState query={followUps}>
          {() => <MonthCalendar events={events} onAdd={(date) => <Button size="sm" variant="outline" onClick={() => setDialog({ date })}><Plus /> Add</Button>} />}
        </QueryState>
      )}

      <FollowUpDialog open={dialog !== null} onOpenChange={(o) => !o && setDialog(null)} {...(dialog?.followUp ? { followUp: dialog.followUp } : {})} {...(dialog?.date ? { defaultDate: dialog.date } : {})} />
      <ConfirmDialog
        open={cancelling !== null}
        onOpenChange={(o) => !o && setCancelling(null)}
        title="Cancel this follow-up?"
        description={`The follow-up with ${cancelling?.customerName ?? "this customer"} will be marked cancelled.`}
        confirmLabel="Cancel follow-up"
        destructive
        onConfirm={() => cancelling && cancel.mutate({ id: cancelling.id, patch: { status: "cancelled" } }, { onSettled: () => setCancelling(null) })}
      />
    </>
  );
}
