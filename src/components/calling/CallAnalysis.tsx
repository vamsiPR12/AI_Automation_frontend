import { Link } from "@tanstack/react-router";
import { AlertTriangle, Bot, Check, CheckCircle2, CircleDashed, Headphones, Loader2, Pause, Play, RefreshCw, ShieldAlert, ShieldCheck, User, X, XCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AiBadge, DemoTag } from "@/components/common/Misc";
import { DetailRow } from "@/components/common/Section";
import { EmptyState } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useRetryAnalysis, useReviewField } from "@/hooks/useCalls";
import { cn } from "@/lib/utils";
import type { AnalysisStatus, Call, ConsentStatus, TranscriptMessage } from "@/types/call";
import { formatDuration } from "@/utils/formatters";
import { CONSENT, EXTRACTABLE_FIELD, EXTRACTION_STATUS } from "@/utils/labels";

const STEPS: { key: AnalysisStatus; label: string }[] = [
  { key: "recording_processing", label: "Recording Processing" },
  { key: "transcription_completed", label: "Transcription Completed" },
  { key: "analysis_completed", label: "AI Analysis Completed" },
];
const ORDER: AnalysisStatus[] = ["not_started", "recording_processing", "transcription_completed", "analysis_completed"];

/** Shows where the backend is in processing a completed call. */
export function AnalysisPipeline({ call }: { call: Call }) {
  const retry = useRetryAnalysis();
  const failed = call.analysisStatus === "analysis_failed";
  const reached = ORDER.indexOf(call.analysisStatus);
  if (call.status !== "completed") {
    return <p className="text-sm text-muted-foreground">Processing starts after the call is completed and a recording is available.</p>;
  }
  if (call.analysisStatus === "not_started") {
    return <p className="text-sm text-muted-foreground">AI analysis has not started for this call.</p>;
  }
  return (
    <div>
      <ol className="grid gap-2 sm:grid-cols-3">
        {STEPS.map((step, i) => {
          const index = i + 1;
          const done = !failed && (reached > index || call.analysisStatus === "analysis_completed" || (reached === index && step.key === "transcription_completed"));
          const active = !failed && !done && reached === index;
          const waiting = !failed && !done && !active && reached + 1 === index;
          return (
            <li key={step.key} className={cn("flex items-center gap-2 rounded-lg border px-3 py-2 text-sm", done && "border-success/20 bg-success-soft text-success", (active || waiting) && "border-warning/25 bg-warning-soft text-warning", !done && !active && !waiting && "text-muted-foreground")}>
              {done ? <CheckCircle2 className="size-4 shrink-0" aria-hidden /> : active || waiting ? <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden /> : <CircleDashed className="size-4 shrink-0" aria-hidden />}
              <span className="font-medium">{waiting ? step.label.replace("Completed", "in progress") : step.label}</span>
            </li>
          );
        })}
      </ol>
      {failed && (
        <div role="alert" className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger/20 bg-danger-soft px-3 py-2 text-sm text-danger">
          <span className="flex items-center gap-2"><XCircle className="size-4 shrink-0" aria-hidden /> Analysis Failed. The backend could not analyse this recording.</span>
          <Button size="sm" variant="outline" disabled={retry.isPending} onClick={() => retry.mutate(call.id)}><RefreshCw /> Retry analysis</Button>
        </div>
      )}
    </div>
  );
}

export function ConsentBadge({ consent }: { consent: ConsentStatus }) {
  const meta = CONSENT[consent];
  const Icon = consent === "consented" ? ShieldCheck : ShieldAlert;
  return <StatusBadge tone={meta.tone} icon={<Icon aria-hidden />}>{meta.label}</StatusBadge>;
}

