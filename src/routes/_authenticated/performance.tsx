import { createFileRoute } from "@tanstack/react-router";
import { TrendChart } from "@/components/analytics/Charts";
import { UserAvatar } from "@/components/common/Misc";
import { PageHeader } from "@/components/common/PageHeader";
import { Section } from "@/components/common/Section";
import { QueryState } from "@/components/common/States";
import { pageHead } from "@/components/layout/pageHead";
import { Progress } from "@/components/ui/progress";
import { useTeam } from "@/hooks/useWorkspace";
import { TEAM_ROLE } from "@/utils/labels";

export const Route = createFileRoute("/_authenticated/performance")({
  head: () => pageHead("Performance", "How each team member is doing on leads, calls and conversions."),
  component: PerformancePage,
});

function PerformancePage() {
  const team = useTeam();
  return (
    <>
      <PageHeader title="Performance" subtitle="Leads, calls and conversions per team member." />
      <QueryState query={team} rows={6}>
        {(members) => {
          const ranked = [...members].filter((m) => m.assignedLeads > 0 || m.callsCompleted > 0).sort((a, b) => b.performance - a.performance);
          return (
            <div className="grid gap-5 xl:grid-cols-2">
              <Section title="Leads and conversions by executive">
                <TrendChart variant="bar" xKey="name" data={ranked.map((m) => ({ name: m.name.split(" ")[0], assigned: m.assignedLeads, qualified: m.qualifiedLeads, converted: m.convertedLeads }))} series={[{ key: "assigned", label: "Assigned leads" }, { key: "qualified", label: "Qualified", color: "var(--chart-5)" }, { key: "converted", label: "Converted", color: "var(--chart-3)" }]} />
              </Section>
              <Section title="Leaderboard" flush>
                <ol className="divide-y">
                  {ranked.map((m, i) => (
                    <li key={m.id} className="flex items-center gap-3 px-4 py-3">
                      <span className="w-5 text-sm font-semibold tabular text-muted-foreground">{i + 1}</span>
                      <UserAvatar name={m.name} size="sm" />
                      <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{m.name}</span><span className="block text-xs text-muted-foreground">{TEAM_ROLE[m.role].label} · {m.callsCompleted} calls · {m.convertedLeads} converted</span></span>
                      <span className="flex w-32 items-center gap-2"><Progress value={m.performance} className="h-1.5" aria-label={`Performance ${m.performance}%`} /><span className="text-xs font-medium tabular">{m.performance}</span></span>
                    </li>
                  ))}
                </ol>
              </Section>
            </div>
          );
        }}
      </QueryState>
    </>
  );
}
