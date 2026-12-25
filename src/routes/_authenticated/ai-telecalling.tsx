import { createFileRoute } from "@tanstack/react-router";
import { Bot, CheckCircle2, Clock, Pause, Phone, PhoneCall, Play, Plus, Square, Target, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { z } from "zod";
import { TranscriptView } from "@/components/calling/CallAnalysis";
import { DataTable, type Column } from "@/components/common/DataTable";
import { FeatureGate } from "@/components/common/FeatureGate";
import { DateField, Field, SelectField } from "@/components/common/Fields";
import { FormDialog } from "@/components/common/FormDialog";
import { AiBadge, ConfirmDialog, DemoTag } from "@/components/common/Misc";
import { PageHeader } from "@/components/common/PageHeader";
import { stringSearch } from "@/components/common/search";
import { Section } from "@/components/common/Section";
import { StatCard } from "@/components/common/StatCard";
import { EmptyState, QueryState } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { pageHead } from "@/components/layout/pageHead";
import { AgentConfigForm } from "@/components/telecalling/AgentConfigForm";
import { AgentTestChat } from "@/components/telecalling/AgentTestChat";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { useAgentConfig, useAgentOverview, useCampaignAction, useCampaigns, useCreateCampaign, useLiveCalls } from "@/hooks/useWorkspace";
import { cn } from "@/lib/utils";
import type { Campaign, CampaignAction, CampaignPriority, LiveCall } from "@/types/agent";
import { formatDate, formatDuration, todayISO } from "@/utils/formatters";
import { CAMPAIGN_STATUS, LEAD_PRIORITY, toOptions } from "@/utils/labels";
import { requiredText, validate } from "@/utils/validation";

export const Route = createFileRoute("/_authenticated/ai-telecalling")({
  validateSearch: stringSearch(["tab"] as const),
  head: () => pageHead("AI Telecalling", "Configure your AI calling agent, run outbound campaigns and monitor live AI calls."),
  component: () => (
    <FeatureGate feature="aiTelecallingEnabled">
      <AiTelecallingPage />
    </FeatureGate>
  ),
});

const TABS = ["overview", "campaigns", "agent", "monitoring"] as const;
type Tab = (typeof TABS)[number];

const CAN: Record<CampaignAction, Campaign["status"][]> = {
  start: ["draft", "scheduled", "paused"],
  pause: ["running"],
  stop: ["running", "paused"],
};
const ACTION_COPY: Record<CampaignAction, { label: string; title: string; body: string }> = {
  start: { label: "Start Campaign", title: "Start this campaign?", body: "The AI agent will begin calling the leads in this campaign during its calling schedule." },
  pause: { label: "Pause Campaign", title: "Pause this campaign?", body: "No new calls will be placed. Calls already in progress will finish." },
  stop: { label: "Stop Campaign", title: "Stop this campaign?", body: "The campaign will be marked completed and cannot be resumed." },
};

function AiTelecallingPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { mode } = useAuth();
  const tab: Tab = TABS.find((t) => t === search.tab) ?? "overview";
  const overview = useAgentOverview();
  const campaigns = useCampaigns();
  const config = useAgentConfig();
  const action = useCampaignAction();
  const [selected, setSelected] = useState("");
  const [confirm, setConfirm] = useState<{ campaign: Campaign; action: CampaignAction } | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    if (!selected && campaigns.data?.[0]) setSelected(campaigns.data.find((c) => c.status === "running")?.id ?? campaigns.data[0].id);
  }, [campaigns.data, selected]);
  const current = campaigns.data?.find((c) => c.id === selected);

  const columns: Column<Campaign>[] = [
    { key: "name", header: "Campaign", sortValue: (c) => c.name, cell: (c) => <div><p className="font-medium">{c.name}</p><p className="text-xs text-muted-foreground">{c.id} · {c.callingPurpose}</p></div> },
    { key: "group", header: "Target Lead Group", cell: (c) => c.targetLeadGroup },
    { key: "status", header: "Status", cell: (c) => <StatusBadge tone={CAMPAIGN_STATUS[c.status].tone} dot>{CAMPAIGN_STATUS[c.status].label}</StatusBadge> },
    { key: "priority", header: "Priority", cell: (c) => <span className="capitalize">{c.priority}</span> },
    { key: "schedule", header: "Calling Schedule", sortValue: (c) => c.scheduleStart, cell: (c) => <span className="tabular">{formatDate(c.scheduleStart)} · {c.scheduleWindow}</span> },
    {
      key: "progress", header: "Progress", cell: (c) => (
        <div className="w-36">
          <Progress value={c.totalLeads ? Math.round((c.callsMade / c.totalLeads) * 100) : 0} className="h-1.5" aria-label={`${c.callsMade} of ${c.totalLeads} leads called`} />
          <p className="mt-1 text-xs tabular text-muted-foreground">{c.callsMade}/{c.totalLeads} called · {c.qualified} qualified</p>
        </div>
      ),
    },
    {
      key: "actions", header: "Actions", align: "right", cell: (c) => (
        <div className="flex justify-end gap-1">
          {(["start", "pause", "stop"] as const).filter((a) => CAN[a].includes(c.status)).map((a) => (
            <Button key={a} size="icon-sm" variant="outline" aria-label={`${ACTION_COPY[a].label}: ${c.name}`} onClick={() => setConfirm({ campaign: c, action: a })}>
              {a === "start" ? <Play /> : a === "pause" ? <Pause /> : <Square />}
            </Button>
          ))}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="AI Telecalling"
        subtitle="Your AI agent calls customers, qualifies leads and updates the CRM."
        badge={<AiBadge>AI CRM</AiBadge>}
        actions={<Button onClick={() => setCreateOpen(true)}><Plus /> New Campaign</Button>}
      />

      <Tabs value={tab} onValueChange={(v) => void navigate({ search: { tab: v === "overview" ? undefined : v }, replace: true })}>
        <TabsList className="h-auto flex-wrap justify-start">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="campaigns">Campaigns</TabsTrigger>
          <TabsTrigger value="agent">Agent Configuration</TabsTrigger>
          <TabsTrigger value="monitoring">Live Monitoring</TabsTrigger>
        </TabsList>
      </Tabs>

      {tab === "overview" && (
        <>
          <QueryState query={overview} rows={3}>
            {(o) => (
              <>
                <Section>
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                      <span className="flex size-12 items-center justify-center rounded-xl bg-ai-soft text-ai"><Bot className="size-6" aria-hidden /></span>
                      <div>
                        <p className="text-xs text-muted-foreground">Agent Name</p>
                        <p className="text-lg font-semibold">{o.agentName}</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-x-8 gap-y-1 text-sm">
                      <div><p className="text-xs text-muted-foreground">Agent Status</p><StatusBadge tone={o.status === "active" ? "success" : o.status === "paused" ? "warning" : "neutral"} dot><span className="capitalize">{o.status}</span></StatusBadge></div>
                      <div><p className="text-xs text-muted-foreground">Availability</p><p className="font-medium">{o.availability}</p></div>
                    </div>
                  </div>
                </Section>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
                  <StatCard label="Calls Today" value={o.callsToday} icon={Phone} tone="ai" />
                  <StatCard label="Successful Calls" value={o.successfulCalls} icon={CheckCircle2} tone="success" />
                  <StatCard label="Failed Calls" value={o.failedCalls} icon={XCircle} tone="danger" />
                  <StatCard label="Qualified Leads" value={o.qualifiedLeads} icon={Target} tone="primary" />
                  <StatCard label="Average Call Duration" value={formatDuration(o.avgCallDurationSec)} icon={Clock} tone="info" />
                </div>
              </>
            )}
          </QueryState>

          <Section title="Agent control panel" description="Campaign actions are sent to the backend, which runs the calls.">
            <QueryState query={campaigns} rows={2} className="p-0">
              {(list) =>
                list.length === 0 ? (
                  <EmptyState title="No campaigns yet" description="Create a campaign to put the AI agent to work." action={<Button onClick={() => setCreateOpen(true)}><Plus /> New Campaign</Button>} className="py-6" />
                ) : (
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
                    <div className="min-w-0 flex-1">
                      <p className="mb-1.5 text-sm font-medium">Campaign</p>
                      <SelectField aria-label="Campaign" value={selected} onChange={setSelected} options={list.map((c) => ({ value: c.id, label: `${c.name} · ${CAMPAIGN_STATUS[c.status].label}` }))} />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button className="bg-success text-primary-foreground hover:bg-success/90" disabled={!current || !CAN.start.includes(current.status)} onClick={() => current && setConfirm({ campaign: current, action: "start" })}><Play /> Start Campaign</Button>
                      <Button variant="outline" disabled={!current || !CAN.pause.includes(current.status)} onClick={() => current && setConfirm({ campaign: current, action: "pause" })}><Pause /> Pause Campaign</Button>
                      <Button variant="destructive" disabled={!current || !CAN.stop.includes(current.status)} onClick={() => current && setConfirm({ campaign: current, action: "stop" })}><Square /> Stop Campaign</Button>
                    </div>
                  </div>
                )
              }
            </QueryState>
            {mode === "demo" && <p className="mt-3 text-xs text-muted-foreground">Demo mode: campaign actions only change the status shown here. No calls are placed.</p>}
          </Section>
        </>
      )}

      {tab === "campaigns" && (
        <Section flush>
          <QueryState query={campaigns}>
            {(list) => <DataTable columns={columns} rows={list} rowKey={(c) => c.id} minWidth="min-w-[1100px]" emptyTitle="No campaigns yet" emptyDescription="Create your first outbound calling campaign." />}
          </QueryState>
        </Section>
      )}

      {tab === "agent" && (
        <div className="grid gap-5 2xl:grid-cols-[minmax(0,1fr)_26rem]">
          <QueryState query={config} rows={8}>{(c) => <AgentConfigForm config={c} />}</QueryState>
          <Section title="Test conversation" description="Sends messages to your backend's agent endpoint" className="h-fit 2xl:sticky 2xl:top-20">
            <AgentTestChat />
          </Section>
        </div>
      )}

      {tab === "monitoring" && <LiveMonitoring />}

      <CampaignDialog open={createOpen} onOpenChange={setCreateOpen} agentName={config.data?.agentName ?? overview.data?.agentName ?? "AI Agent"} />
      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(o) => !o && setConfirm(null)}
        title={confirm ? ACTION_COPY[confirm.action].title : ""}
        description={confirm ? <><p className="font-medium text-foreground">{confirm.campaign.name}</p><p className="mt-1">{ACTION_COPY[confirm.action].body}</p></> : null}
        confirmLabel={confirm ? ACTION_COPY[confirm.action].label : "Confirm"}
        destructive={confirm?.action === "stop"}
        onConfirm={() => confirm && action.mutate({ id: confirm.campaign.id, action: confirm.action }, { onSettled: () => setConfirm(null) })}
      />
    </>
  );
}

