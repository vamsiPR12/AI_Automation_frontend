import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ListPlus, User } from "lucide-react";
import { useState } from "react";
import { AnalysisPipeline, CallSummaryView, ConsentBadge, ExtractionReview, RecordingPlayer, TranscriptView } from "@/components/calling/CallAnalysis";
import { DemoTag } from "@/components/common/Misc";
import { DetailRow, Section } from "@/components/common/Section";
import { ErrorState, LoadingBlock } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { FollowUpDialog } from "@/components/followups/ScheduleDialogs";
import { pageHead } from "@/components/layout/pageHead";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useCall } from "@/hooks/useCalls";
import { formatDateTime, formatDuration } from "@/utils/formatters";
import { ANALYSIS_STATUS, CALL_OUTCOME, CALL_STATUS, CALL_TYPE } from "@/utils/labels";

export const Route = createFileRoute("/_authenticated/call-history/$callId")({
  head: ({ params }) => pageHead(`Call ${params.callId}`, "Call information, recording, transcript, AI summary and extracted information."),
  component: CallDetailPage,
});

function CallDetailPage() {
  const { callId } = Route.useParams();
  const { mode } = useAuth();
  const query = useCall(callId);
  const [followUpOpen, setFollowUpOpen] = useState(false);

  if (query.isPending) return <LoadingBlock rows={8} />;
  if (query.isError) {
    return (
      <Section>
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        <div className="pb-4 text-center"><Button asChild variant="outline"><Link to="/call-history"><ArrowLeft /> Back to call history</Link></Button></div>
      </Section>
    );
  }
  const call = query.data;

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-2">
          <Button asChild variant="ghost" size="icon" aria-label="Back to call history"><Link to="/call-history"><ArrowLeft /></Link></Button>
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight">Call {call.id}</h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <StatusBadge tone={CALL_TYPE[call.type].tone}>{CALL_TYPE[call.type].label}</StatusBadge>
              <StatusBadge tone={CALL_STATUS[call.status].tone} dot>{CALL_STATUS[call.status].label}</StatusBadge>
              <StatusBadge tone={ANALYSIS_STATUS[call.analysisStatus].tone}>{ANALYSIS_STATUS[call.analysisStatus].label}</StatusBadge>
              {mode === "demo" && <DemoTag>Sample call</DemoTag>}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline"><Link to="/leads/$leadId" params={{ leadId: call.leadId }}><User /> Open Lead Profile</Link></Button>
          <Button onClick={() => setFollowUpOpen(true)}><ListPlus /> Schedule Follow-up</Button>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <div className="space-y-5">
          <Section title="Call information">
            <dl className="divide-y">
              <DetailRow label="Customer">{call.leadName}</DetailRow>
              <DetailRow label="Phone number"><span className="tabular">{call.phone}</span></DetailRow>
              <DetailRow label="Date">{formatDateTime(call.startedAt)}</DetailRow>
              <DetailRow label="Duration"><span className="tabular">{formatDuration(call.durationSec)}</span></DetailRow>
              <DetailRow label={call.type === "ai" ? "AI agent" : "Sales representative"}>{call.agentName}</DetailRow>
              {call.campaignId && <DetailRow label="Campaign">{call.campaignId}</DetailRow>}
              <DetailRow label="Call outcome">{call.outcome ? <StatusBadge tone={CALL_OUTCOME[call.outcome].tone}>{CALL_OUTCOME[call.outcome].label}</StatusBadge> : "—"}</DetailRow>
              <DetailRow label="Consent"><ConsentBadge consent={call.consent} /></DetailRow>
              {call.processingTimeSec !== null && <DetailRow label="Processing time"><span className="tabular">{call.processingTimeSec}s</span></DetailRow>}
            </dl>
            {call.notes && (
              <div className="mt-3 rounded-lg bg-muted/50 p-3 text-sm">
                <p className="text-xs font-medium text-muted-foreground">Call notes</p>
                <p className="mt-1 whitespace-pre-wrap">{call.notes}</p>
              </div>
            )}
          </Section>
          <Section title="Recording"><RecordingPlayer call={call} /></Section>
          <Section title="Processing status"><AnalysisPipeline call={call} /></Section>
        </div>

        <div className="space-y-5 xl:col-span-2">
          <Section title="AI Summary">
            <CallSummaryView call={call} />
            {call.summary && (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border p-3"><p className="text-xs font-medium text-muted-foreground">Customer requirements</p><p className="mt-1 text-sm font-medium">{call.summary.propertyRequirements} · {call.summary.preferredLocation}</p></div>
                <div className="rounded-lg border border-ai/15 bg-ai-soft/60 p-3">
                  <p className="text-xs font-medium text-ai">Next recommended action</p>
                  <p className="mt-1 text-sm font-medium">{call.summary.nextAction}</p>
                </div>
              </div>
            )}
          </Section>
          <Section title="Extracted Information" description="Previous lead information compared with what the AI extracted from this call"><ExtractionReview call={call} /></Section>
          <Section title="Transcript" bodyClassName="max-h-[36rem] overflow-y-auto"><TranscriptView messages={call.transcript} /></Section>
        </div>
      </div>

      <FollowUpDialog open={followUpOpen} onOpenChange={setFollowUpOpen} leadId={call.leadId} {...(call.summary ? { defaultReason: call.summary.nextAction, source: "ai_recommendation" as const } : {})} />
    </>
  );
}
