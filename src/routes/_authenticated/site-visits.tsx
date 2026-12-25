import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarClock, CalendarDays, Check, List, MoreHorizontal, Pencil, Plus, X } from "lucide-react";
import { useState } from "react";
import { DataTable, type Column } from "@/components/common/DataTable";
import { ConfirmDialog } from "@/components/common/Misc";
import { PageHeader } from "@/components/common/PageHeader";
import { stringSearch } from "@/components/common/search";
import { Section } from "@/components/common/Section";
import { QueryState } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { MonthCalendar, type CalendarEvent } from "@/components/followups/MonthCalendar";
import { SiteVisitDialog } from "@/components/followups/ScheduleDialogs";
import { pageHead } from "@/components/layout/pageHead";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useSiteVisits, useTeam, useUpdateSiteVisit } from "@/hooks/useWorkspace";
import type { SiteVisit } from "@/types/followup";
import { formatDate, formatTime, todayISO } from "@/utils/formatters";
import { VISIT_STATUS } from "@/utils/labels";

export const Route = createFileRoute("/_authenticated/site-visits")({
  validateSearch: stringSearch(["tab", "view"] as const),
  head: () => pageHead("Site Visits", "Schedule and track property visits with customers."),
  component: SiteVisitsPage,
});

const TABS = [
  { value: "today", label: "Today's Visits" },
  { value: "upcoming", label: "Upcoming Visits" },
  { value: "completed", label: "Completed Visits" },
  { value: "cancelled", label: "Cancelled Visits" },
] as const;
type Tab = (typeof TABS)[number]["value"];

function bucket(v: SiteVisit, today: string): Tab | "missed" {
  if (v.status !== "scheduled") return v.status;
  return v.date === today ? "today" : v.date > today ? "upcoming" : "missed";
}

function SiteVisitsPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const tab: Tab = TABS.find((t) => t.value === search.tab)?.value ?? "today";
  const view = search.view === "calendar" ? "calendar" : "table";
  const visits = useSiteVisits();
  const team = useTeam();
  const complete = useUpdateSiteVisit("Visit marked completed");
  const cancel = useUpdateSiteVisit("Visit cancelled");
  const [dialog, setDialog] = useState<{ visit?: SiteVisit; date?: string } | null>(null);
  const [cancelling, setCancelling] = useState<SiteVisit | null>(null);
  const today = todayISO();
  const memberName = (id: string | null) => team.data?.find((m) => m.id === id)?.name ?? "Unassigned";
  // Past visits still marked scheduled are listed under Today so they get resolved.
  const inTab = (v: SiteVisit, t: Tab) => {
    const b = bucket(v, today);
    return b === t || (b === "missed" && t === "today");
  };

  const menu = (v: SiteVisit) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label={`Actions for visit with ${v.customerName}`}><MoreHorizontal /></Button></DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem disabled={v.status !== "scheduled"} onSelect={() => complete.mutate({ id: v.id, patch: { status: "completed" } })}><Check /> Mark Completed</DropdownMenuItem>
        <DropdownMenuItem disabled={v.status !== "scheduled"} onSelect={() => setDialog({ visit: v })}><CalendarClock /> Reschedule</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => setDialog({ visit: v })}><Pencil /> Edit Visit</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={v.status !== "scheduled"} className="text-danger focus:text-danger" onSelect={() => setCancelling(v)}><X /> Cancel</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const columns: Column<SiteVisit>[] = [
    { key: "customer", header: "Customer", sortValue: (v) => v.customerName, cell: (v) => <Link to="/leads/$leadId" params={{ leadId: v.leadId }} className="font-medium text-foreground hover:text-primary hover:underline">{v.customerName}</Link> },
    { key: "property", header: "Property", sortValue: (v) => v.propertyName, cell: (v) => <Link to="/properties/$propertyId" params={{ propertyId: v.propertyId }} className="hover:text-primary hover:underline">{v.propertyName}</Link> },
    { key: "date", header: "Visit Date", sortValue: (v) => `${v.date} ${v.time}`, cell: (v) => <span className={bucket(v, today) === "missed" ? "font-medium text-danger" : undefined}>{formatDate(v.date)}</span> },
    { key: "time", header: "Visit Time", cell: (v) => <span className="tabular">{formatTime(v.time)}</span> },
    { key: "assigned", header: "Assigned Executive", cell: (v) => memberName(v.assignedToId) },
    { key: "phone", header: "Contact Number", cell: (v) => <span className="tabular">{v.phone}</span> },
    { key: "status", header: "Visit Status", cell: (v) => (bucket(v, today) === "missed" ? <StatusBadge tone="danger" dot>Past due</StatusBadge> : <StatusBadge tone={VISIT_STATUS[v.status].tone} dot>{VISIT_STATUS[v.status].label}</StatusBadge>) },
    { key: "actions", header: "Actions", align: "right", cell: menu },
  ];

  const events: CalendarEvent[] = (visits.data ?? []).map((v) => ({
    id: v.id, date: v.date, time: v.time, title: v.customerName, subtitle: v.propertyName,
    tone: v.status === "completed" ? "success" : v.status === "cancelled" ? "neutral" : "info",
    muted: v.status !== "scheduled", kind: VISIT_STATUS[v.status].label, action: menu(v),
  }));

  return (
    <>
      <PageHeader
        title="Site Visits"
        subtitle="Schedule property visits and keep track of who is meeting whom."
        actions={
          <>
            <ToggleGroup type="single" variant="outline" size="sm" value={view} onValueChange={(v) => v && void navigate({ search: (prev) => ({ ...prev, view: v === "calendar" ? "calendar" : undefined }), replace: true })} aria-label="View">
              <ToggleGroupItem value="table" aria-label="Table view"><List /> Table</ToggleGroupItem>
              <ToggleGroupItem value="calendar" aria-label="Calendar view"><CalendarDays /> Calendar</ToggleGroupItem>
            </ToggleGroup>
            <Button onClick={() => setDialog({})}><Plus /> Create Visit</Button>
          </>
        }
      />

      {view === "table" ? (
        <>
          <Tabs value={tab} onValueChange={(v) => void navigate({ search: (prev) => ({ ...prev, tab: v === "today" ? undefined : v }), replace: true })}>
            <TabsList className="h-auto flex-wrap justify-start">
              {TABS.map((t) => (
                <TabsTrigger key={t.value} value={t.value}>
                  {t.label}
                  <span className="ml-1.5 rounded-full bg-background px-1.5 text-[11px] tabular text-muted-foreground">{(visits.data ?? []).filter((v) => inTab(v, t.value)).length}</span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <Section flush>
            <QueryState query={visits}>
              {(rows) => (
                <DataTable
                  key={tab}
                  columns={columns}
                  rows={rows.filter((v) => inTab(v, tab))}
                  rowKey={(v) => v.id}
                  minWidth="min-w-[1080px]"
                  initialSort={{ key: "date", dir: tab === "completed" || tab === "cancelled" ? "desc" : "asc" }}
                  emptyTitle={`No ${TABS.find((t) => t.value === tab)?.label.toLowerCase() ?? "visits"}`}
                />
              )}
            </QueryState>
          </Section>
        </>
      ) : (
        <QueryState query={visits}>
          {() => <MonthCalendar events={events} onAdd={(date) => <Button size="sm" variant="outline" onClick={() => setDialog({ date })}><Plus /> Add</Button>} />}
        </QueryState>
      )}

      <SiteVisitDialog open={dialog !== null} onOpenChange={(o) => !o && setDialog(null)} {...(dialog?.visit ? { visit: dialog.visit } : {})} {...(dialog?.date ? { defaultDate: dialog.date } : {})} />
      <ConfirmDialog
        open={cancelling !== null}
        onOpenChange={(o) => !o && setCancelling(null)}
        title="Cancel this site visit?"
        description={`The visit with ${cancelling?.customerName ?? "this customer"} at ${cancelling?.propertyName ?? "the property"} will be marked cancelled.`}
        confirmLabel="Cancel visit"
        destructive
        onConfirm={() => cancelling && cancel.mutate({ id: cancelling.id, patch: { status: "cancelled" } }, { onSettled: () => setCancelling(null) })}
      />
    </>
  );
}