export function RecordingPlayer({ call }: { call: Call }) {
  const { mode } = useAuth();
  const { recording } = call;
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const audio = useRef<HTMLAudioElement>(null);

  // Demo mode has no audio file: the scrubber only previews the player controls.
  useEffect(() => {
    if (!playing || recording.url) return;
    const timer = setInterval(() => {
      setPosition((p) => {
        if (p + 1 >= recording.durationSec) {
          setPlaying(false);
          return 0;
        }
        return p + 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [playing, recording.url, recording.durationSec]);

  if (recording.status === "unavailable") return <EmptyState icon={Headphones} title="No recording available" description="This call was not connected or was not recorded." className="py-6" />;
  if (recording.status === "processing") {
    return <p className="flex items-center gap-2 text-sm text-warning"><Loader2 className="size-4 animate-spin" aria-hidden /> Recording is being processed by the backend…</p>;
  }
  if (recording.status === "failed") return <p className="flex items-center gap-2 text-sm text-danger"><AlertTriangle className="size-4" aria-hidden /> The recording could not be processed.</p>;

  const toggle = () => {
    if (recording.url && audio.current) {
      if (playing) audio.current.pause();
      else void audio.current.play();
    }
    setPlaying((p) => !p);
  };

  return (
    <div>
      {recording.url && (
        <audio ref={audio} src={recording.url} onTimeUpdate={(e) => setPosition(Math.floor(e.currentTarget.currentTime))} onEnded={() => { setPlaying(false); setPosition(0); }} className="hidden" />
      )}
      <div className="flex items-center gap-3">
        <Button size="icon" variant="outline" className="rounded-full" aria-label={playing ? "Pause recording" : "Play recording"} onClick={toggle}>
          {playing ? <Pause /> : <Play />}
        </Button>
        <span className="w-10 text-xs tabular text-muted-foreground">{formatDuration(position)}</span>
        <input
          type="range"
          min={0}
          max={Math.max(1, recording.durationSec)}
          value={position}
          aria-label="Recording position"
          onChange={(e) => {
            const value = Number(e.target.value);
            setPosition(value);
            if (audio.current) audio.current.currentTime = value;
          }}
          className="h-1.5 flex-1 cursor-pointer accent-primary"
        />
        <span className="w-10 text-right text-xs tabular text-muted-foreground">{formatDuration(recording.durationSec)}</span>
      </div>
      {!recording.url && mode === "demo" && <p className="mt-2 text-xs text-muted-foreground">Demo mode: there is no audio file. The player previews the controls only.</p>}
    </div>
  );
}

const SPEAKER = {
  representative: { label: "Sales Representative", icon: Headphones, tone: "bg-primary-soft text-primary" },
  customer: { label: "Customer", icon: User, tone: "bg-muted text-muted-foreground" },
  ai_agent: { label: "AI Agent", icon: Bot, tone: "bg-ai-soft text-ai" },
} as const;

export function TranscriptView({ messages, className }: { messages: Pick<TranscriptMessage, "speaker" | "text" | "timestampSec">[] | null; className?: string }) {
  if (!messages || messages.length === 0) return <EmptyState title="No transcript yet" description="The transcript appears once the backend has transcribed the recording." className="py-8" />;
  return (
    <ol className={cn("space-y-3", className)}>
      {messages.map((m, i) => {
        const meta = SPEAKER[m.speaker];
        const own = m.speaker !== "customer";
        return (
          <li key={i} className={cn("flex gap-2.5", own && "flex-row-reverse")}>
            <span className={cn("mt-5 flex size-7 shrink-0 items-center justify-center rounded-full", meta.tone)}><meta.icon className="size-3.5" aria-hidden /></span>
            <div className={cn("max-w-[85%]", own && "text-right")}>
              <p className="text-[11px] text-muted-foreground"><span className="font-medium text-foreground">{meta.label}</span> · <span className="tabular">{formatDuration(m.timestampSec)}</span></p>
              <p className={cn("mt-1 inline-block rounded-xl px-3 py-2 text-left text-sm", own ? (m.speaker === "ai_agent" ? "bg-ai-soft" : "bg-primary-soft") : "bg-muted")}>{m.text}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function CallSummaryView({ call }: { call: Call }) {
  const s = call.summary;
  if (!s) return <EmptyState title="No AI summary yet" description="The summary appears once the backend has analysed the call." className="py-8" />;
  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-ai/15 bg-ai-soft/60 p-3">
        <div className="mb-1.5 flex flex-wrap items-center gap-2">
          <AiBadge>AI summary</AiBadge>
          <StatusBadge tone={s.sentiment === "positive" ? "success" : s.sentiment === "negative" ? "danger" : "neutral"}>Sentiment: {s.sentiment}</StatusBadge>
          <StatusBadge tone={s.intent === "high" ? "success" : s.intent === "medium" ? "warning" : "neutral"}>Intent: {s.intent}</StatusBadge>
        </div>
        <p className="text-sm text-foreground">{s.summary}</p>
      </div>
      <dl className="divide-y">
        <DetailRow label="Customer interest">{s.customerInterest}</DetailRow>
        <DetailRow label="Property requirements">{s.propertyRequirements}</DetailRow>
        <DetailRow label="Budget">{s.budget}</DetailRow>
        <DetailRow label="Preferred location">{s.preferredLocation}</DetailRow>
        <DetailRow label="Purchase timeline">{s.purchaseTimeline}</DetailRow>
        <DetailRow label="Objections">{s.objections.length ? <ul className="list-disc space-y-0.5 pl-4 font-normal">{s.objections.map((o) => <li key={o}>{o}</li>)}</ul> : "None raised"}</DetailRow>
        <DetailRow label="Customer questions">{s.customerQuestions.length ? <ul className="list-disc space-y-0.5 pl-4 font-normal">{s.customerQuestions.map((q) => <li key={q}>{q}</li>)}</ul> : "None"}</DetailRow>
        <DetailRow label="Next recommended action">{s.nextAction}</DetailRow>
      </dl>
    </div>
  );
}

/** Previous lead information vs AI-extracted information, with approve / reject. */
export function ExtractionReview({ call, showSource }: { call: Call; showSource?: boolean }) {
  const review = useReviewField();
  const { mode } = useAuth();
  const fields = call.extraction;
  if (!fields) return <EmptyState title="No extracted information yet" description="Extracted details appear once AI analysis is completed." className="py-8" />;
  if (fields.length === 0) return <EmptyState icon={Check} title="Nothing new to update" description="The AI found no details that differ from what the CRM already holds." className="py-8" />;
  return (
    <div>
      {showSource && (
        <p className="mb-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          Source call:
          <Link to="/call-history/$callId" params={{ callId: call.id }} className="font-medium text-primary hover:underline">{call.id}</Link>
          · {call.leadName}
          {mode === "demo" && <DemoTag>Simulated analysis</DemoTag>}
        </p>
      )}
      <ul className="space-y-2">
        {fields.map((f) => {
          const meta = EXTRACTION_STATUS[f.status];
          const open = f.status === "pending" || f.status === "auto_applied";
          return (
            <li key={f.id} className="rounded-lg border p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold">{EXTRACTABLE_FIELD[f.field]}</p>
                <div className="flex flex-wrap items-center gap-2">
                  {f.confidence !== null && <span className="text-xs tabular text-muted-foreground">Confidence {Math.round(f.confidence * 100)}%</span>}
                  <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
                </div>
              </div>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <div className="rounded-md bg-muted px-3 py-2">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Previous</p>
                  <p className="text-sm">{f.previousValue ?? "Unknown"}</p>
                </div>
                <div className="rounded-md bg-ai-soft px-3 py-2">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-ai">AI Extracted</p>
                  <p className="text-sm font-medium">{f.extractedValue}</p>
                </div>
              </div>
              {open && (
                <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                  <p className="mr-auto text-xs text-muted-foreground">
                    {f.status === "auto_applied" ? "Saved to the lead automatically. Not verified by a person yet." : "Not saved to the lead until approved."}
                  </p>
                  <Button size="sm" variant="outline" disabled={review.isPending} onClick={() => review.mutate({ callId: call.id, fieldId: f.id, decision: "reject" })}>
                    <X /> {f.status === "auto_applied" ? "Reject and revert" : "Reject"}
                  </Button>
                  <Button size="sm" disabled={review.isPending} onClick={() => review.mutate({ callId: call.id, fieldId: f.id, decision: "approve" })}>
                    <Check /> {f.status === "auto_applied" ? "Mark verified" : "Approve"}
                  </Button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
