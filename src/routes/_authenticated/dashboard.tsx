import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Bot, CalendarCheck, CheckCircle2, FileText, ListChecks, MapPinned, PhoneCall, PhoneOutgoing, Sparkles, Target, UserPlus, Users, UsersRound, type LucideIcon } from "lucide-react";
import { DonutChart, FunnelBars, TrendChart } from "@/components/analytics/Charts";
import { DataTable, type Column } from "@/components/common/DataTable";
import { AiBadge, DateRangeTabs, parseRange, ScoreBadge } from "@/components/common/Misc";
import { PageHeader } from "@/components/common/PageHeader";
import { stringSearch } from "@/components/common/search";
import { Section } from "@/components/common/Section";
import { StatCard } from "@/components/common/StatCard";
import { EmptyState, QueryState } from "@/components/common/States";
import { StatusBadge, TONE_CLASS } from "@/components/common/StatusBadge";
import { ACTIVITY_ICON } from "@/components/leads/activityMeta";
import { pageHead } from "@/components/layout/pageHead";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useLeads, useRecentActivities } from "@/hooks/useLeads";
import { useOverview, useTeam } from "@/hooks/useWorkspace";
import { cn } from "@/lib/utils";
import type { Lead } from "@/types/lead";
import { formatINR, formatNumber, relativeTime } from "@/utils/formatters";
import { LEAD_STATUS, PROPERTY_TYPE } from "@/utils/labels";

export const Route = createFileRoute("/_authenticated/dashboard")({
  validateSearch: stringSearch(["range"] as const),
  head: () => pageHead("Overview", "Leads, calls, follow-ups and site visits for your real estate business."),
  component: DashboardPage,
});

function greeting(): string {
  const hour = new Date().getHours();
  return hour < 12 ? "Good Morning" : hour < 17 ? "Good Afternoon" : "Good Evening";
}

function DashboardPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const go = useNavigate();
  const range = parseRange(search.range);
  const { user } = useAuth();
  const overview = useOverview(range);
  const leads = useLeads();
  const team = useTeam();
  const activities = useRecentActivities(8);
  const memberName = (id: string | null) => team.data?.find((m) => m.id === id)?.name ?? "Unassigned";

  const columns: Column<Lead>[] = [
    { key: "id", header: "Lead ID", cell: (l) => <span className="font-medium tabular text-muted-foreground">{l.id}</span> },
    { key: "name", header: "Customer Name", cell: (l) => <span className="font-medium">{l.name}</span> },
    { key: "phone", header: "Phone", cell: (l) => <span className="tabular">{l.phone}</span> },
    { key: "location", header: "Location", cell: (l) => l.location || "—" },
    { key: "budget", header: "Budget", cell: (l) => <span className="tabular">{formatINR(l.budget)}</span> },
    { key: "type", header: "Property Type", cell: (l) => (l.propertyType ? PROPERTY_TYPE[l.propertyType].label : "Not specified") },
    { key: "score", header: "Lead Score", cell: (l) => <ScoreBadge score={l.score} /> },
    { key: "status", header: "Status", cell: (l) => <StatusBadge tone={LEAD_STATUS[l.status].tone} dot>{LEAD_STATUS[l.status].label}</StatusBadge> },
    { key: "assigned", header: "Assigned Executive", cell: (l) => memberName(l.assignedToId) },
    { key: "activity", header: "Last Activity", cell: (l) => <span className="text-muted-foreground">{relativeTime(l.lastActivityAt)}</span> },
  ];

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${user?.fullName.split(" ")[0] ?? "Admin"}.`}
        subtitle="Here is what's happening with your real estate business today."
        actions={<DateRangeTabs value={range} onChange={(r) => void navigate({ search: (prev) => ({ ...prev, range: r }), replace: true })} />}
      />

      <QueryState query={overview} rows={8}>
        {(data) => (
          <>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
              <StatCard label="Total Leads" value={formatNumber(data.kpis.totalLeads.value)} change={data.kpis.totalLeads.change} icon={Users} tone="primary" />
              <StatCard label="New Leads" value={formatNumber(data.kpis.newLeads.value)} change={data.kpis.newLeads.change} icon={UserPlus} tone="info" />
              <StatCard label="Qualified Leads" value={formatNumber(data.kpis.qualifiedLeads.value)} change={data.kpis.qualifiedLeads.change} icon={Target} tone="success" />
              <StatCard label="Calls Completed" value={formatNumber(data.kpis.callsCompleted.value)} change={data.kpis.callsCompleted.change} icon={PhoneCall} tone="primary" />
              <StatCard label="Follow-ups Pending" value={formatNumber(data.kpis.followUpsPending.value)} icon={ListChecks} tone="warning" hint="open right now" />
              <StatCard label="Site Visits Scheduled" value={formatNumber(data.kpis.siteVisitsScheduled.value)} icon={CalendarCheck} tone="success" hint="today and upcoming" />
            </div>

            <div className="grid gap-5 xl:grid-cols-3">
              <Section title="Lead Generation Analytics" description="Leads created in the period, and how many of them are now qualified or converted" className="xl:col-span-2">
                <TrendChart
                  data={data.leadSeries}
                  xKey="date"
                  series={[
                    { key: "leads", label: "Leads generated" },
                    { key: "qualified", label: "Qualified leads", color: "var(--chart-5)" },
                    { key: "converted", label: "Converted leads", color: "var(--chart-3)" },
                  ]}
                />
              </Section>
              <Section title="Lead Source Distribution">
                <DonutChart data={data.sourceDistribution} nameKey="source" valueKey="value" />
              </Section>
            </div>

            <div className="grid gap-5 xl:grid-cols-3">
              <Section title="Sales Funnel" description="Leads created in the period by the furthest stage reached">
                <FunnelBars data={data.funnel} />
              </Section>

              <Section title={data.ai ? "Calling performance" : "Calling and AI call analysis"} className="xl:col-span-2" action={data.ai ? <AiBadge>AI CRM</AiBadge> : undefined}>
                {data.ai ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
                      <Mini icon={PhoneCall} label="Human calls completed" value={data.human.humanCalls} />
                      <Mini icon={Bot} label="AI calls made" value={data.ai.aiCalls} ai />
                      <Mini icon={CheckCircle2} label="AI calls connected" value={data.ai.aiConnected} ai />
                      <Mini icon={Target} label="AI leads qualified" value={data.ai.aiQualified} ai />
                      <Mini icon={Sparkles} label="AI conversion rate" value={`${data.ai.aiConversionRate}%`} ai />
                    </div>
                    <TrendChart data={data.ai.series} xKey="date" variant="bar" className="h-48" series={[{ key: "calls", label: "AI calls", color: "var(--chart-5)" }, { key: "connected", label: "Connected", color: "var(--chart-3)" }]} />
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
                    <Mini icon={PhoneCall} label="Human calls completed" value={data.human.humanCalls} />
                    <Mini icon={Sparkles} label="AI analysed calls" value={data.human.aiAnalysedCalls} ai />
                    <Mini icon={FileText} label="AI-generated summaries" value={data.human.aiSummaries} ai />
                    <Mini icon={Target} label="Lead details extracted" value={data.human.fieldsExtracted} ai />
                    <Mini icon={UsersRound} label="Executives active" value={data.human.activeExecutives} />
                  </div>
                )}
              </Section>
            </div>
          </>
        )}
      </QueryState>

      <div className="grid gap-5 xl:grid-cols-3">
        <Section title="Recent Leads" flush className="xl:col-span-2" action={<Button asChild variant="outline" size="sm"><Link to="/leads">View all</Link></Button>}>
          <QueryState query={leads}>
            {(rows) => (
              <DataTable
                columns={columns}
                rows={[...rows].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 8)}
                rowKey={(l) => l.id}
                rowLabel={(l) => `Open lead ${l.name}`}
                onRowClick={(l) => void go({ to: "/leads/$leadId", params: { leadId: l.id } })}
                pageSize={8}
                minWidth="min-w-[1100px]"
                emptyTitle="No leads yet"
                emptyDescription="New enquiries will appear here."
              />
            )}
          </QueryState>
        </Section>

        <Section title="Recent Activities" flush>
          <QueryState query={activities}>
            {(rows) =>
              rows.length === 0 ? (
                <EmptyState title="No recent activity" />
              ) : (
                <ul className="divide-y">
                  {rows.map((a) => {
                    const meta = ACTIVITY_ICON[a.type];
                    return (
                      <li key={a.id}>
                        <Link to="/leads/$leadId" params={{ leadId: a.leadId }} className="flex gap-3 px-4 py-3 hover:bg-accent/60 focus-visible:bg-accent focus-visible:outline-hidden">
                          <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-full border", TONE_CLASS[meta.tone])}><meta.icon className="size-4" aria-hidden /></span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium">{a.leadName}</span>
                            <span className="block text-xs text-muted-foreground">{a.description}</span>
                          </span>
                          <span className="shrink-0 text-xs text-muted-foreground">{relativeTime(a.createdAt)}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )
            }
          </QueryState>
        </Section>
      </div>
    </>
  );
}

function Mini({ icon: Icon, label, value, ai }: { icon: LucideIcon; label: string; value: number | string; ai?: boolean }) {
  return (
    <div className={cn("rounded-lg border p-3", ai && "border-ai/15 bg-ai-soft/40")}>
      <Icon className={cn("size-4", ai ? "text-ai" : "text-primary")} aria-hidden />
      <p className="mt-2 text-xl font-semibold tabular">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
