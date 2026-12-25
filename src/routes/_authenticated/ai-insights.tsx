import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, CheckCircle2, Clock, Hourglass, Sparkles } from "lucide-react";
import { ExtractionReview } from "@/components/calling/CallAnalysis";
import { FeatureGate, UpgradePrompt } from "@/components/common/FeatureGate";
import { SelectField } from "@/components/common/Fields";
import { AiBadge } from "@/components/common/Misc";
import { PageHeader } from "@/components/common/PageHeader";
import { stringSearch } from "@/components/common/search";
import { Section } from "@/components/common/Section";
import { StatCard } from "@/components/common/StatCard";
import { EmptyState, QueryState } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { pageHead } from "@/components/layout/pageHead";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAiSettings, useAnalysisStats, useCalls, useUpdateAiSettings } from "@/hooks/useCalls";
import type { Call, ExtractableField, UpdateMode } from "@/types/call";
import { formatDateTime } from "@/utils/formatters";
import { ANALYSIS_STATUS, EXTRACTABLE_FIELD } from "@/utils/labels";

export const Route = createFileRoute("/_authenticated/ai-insights")({
  validateSearch: stringSearch(["tab"] as const),
  head: () => pageHead("AI Insights", "AI call intelligence: summaries, extracted lead information and CRM updates awaiting approval."),
  component: () => (
    <FeatureGate feature="aiCallAnalysisEnabled" fallback={<UpgradePrompt title="AI Call Intelligence is not included" description="Your current subscription does not include AI call analysis." points={[]} />}>
      <AiInsightsPage />
    </FeatureGate>
  ),
});

const MODES: { value: UpdateMode; label: string }[] = [
  { value: "approval", label: "Require human approval" },
  { value: "auto", label: "Update automatically" },
];

function AiInsightsPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const tab = search.tab === "recent" || search.tab === "rules" ? search.tab : "review";
  const stats = useAnalysisStats();
  const calls = useCalls();
  const settings = useAiSettings();
  const save = useUpdateAiSettings();

  const analysed = (calls.data ?? []).filter((c) => c.analysisStatus !== "not_started");
  const needsReview = analysed.filter((c) => c.extraction?.some((f) => f.status === "pending" || f.status === "auto_applied"));

  return (
    <>
      <PageHeader
        title="AI Insights"
        subtitle="AI analyses recorded sales calls, summarises them and suggests updates to your leads."
        badge={<AiBadge>AI Call Intelligence</AiBadge>}
      />

      <QueryState query={stats} rows={2}>
        {(s) => (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
            <StatCard label="Total Calls Analysed" value={s.totalAnalysed} icon={Sparkles} tone="ai" />
            <StatCard label="Successful Analyses" value={s.successful} icon={CheckCircle2} tone="success" />
            <StatCard label="Pending Analyses" value={s.pending} icon={Hourglass} tone="warning" />
            <StatCard label="Failed Analyses" value={s.failed} icon={AlertTriangle} tone="danger" />
            <StatCard label="Average Processing Time" value={`${s.avgProcessingSec}s`} icon={Clock} tone="info" />
          </div>
        )}
      </QueryState>

      <Section title="How call analysis works" className="border-ai/20">
        <ol className="grid gap-2 text-xs text-muted-foreground sm:grid-cols-3 lg:grid-cols-5">
          {["A sales representative completes a call", "The backend receives the recording", "Audio is transcribed", "AI extracts customer information and writes a summary", "The lead is updated, or the change waits for your approval"].map((step, i) => (
            <li key={step} className="rounded-lg border bg-muted/40 p-2.5"><span className="mb-1 flex size-5 items-center justify-center rounded-full bg-ai text-[11px] font-semibold text-ai-foreground">{i + 1}</span>{step}</li>
          ))}
        </ol>
      </Section>

      <Tabs value={tab} onValueChange={(v) => void navigate({ search: { tab: v === "review" ? undefined : v }, replace: true })}>
        <TabsList>
          <TabsTrigger value="review">CRM updates to review{needsReview.length > 0 && <span className="ml-1.5 rounded-full bg-ai px-1.5 text-[11px] text-ai-foreground">{needsReview.length}</span>}</TabsTrigger>
          <TabsTrigger value="recent">Recent analyses</TabsTrigger>
          <TabsTrigger value="rules">Update rules</TabsTrigger>
        </TabsList>
      </Tabs>

      {tab === "review" && (
        <QueryState query={calls}>
          {() =>
            needsReview.length === 0 ? (
              <Section><EmptyState icon={CheckCircle2} title="Nothing waiting for review" description="AI-extracted details that need approval or verification will appear here." /></Section>
            ) : (
              <div className="grid gap-5 xl:grid-cols-2">
                {needsReview.map((call) => (
                  <Section key={call.id} title={call.leadName} description={`${formatDateTime(call.startedAt)} · ${call.agentName}`} action={<Button asChild variant="outline" size="sm"><Link to="/leads/$leadId" params={{ leadId: call.leadId }}>Open lead</Link></Button>}>
                    <ExtractionReview call={{ ...call, extraction: reviewable(call) }} showSource />
                  </Section>
                ))}
              </div>
            )
          }
        </QueryState>
      )}

      {tab === "recent" && (
        <Section flush>
          <QueryState query={calls}>
            {() =>
              analysed.length === 0 ? (
                <EmptyState title="No analysed calls yet" />
              ) : (
                <ul className="divide-y">
                  {analysed.slice(0, 20).map((c) => (
                    <li key={c.id}>
                      <Link to="/call-history/$callId" params={{ callId: c.id }} className="grid gap-1 px-4 py-3 hover:bg-accent/60 focus-visible:bg-accent focus-visible:outline-hidden sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_auto] sm:items-center sm:gap-4">
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium">{c.leadName}</span>
                          <span className="block text-xs text-muted-foreground">{c.id} · {formatDateTime(c.startedAt)}</span>
                        </span>
                        <span className="line-clamp-2 text-sm text-muted-foreground">{c.summary?.summary ?? "No summary available"}</span>
                        <StatusBadge tone={ANALYSIS_STATUS[c.analysisStatus].tone}>{ANALYSIS_STATUS[c.analysisStatus].label}</StatusBadge>
                      </Link>
                    </li>
                  ))}
                </ul>
              )
            }
          </QueryState>
        </Section>
      )}

      {tab === "rules" && (
        <Section title="Automatic CRM updates" description="Choose, per field, whether an AI-extracted value is saved to the lead straight away or waits for a person to approve it. Auto-saved values are always marked unverified until someone confirms them.">
          <QueryState query={settings}>
            {(s) => (
              <ul className="divide-y">
                {(Object.keys(EXTRACTABLE_FIELD) as ExtractableField[]).map((field) => (
                  <li key={field} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <span className="text-sm font-medium">{EXTRACTABLE_FIELD[field]}</span>
                    <SelectField<UpdateMode>
                      aria-label={`Update rule for ${EXTRACTABLE_FIELD[field]}`}
                      className="sm:w-64"
                      value={s.autoUpdate[field]}
                      onChange={(v) => v !== s.autoUpdate[field] && save.mutate({ ...s, autoUpdate: { ...s.autoUpdate, [field]: v } })}
                      options={MODES}
                    />
                  </li>
                ))}
              </ul>
            )}
          </QueryState>
        </Section>
      )}
    </>
  );
}

function reviewable(call: Call) {
  return (call.extraction ?? []).filter((f) => f.status === "pending" || f.status === "auto_applied");
}
