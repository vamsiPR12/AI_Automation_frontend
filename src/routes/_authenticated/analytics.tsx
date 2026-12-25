import { createFileRoute } from "@tanstack/react-router";
import { DonutChart, TrendChart } from "@/components/analytics/Charts";
import { FeatureGate, UpgradePrompt } from "@/components/common/FeatureGate";
import { AiBadge, DateRangeTabs, parseRange } from "@/components/common/Misc";
import { PageHeader } from "@/components/common/PageHeader";
import { stringSearch } from "@/components/common/search";
import { Section } from "@/components/common/Section";
import { StatCard } from "@/components/common/StatCard";
import { QueryState } from "@/components/common/States";
import { pageHead } from "@/components/layout/pageHead";
import { useReports } from "@/hooks/useWorkspace";
import { formatDuration, formatINR, formatPercent } from "@/utils/formatters";

export const Route = createFileRoute("/_authenticated/analytics")({
  validateSearch: stringSearch(["range"] as const),
  head: () => pageHead("Analytics", "Sales, calling, AI call analysis and AI telecalling reports."),
  component: AnalyticsPage,
});

function AnalyticsPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const range = parseRange(search.range);
  const reports = useReports(range);
  return (
    <>
      <PageHeader title="Analytics and Reports" subtitle="How your sales pipeline and calls are performing." actions={<DateRangeTabs value={range} onChange={(r) => void navigate({ search: { range: r }, replace: true })} />} />
      <QueryState query={reports} rows={10}>
        {(d) => (
          <>
            <h2 className="text-sm font-semibold">Sales analytics</h2>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
              <StatCard label="Total Leads" value={d.sales.totalLeads} />
              <StatCard label="Qualified Leads" value={d.sales.qualifiedLeads} />
              <StatCard label="Converted Leads" value={d.sales.convertedLeads} />
              <StatCard label="Conversion Rate" value={formatPercent(d.sales.conversionRate, 1)} />
              <StatCard label="Revenue Pipeline" value={formatINR(d.sales.revenuePipeline)} hint="budgets of open qualified leads" />
            </div>
            <div className="grid gap-5 xl:grid-cols-3">
              <Section title="Leads over time" className="xl:col-span-2"><TrendChart data={d.sales.series} xKey="date" series={[{ key: "leads", label: "Leads" }, { key: "qualified", label: "Qualified", color: "var(--chart-5)" }, { key: "converted", label: "Converted", color: "var(--chart-3)" }]} /></Section>
              <Section title="Leads by status"><DonutChart data={d.sales.byStatus.filter((s) => s.value > 0)} nameKey="status" valueKey="value" /></Section>
            </div>

            <h2 className="pt-2 text-sm font-semibold">Human calling analytics</h2>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <StatCard label="Total Calls" value={d.humanCalling.totalCalls} />
              <StatCard label="Answer Rate" value={formatPercent(d.humanCalling.answerRate)} />
              <StatCard label="Average Call Duration" value={formatDuration(d.humanCalling.avgDurationSec)} />
              <StatCard label="Follow-up Completion" value={formatPercent(d.humanCalling.followUpCompletion)} />
            </div>
            <div className="grid gap-5 xl:grid-cols-2">
              <Section title="Calls over time"><TrendChart variant="line" data={d.humanCalling.series} xKey="date" series={[{ key: "calls", label: "Calls made" }, { key: "answered", label: "Answered", color: "var(--chart-3)" }]} /></Section>
              <Section title="Calls Per Executive"><TrendChart variant="bar" data={d.humanCalling.perExecutive} xKey="name" series={[{ key: "calls", label: "Calls completed" }, { key: "qualified", label: "Qualified leads", color: "var(--chart-5)" }]} /></Section>
            </div>

            <h2 className="flex items-center gap-2 pt-2 text-sm font-semibold">AI call analysis <AiBadge /></h2>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
              <StatCard label="Calls Analysed" value={d.analysis.callsAnalysed} tone="ai" />
              <StatCard label="Transcription Minutes" value={d.analysis.transcriptionMinutes} tone="ai" />
              <StatCard label="Lead Information Extracted" value={d.analysis.fieldsExtracted} tone="ai" hint="fields" />
              <StatCard label="Average Processing Time" value={`${d.analysis.avgProcessingSec}s`} tone="ai" />
              <StatCard label="Analysis Success Rate" value={formatPercent(d.analysis.successRate)} tone="ai" />
            </div>
            <Section title="Analyses over time"><TrendChart variant="bar" stacked data={d.analysis.series} xKey="date" series={[{ key: "analysed", label: "Analysed", color: "var(--chart-5)" }, { key: "failed", label: "Failed", color: "var(--chart-6)" }]} /></Section>

            <h2 className="flex items-center gap-2 pt-2 text-sm font-semibold">Autonomous AI analytics <AiBadge>AI CRM</AiBadge></h2>
            <FeatureGate feature="aiTelecallingEnabled" fallback={<UpgradePrompt compact />}>
              {d.autonomous && (
                <>
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                    <StatCard label="AI Calls Initiated" value={d.autonomous.initiated} tone="ai" />
                    <StatCard label="AI Calls Connected" value={d.autonomous.connected} tone="ai" />
                    <StatCard label="AI Calls Completed" value={d.autonomous.completed} tone="ai" />
                    <StatCard label="AI Qualified Leads" value={d.autonomous.qualified} tone="ai" />
                  </div>
                  <div className="grid gap-5 xl:grid-cols-2">
                    <Section title="AI calls over time"><TrendChart data={d.autonomous.series} xKey="date" series={[{ key: "initiated", label: "Initiated", color: "var(--chart-5)" }, { key: "connected", label: "Connected", color: "var(--chart-2)" }, { key: "qualified", label: "Qualified", color: "var(--chart-3)" }]} /></Section>
                    <Section title="AI Campaign Performance"><TrendChart variant="bar" data={d.autonomous.campaigns.map((c) => ({ ...c, name: c.name.length > 18 ? `${c.name.slice(0, 17)}…` : c.name }))} xKey="name" series={[{ key: "calls", label: "Calls", color: "var(--chart-5)" }, { key: "connected", label: "Connected", color: "var(--chart-2)" }, { key: "qualified", label: "Qualified", color: "var(--chart-3)" }]} /></Section>
                  </div>
                </>
              )}
            </FeatureGate>
          </>
        )}
      </QueryState>
    </>
  );
}
