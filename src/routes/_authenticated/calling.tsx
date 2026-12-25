import { createFileRoute, Link } from "@tanstack/react-router";
import { Bot, ExternalLink, FlaskConical, Mic, MicOff, Pause, Phone, PhoneOff, Play, Save, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { AnalysisPipeline, CallSummaryView, ConsentBadge, ExtractionReview, RecordingPlayer, TranscriptView } from "@/components/calling/CallAnalysis";
import { UpgradePrompt } from "@/components/common/FeatureGate";
import { SelectField } from "@/components/common/Fields";
import { ScoreBadge, UserAvatar } from "@/components/common/Misc";
import { PageHeader } from "@/components/common/PageHeader";
import { stringSearch } from "@/components/common/search";
import { DetailRow, Section } from "@/components/common/Section";
import { EmptyState, QueryState } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { pageHead } from "@/components/layout/pageHead";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { isCallActive, useCallControl, useCalls, useEndCall, useInitiateCall, useUpdateCallNotes, useUpdateConsent } from "@/hooks/useCalls";
import { useLeads } from "@/hooks/useLeads";
import { useSubscription } from "@/hooks/useSubscription";
import { useTeam } from "@/hooks/useWorkspace";
import { cn } from "@/lib/utils";
import type { Call, ConsentStatus } from "@/types/call";
import { formatDuration, formatINR } from "@/utils/formatters";
import { CALL_STATUS, CONSENT, LEAD_STATUS, PROPERTY_TYPE, toOptions } from "@/utils/labels";

export const Route = createFileRoute("/_authenticated/calling")({
  validateSearch: stringSearch(["lead"] as const),
  head: () => pageHead("Calling", "Call customers from the CRM and review the recording, transcript and AI analysis."),
  component: CallingPage,
});

function useLiveDuration(call: Call | undefined): number {
  const [now, setNow] = useState(() => Date.now());
  const ticking = Boolean(call && call.connectedAt && call.endedAt === null);
  useEffect(() => {
    if (!ticking) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [ticking]);
  if (!call) return 0;
  if (call.endedAt !== null || !call.connectedAt) return call.durationSec;
  return Math.max(0, Math.round((now - new Date(call.connectedAt).getTime()) / 1000));
}

function CallingPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { mode } = useAuth();
  const { can } = useSubscription();
  const leads = useLeads();
  const calls = useCalls();
  const team = useTeam();
  const initiate = useInitiateCall();
  const end = useEndCall();
  const control = useCallControl();
  const saveNotes = useUpdateCallNotes();
  const updateConsent = useUpdateConsent();
  const [query, setQuery] = useState("");
  const [sessionCallId, setSessionCallId] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [held, setHeld] = useState(false);
  const [notes, setNotes] = useState("");

  const activeCall = calls.data?.find(isCallActive);
  const leadId = activeCall?.leadId ?? search.lead;
  const lead = leads.data?.find((l) => l.id === leadId);
  const call = activeCall ?? calls.data?.find((c) => c.id === sessionCallId && c.leadId === leadId);
  const duration = useLiveDuration(call);
  const inCall = call ? call.status === "connected" || call.status === "in_progress" : false;
  const assignee = team.data?.find((m) => m.id === lead?.assignedToId);

  useEffect(() => {
    setNotes(call?.notes ?? "");
    setMuted(false);
    setHeld(false);
  }, [call?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const queue = useMemo(() => {
    const q = query.toLowerCase();
    return (leads.data ?? [])
      .filter((l) => !["converted", "lost"].includes(l.status))
      .filter((l) => !q || `${l.name} ${l.phone} ${l.id}`.toLowerCase().includes(q))
      .sort((a, b) => b.score - a.score);
  }, [leads.data, query]);

  const toggle = (kind: "mute" | "hold") => {
    if (!call) return;
    if (kind === "mute") {
      control.mutate({ id: call.id, action: muted ? "unmute" : "mute" }, { onSuccess: () => setMuted((m) => !m) });
    } else {
      control.mutate({ id: call.id, action: held ? "resume" : "hold" }, { onSuccess: () => setHeld((h) => !h) });
    }
  };

  return (
    <>
      <PageHeader
        title="Calling"
        subtitle="Call customers through your telephony integration. Recordings are analysed by AI after each call."
        actions={can("aiTelecallingEnabled") ? <Button asChild variant="outline" className="border-ai/30 text-ai hover:bg-ai-soft hover:text-ai"><Link to="/ai-telecalling"><Bot /> Open AI Telecalling</Link></Button> : undefined}
      />

      {mode === "demo" && (
        <div className="flex items-start gap-2 rounded-lg border border-warning/25 bg-warning-soft px-3 py-2 text-sm text-warning">
          <FlaskConical className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p><strong className="font-semibold">Simulated calling.</strong> No phone call is placed and nothing is recorded. The statuses, transcript and AI analysis below are sample output standing in for what your telephony provider and backend will send.</p>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
        <Section title="Call queue" description="Open leads, highest score first" flush>
          <div className="border-b p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input aria-label="Search call queue" placeholder="Search name or phone" className="h-9 pl-8" value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
          </div>
          <QueryState query={leads} rows={6}>
            {() =>
              queue.length === 0 ? (
                <EmptyState title="No leads to call" className="py-8" />
              ) : (
                <ul className="max-h-[28rem] divide-y overflow-y-auto lg:max-h-[40rem]">
                  {queue.map((l) => (
                    <li key={l.id}>
                      <button
                        type="button"
                        disabled={Boolean(activeCall) && activeCall?.leadId !== l.id}
                        aria-current={l.id === leadId}
                        onClick={() => void navigate({ search: { lead: l.id }, replace: true })}
                        className={cn("flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-accent/60 focus-visible:bg-accent focus-visible:outline-hidden disabled:cursor-not-allowed disabled:opacity-50", l.id === leadId && "bg-primary-soft hover:bg-primary-soft")}
                      >
                        <UserAvatar name={l.name} size="sm" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium">{l.name}</span>
                          <span className="block truncate text-xs tabular text-muted-foreground">{l.phone}</span>
                        </span>
                        <ScoreBadge score={l.score} />
                      </button>
                    </li>
                  ))}
                </ul>
              )
            }
          </QueryState>
        </Section>

        <div className="min-w-0 space-y-5">
          {!lead ? (
            <Section><EmptyState icon={Phone} title="Select a customer to call" description="Pick a lead from the call queue, or use Call Customer on a lead profile." /></Section>
          ) : (
            <>
              <Section>
                <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
                  <div className="flex min-w-0 items-center gap-4">
                    <UserAvatar name={lead.name} size="lg" />
                    <div className="min-w-0">
                      <h2 className="truncate text-lg font-semibold">{lead.name}</h2>
                      <p className="text-sm tabular text-muted-foreground">{lead.phone} · {lead.id}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2" aria-live="polite">
                        <StatusBadge tone={call ? CALL_STATUS[call.status].tone : "neutral"} dot>{call ? CALL_STATUS[call.status].label : "Ready to call"}</StatusBadge>
                        {call && (call.connectedAt || call.endedAt) && <span className="text-sm font-medium tabular">{formatDuration(duration)}</span>}
                        {muted && inCall && <StatusBadge tone="warning">Muted</StatusBadge>}
                        {held && inCall && <StatusBadge tone="warning">On hold</StatusBadge>}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {call && isCallActive(call) ? (
                      <>
                        <Button variant="outline" disabled={!inCall || control.isPending} aria-pressed={muted} onClick={() => toggle("mute")}>{muted ? <MicOff /> : <Mic />} {muted ? "Unmute" : "Mute"}</Button>
                        <Button variant="outline" disabled={!inCall || control.isPending} aria-pressed={held} onClick={() => toggle("hold")}>{held ? <Play /> : <Pause />} {held ? "Resume" : "Hold"}</Button>
                        <Button variant="destructive" disabled={end.isPending} onClick={() => end.mutate(call.id)}><PhoneOff /> End Call</Button>
                      </>
                    ) : (
                      <Button className="bg-success text-primary-foreground hover:bg-success/90" disabled={initiate.isPending} onClick={() => initiate.mutate(lead.id, { onSuccess: (c) => setSessionCallId(c.id) })}>
                        <Phone /> {call ? "Call Again" : "Initiate Call"}
                      </Button>
                    )}
                    <Button asChild variant="outline"><Link to="/leads/$leadId" params={{ leadId: lead.id }}><ExternalLink /> Open Lead Profile</Link></Button>
                  </div>
                </div>
              </Section>

              <div className="grid gap-5 xl:grid-cols-2">
                <Section title="Customer information">
                  <dl className="divide-y">
                    <DetailRow label="Lead status"><StatusBadge tone={LEAD_STATUS[lead.status].tone} dot>{LEAD_STATUS[lead.status].label}</StatusBadge></DetailRow>
                    <DetailRow label="Preferred location">{lead.location || "Not specified"}</DetailRow>
                    <DetailRow label="Property type">{lead.propertyType ? PROPERTY_TYPE[lead.propertyType].label : "Not specified"}{lead.configuration ? ` · ${lead.configuration}` : ""}</DetailRow>
                    <DetailRow label="Budget">{formatINR(lead.budget)}</DetailRow>
                    <DetailRow label="Buying timeline">{lead.buyingTimeline ?? "Not specified"}</DetailRow>
                    <DetailRow label="Assigned executive">{assignee?.name ?? "Unassigned"}</DetailRow>
                  </dl>
                </Section>

                <Section title="Call notes" description={call ? `Saved against call ${call.id}` : "Start a call to add notes"}>
                  <Textarea aria-label="Call notes" rows={6} disabled={!call} value={notes} onChange={(e) => setNotes(e.target.value.slice(0, 2000))} placeholder="Type notes while you talk to the customer…" />
                  <div className="mt-3 flex justify-end">
                    <Button variant="outline" disabled={!call || saveNotes.isPending || notes === (call?.notes ?? "")} onClick={() => call && saveNotes.mutate({ id: call.id, notes })}><Save /> Add Call Notes</Button>
                  </div>
                </Section>
              </div>

              {call && (
                <>
                  <Section title="Call recording" description="Recording availability and consent are reported by the telephony integration">
                    <div className="space-y-4">
                      <dl className="grid gap-x-6 sm:grid-cols-2">
                        <DetailRow label="Recording availability"><span className="capitalize">{call.recording.status}</span></DetailRow>
                        <DetailRow label="Recording duration"><span className="tabular">{formatDuration(call.recording.durationSec)}</span></DetailRow>
                      </dl>
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/40 px-3 py-2.5">
                        <div>
                          <p className="text-xs font-medium text-muted-foreground">Recording disclosure and customer consent</p>
                          <div className="mt-1"><ConsentBadge consent={call.consent} /></div>
                        </div>
                        <SelectField<ConsentStatus> aria-label="Update consent status" className="w-auto min-w-[15rem]" value={call.consent} onChange={(v) => v !== call.consent && updateConsent.mutate({ id: call.id, consent: v })} options={toOptions(CONSENT)} />
                      </div>
                      <RecordingPlayer call={call} />
                    </div>
                  </Section>

                  <Section title="After-call processing" description="Recording, transcription and AI analysis are done by the backend. This page only shows their status.">
                    <AnalysisPipeline call={call} />
                  </Section>

                  {call.status === "completed" && (
                    <Section flush>
                      <Tabs defaultValue="summary">
                        <div className="border-b px-4 pt-3">
                          <TabsList>
                            <TabsTrigger value="summary">Call Summary</TabsTrigger>
                            <TabsTrigger value="extracted">Extracted Information</TabsTrigger>
                            <TabsTrigger value="transcript">Transcription</TabsTrigger>
                          </TabsList>
                        </div>
                        <TabsContent value="summary" className="mt-0 p-4 sm:p-5"><CallSummaryView call={call} /></TabsContent>
                        <TabsContent value="extracted" className="mt-0 p-4 sm:p-5"><ExtractionReview call={call} /></TabsContent>
                        <TabsContent value="transcript" className="mt-0 max-h-[32rem] overflow-y-auto p-4 sm:p-5"><TranscriptView messages={call.transcript} /></TabsContent>
                      </Tabs>
                    </Section>
                  )}
                </>
              )}
            </>
          )}

          {!can("aiTelecallingEnabled") && <UpgradePrompt compact title="Let an AI agent make these calls" description="AI CRM adds autonomous outbound calling, campaigns and AI lead qualification to this calling workspace." />}
        </div>
      </div>
    </>
  );
}