function LiveMonitoring() {
  const { mode } = useAuth();
  const live = useLiveCalls();
  const [selected, setSelected] = useState<string | null>(null);
  return (
    <QueryState query={live}>
      {(calls) => {
        const current: LiveCall | undefined = calls.find((c) => c.id === selected) ?? calls[0];
        if (!current) return <Section><EmptyState icon={PhoneCall} title="No AI calls in progress" description="Calls appear here while a campaign is running." /></Section>;
        return (
          <div className="grid gap-5 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
            <Section title="Active AI calls" flush action={mode === "demo" ? <DemoTag>Sample, not live</DemoTag> : <StatusBadge tone="success" dot>Live</StatusBadge>}>
              <ul className="divide-y">
                {calls.map((c) => (
                  <li key={c.id}>
                    <button type="button" aria-current={c.id === current.id} onClick={() => setSelected(c.id)} className={cn("w-full px-4 py-3 text-left hover:bg-accent/60 focus-visible:bg-accent focus-visible:outline-hidden", c.id === current.id && "bg-ai-soft/60")}>
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-medium">{c.customerName}</span>
                        <StatusBadge tone={c.connectionStatus === "connected" ? "success" : "info"} dot><span className="capitalize">{c.connectionStatus.replace("_", " ")}</span></StatusBadge>
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-muted-foreground">{c.campaignName}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </Section>
            <Section title={current.customerName} description={`${current.phone} · ${current.campaignName}`} action={mode === "demo" ? <DemoTag>Sample, not live</DemoTag> : undefined}>
              <dl className="grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
                <div><dt className="text-xs text-muted-foreground">Call Duration</dt><dd className="font-semibold tabular">{formatDuration(current.durationSec)}</dd></div>
                <div><dt className="text-xs text-muted-foreground">Connection Status</dt><dd className="font-semibold capitalize">{current.connectionStatus.replace("_", " ")}</dd></div>
                <div><dt className="text-xs text-muted-foreground">Conversation Stage</dt><dd className="font-semibold">{current.stage}</dd></div>
                <div><dt className="text-xs text-muted-foreground">AI Agent Status</dt><dd className="font-semibold capitalize">{current.agentStatus}</dd></div>
              </dl>
              <div className="my-4 flex h-14 items-center justify-center gap-1 rounded-lg bg-ai-soft/60" aria-hidden>
                {Array.from({ length: 36 }, (_, i) => (
                  <span key={i} className={cn("w-1 rounded-full bg-ai", current.connectionStatus === "connected" && "eq-bar")} style={{ height: `${20 + ((i * 37) % 60)}%`, animationDelay: `${(i % 9) * 0.12}s` }} />
                ))}
              </div>
              <h3 className="mb-3 text-sm font-semibold">Conversation transcript</h3>
              {current.transcript.length === 0 ? <EmptyState title="Waiting for the customer to answer" className="py-6" /> : <TranscriptView messages={current.transcript} />}
            </Section>
          </div>
        );
      }}
    </QueryState>
  );
}

const campaignSchema = z.object({
  name: requiredText("Campaign name"),
  description: z.string().trim().max(500),
  targetLeadGroup: requiredText("Target lead group"),
  callingPurpose: requiredText("Calling purpose"),
  maxAttempts: z.number().int().min(1, "Between 1 and 10").max(10, "Between 1 and 10"),
  scheduleStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a start date"),
  scheduleWindow: requiredText("Calling hours", 40),
});

const LEAD_GROUPS = ["New leads from property portals", "New website enquiries", "Warm leads", "Cold leads – no activity 60+ days", "Leads with a visit tomorrow"];
const PURPOSES = ["Lead qualification", "Promotional outreach", "Visit confirmation", "Re-engagement", "Follow-up"];

function CampaignDialog({ open, onOpenChange, agentName }: { open: boolean; onOpenChange: (o: boolean) => void; agentName: string }) {
  const init = () => ({ name: "", description: "", targetLeadGroup: "", callingPurpose: "", maxAttempts: 3, scheduleStart: todayISO(), scheduleWindow: "10:00 – 19:00", priority: "medium" as CampaignPriority });
  const [form, setForm] = useState(init);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const create = useCreateCampaign();
  useEffect(() => {
    if (open) {
      setForm(init());
      setErrors({});
    }
  }, [open]);

  const submit = () => {
    const result = validate(campaignSchema, form);
    if (!result.ok) return setErrors(result.errors);
    setErrors({});
    create.mutate({ ...result.data, priority: form.priority, agentName }, { onSuccess: () => onOpenChange(false) });
  };

  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title="New calling campaign" description="The campaign is created as a draft or scheduled. Start it from the control panel." submitLabel="Create campaign" pending={create.isPending} onSubmit={submit} wide>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Campaign Name" error={errors["name"]} required className="sm:col-span-2">{(p) => <Input {...p} value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />}</Field>
        <Field label="Campaign Description" error={errors["description"]} className="sm:col-span-2">{(p) => <Textarea {...p} rows={2} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />}</Field>
        <Field label="Target Lead Group" error={errors["targetLeadGroup"]} required>{(p) => <SelectField {...p} value={form.targetLeadGroup} onChange={(v) => setForm((f) => ({ ...f, targetLeadGroup: v }))} options={LEAD_GROUPS.map((g) => ({ value: g, label: g }))} />}</Field>
        <Field label="Calling Purpose" error={errors["callingPurpose"]} required>{(p) => <SelectField {...p} value={form.callingPurpose} onChange={(v) => setForm((f) => ({ ...f, callingPurpose: v }))} options={PURPOSES.map((g) => ({ value: g, label: g }))} />}</Field>
        <Field label="AI Agent">{(p) => <Input {...p} readOnly value={agentName} />}</Field>
        <Field label="Maximum Call Attempts" error={errors["maxAttempts"]} required>{(p) => <Input {...p} type="number" min={1} max={10} value={form.maxAttempts} onChange={(e) => setForm((f) => ({ ...f, maxAttempts: Number(e.target.value) }))} />}</Field>
        <Field label="Start Date" error={errors["scheduleStart"]} required>{(p) => <DateField {...p} value={form.scheduleStart} onChange={(v) => setForm((f) => ({ ...f, scheduleStart: v }))} />}</Field>
        <Field label="Calling Hours" error={errors["scheduleWindow"]} required>{(p) => <Input {...p} value={form.scheduleWindow} onChange={(e) => setForm((f) => ({ ...f, scheduleWindow: e.target.value }))} />}</Field>
        <Field label="Campaign Priority" className="sm:col-span-2">{(p) => <SelectField {...p} value={form.priority} onChange={(v) => setForm((f) => ({ ...f, priority: v }))} options={toOptions(LEAD_PRIORITY)} />}</Field>
      </div>
    </FormDialog>
  );
}
