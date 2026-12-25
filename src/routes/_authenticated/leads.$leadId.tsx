import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, CalendarPlus, ListPlus, Mail, Pencil, Phone, StickyNote, UserCog } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import { DataTable, type Column } from "@/components/common/DataTable";
import { Field, SelectField } from "@/components/common/Fields";
import { FormDialog } from "@/components/common/FormDialog";
import { AiBadge, PriorityBadge, ScoreBadge, UserAvatar } from "@/components/common/Misc";
import { DetailRow, Section } from "@/components/common/Section";
import { EmptyState, ErrorState, LoadingBlock, QueryState } from "@/components/common/States";
import { StatusBadge, TONE_CLASS } from "@/components/common/StatusBadge";
import { FollowUpDialog, SiteVisitDialog } from "@/components/followups/ScheduleDialogs";
import { pageHead } from "@/components/layout/pageHead";
import { ACTIVITY_ICON } from "@/components/leads/activityMeta";
import { LeadFormDialog } from "@/components/leads/LeadFormDialog";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Textarea } from "@/components/ui/textarea";
import { useCalls } from "@/hooks/useCalls";
import { useAddLeadNote, useLead, useLeadActivities, useUpdateLead } from "@/hooks/useLeads";
import { useTeam } from "@/hooks/useWorkspace";
import { cn } from "@/lib/utils";
import type { Call, ExtractableField } from "@/types/call";
import type { LeadStatus } from "@/types/lead";
import { formatDateTime, formatDuration, formatINR, relativeTime } from "@/utils/formatters";
import { ACTIVITY_LABEL, ANALYSIS_STATUS, CALL_STATUS, CALL_TYPE, LEAD_SOURCE, LEAD_STATUS, PROPERTY_TYPE, toOptions } from "@/utils/labels";
import { validate } from "@/utils/validation";

export const Route = createFileRoute("/_authenticated/leads/$leadId")({
  head: ({ params }) => pageHead(`Lead ${params.leadId}`, "Customer profile, AI insights, activity timeline and call history."),
  component: LeadDetailsPage,
});

function LeadDetailsPage() {
  const { leadId } = Route.useParams();
  const navigate = Route.useNavigate();
  const lead = useLead(leadId);
  const activities = useLeadActivities(leadId);
  const calls = useCalls();
  const team = useTeam();
  const updateStatus = useUpdateLead("Status updated");
  const assign = useUpdateLead("Lead assigned");
  const addNote = useAddLeadNote();
  const [editOpen, setEditOpen] = useState(false);
  const [followUpOpen, setFollowUpOpen] = useState(false);
  const [visitOpen, setVisitOpen] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState<string | undefined>();

  if (lead.isPending) return <LoadingBlock rows={8} />;
  if (lead.isError) {
    return (
      <Section>
        <ErrorState error={lead.error} onRetry={() => void lead.refetch()} />
        <div className="pb-4 text-center"><Button asChild variant="outline"><Link to="/leads"><ArrowLeft /> Back to leads</Link></Button></div>
      </Section>
    );
  }

  const l = lead.data;
  const leadCalls = (calls.data ?? []).filter((c) => c.leadId === l.id);
  const state = new Map<ExtractableField, "unverified" | "pending">();
  for (const call of leadCalls) {
    for (const f of call.extraction ?? []) {
      if (f.status === "auto_applied") state.set(f.field, "unverified");
      else if (f.status === "pending" && !state.has(f.field)) state.set(f.field, "pending");
    }
  }
  const mark = (field: ExtractableField) => {
    const s = state.get(field);
    if (!s) return null;
    return <StatusBadge tone={s === "unverified" ? "ai" : "warning"} className="ml-2 align-middle">{s === "unverified" ? "AI extracted, unverified" : "AI suggestion awaiting approval"}</StatusBadge>;
  };
  const assignee = team.data?.find((m) => m.id === l.assignedToId);

  const callColumns: Column<Call>[] = [
    { key: "date", header: "Date", sortValue: (c) => c.startedAt, cell: (c) => formatDateTime(c.startedAt) },
    { key: "duration", header: "Duration", cell: (c) => <span className="tabular">{formatDuration(c.durationSec)}</span> },
    { key: "type", header: "Call Type", cell: (c) => <StatusBadge tone={CALL_TYPE[c.type].tone}>{CALL_TYPE[c.type].label}</StatusBadge> },
    { key: "status", header: "Call Status", cell: (c) => <StatusBadge tone={CALL_STATUS[c.status].tone} dot>{CALL_STATUS[c.status].label}</StatusBadge> },
    { key: "summary", header: "Call Summary", className: "max-w-[320px]", cell: (c) => <span className="line-clamp-2 text-muted-foreground">{c.summary?.summary ?? "No summary"}</span> },
    { key: "analysis", header: "AI Analysis Status", cell: (c) => <StatusBadge tone={ANALYSIS_STATUS[c.analysisStatus].tone}>{ANALYSIS_STATUS[c.analysisStatus].label}</StatusBadge> },
  ];

  const saveNote = () => {
    const result = validate(z.object({ note: z.string().trim().min(1, "Write a note first").max(1000, "Keep the note under 1000 characters") }), { note });
    if (!result.ok) return setNoteError(result.errors["note"]);
    addNote.mutate({ id: l.id, text: result.data.note }, { onSuccess: () => { setNoteOpen(false); setNote(""); setNoteError(undefined); } });
  };

  return (
    <>
      <div className="rounded-xl border bg-card p-4 shadow-card sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <Button asChild variant="ghost" size="icon" aria-label="Back to leads"><Link to="/leads"><ArrowLeft /></Link></Button>
            <UserAvatar name={l.name} size="lg" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-xl font-semibold tracking-tight">{l.name}</h1>
                <span className="text-sm tabular text-muted-foreground">{l.id}</span>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <StatusBadge tone={LEAD_STATUS[l.status].tone} dot>{LEAD_STATUS[l.status].label}</StatusBadge>
                <ScoreBadge score={l.score} />
                <PriorityBadge priority={l.priority} />
                <span className="text-xs text-muted-foreground">Source: {LEAD_SOURCE[l.source].label} · Last activity {relativeTime(l.lastActivityAt)}</span>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild><Link to="/calling" search={{ lead: l.id }}><Phone /> Call Customer</Link></Button>
            <Button variant="outline" onClick={() => setEditOpen(true)}><Pencil /> Edit Lead</Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild><Button variant="outline"><UserCog /> Assign Lead</Button></DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Assign to</DropdownMenuLabel>
                {(team.data ?? []).filter((m) => m.active).map((m) => (
                  <DropdownMenuItem key={m.id} disabled={m.id === l.assignedToId} onSelect={() => assign.mutate({ id: l.id, patch: { assignedToId: m.id } })}>{m.name}</DropdownMenuItem>
                ))}
                <DropdownMenuItem disabled={l.assignedToId === null} onSelect={() => assign.mutate({ id: l.id, patch: { assignedToId: null } })}>Unassigned</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button variant="outline" onClick={() => setNoteOpen(true)}><StickyNote /> Add Note</Button>
            <Button variant="outline" onClick={() => setFollowUpOpen(true)}><ListPlus /> Schedule Follow-up</Button>
            <Button variant="outline" onClick={() => setVisitOpen(true)}><CalendarPlus /> Schedule Site Visit</Button>
            <SelectField aria-label="Update status" className="h-9 w-auto min-w-[11rem]" value={l.status} onChange={(v: LeadStatus) => v !== l.status && updateStatus.mutate({ id: l.id, patch: { status: v } })} options={toOptions(LEAD_STATUS)} />
          </div>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          <div className="grid gap-5 lg:grid-cols-2">
            <Section title="Customer Information">
              <dl className="divide-y">
                <DetailRow label="Name">{l.name}</DetailRow>
                <DetailRow label="Phone"><a href={`tel:${l.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1.5 text-primary hover:underline"><Phone className="size-3.5" aria-hidden />{l.phone}</a></DetailRow>
                <DetailRow label="Email">{l.email ? <a href={`mailto:${l.email}`} className="inline-flex items-center gap-1.5 text-primary hover:underline"><Mail className="size-3.5" aria-hidden />{l.email}</a> : "—"}</DetailRow>
                <DetailRow label="Location">{l.location || "Not specified"}{mark("location")}</DetailRow>
                <DetailRow label="Budget">{formatINR(l.budget)}{mark("budget")}</DetailRow>
                <DetailRow label="Property Type">{l.propertyType ? PROPERTY_TYPE[l.propertyType].label : "Not specified"}{mark("propertyType")}</DetailRow>
                <DetailRow label="Configuration">{l.configuration ?? "Not specified"}{mark("configuration")}</DetailRow>
                <DetailRow label="Purchase Purpose">{l.purchasePurpose ?? "Not specified"}{mark("purchasePurpose")}</DetailRow>
                <DetailRow label="Buying Timeline">{l.buyingTimeline ?? "Not specified"}{mark("buyingTimeline")}</DetailRow>
                <DetailRow label="Assigned To">{assignee?.name ?? "Unassigned"}</DetailRow>
              </dl>
            </Section>

            <Section title="AI Insights" action={<AiBadge>Generated by AI</AiBadge>} className="border-ai/20">
              {l.aiInsights ? (
                <div className="space-y-3 text-sm">
                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-lg bg-ai-soft p-2.5"><p className="text-[11px] text-muted-foreground">Lead Score</p><p className="text-lg font-semibold tabular">{l.score}</p></div>
                    <div className="rounded-lg bg-ai-soft p-2.5"><p className="text-[11px] text-muted-foreground">Priority</p><p className="text-lg font-semibold capitalize">{l.priority}</p></div>
                    <div className="rounded-lg bg-ai-soft p-2.5"><p className="text-[11px] text-muted-foreground">Buying Intent</p><p className="text-lg font-semibold capitalize">{l.aiInsights.buyingIntent}</p></div>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">Customer Requirements</p>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4">{l.aiInsights.requirements.map((r) => <li key={r}>{r}</li>)}</ul>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">Qualification Summary</p>
                    <p className="mt-1">{l.aiInsights.qualificationSummary}</p>
                  </div>
                  <div className="rounded-lg border border-ai/15 bg-ai-soft/60 p-3">
                    <p className="text-xs font-medium text-ai">Recommended Action</p>
                    <p className="mt-0.5 font-medium">{l.aiInsights.recommendedAction}</p>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Generated {relativeTime(l.aiInsights.generatedAt)}
                    {l.aiInsights.sourceCallId && <> from call <Link to="/call-history/$callId" params={{ callId: l.aiInsights.sourceCallId }} className="font-medium text-primary hover:underline">{l.aiInsights.sourceCallId}</Link></>}
                    . AI insights are suggestions and are not verified facts.
                  </p>
                </div>
              ) : (
                <EmptyState title="No AI insights yet" description="Insights appear after a call with this customer has been analysed." className="py-8" />
              )}
            </Section>
          </div>

          <Section title="Call History" flush>
            <QueryState query={calls} rows={3}>
              {() => (
                <DataTable
                  columns={callColumns}
                  rows={leadCalls}
                  rowKey={(c) => c.id}
                  rowLabel={(c) => `Open call ${c.id}`}
                  onRowClick={(c) => void navigate({ to: "/call-history/$callId", params: { callId: c.id } })}
                  pageSize={5}
                  minWidth="min-w-[860px]"
                  emptyTitle="No calls yet"
                  emptyDescription="Calls with this customer will be listed here."
                />
              )}
            </QueryState>
          </Section>

          <Section title="Notes" action={<Button variant="outline" size="sm" onClick={() => setNoteOpen(true)}><StickyNote /> Add Note</Button>}>
            {l.notes.length === 0 ? (
              <EmptyState title="No notes yet" className="py-6" />
            ) : (
              <ul className="space-y-3">
                {l.notes.map((n) => (
                  <li key={n.id} className="rounded-lg border bg-muted/40 p-3 text-sm">
                    <p className="whitespace-pre-wrap">{n.text}</p>
                    <p className="mt-1.5 text-xs text-muted-foreground">{n.author} · {formatDateTime(n.createdAt)}</p>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>

        <Section title="Activity Timeline">
          <QueryState query={activities} rows={5} className="p-0">
            {(rows) =>
              rows.length === 0 ? (
                <EmptyState title="No activity yet" className="py-8" />
              ) : (
                <ol className="relative space-y-4 before:absolute before:bottom-2 before:left-4 before:top-2 before:w-px before:bg-border">
                  {rows.map((a) => {
                    const meta = ACTIVITY_ICON[a.type];
                    return (
                      <li key={a.id} className="relative flex gap-3">
                        <span className={cn("z-10 flex size-8 shrink-0 items-center justify-center rounded-full border", TONE_CLASS[meta.tone])}><meta.icon className="size-4" aria-hidden /></span>
                        <div className="min-w-0 pt-0.5">
                          <p className="text-sm font-medium">{ACTIVITY_LABEL[a.type]}</p>
                          <p className="text-xs text-muted-foreground">{a.description}</p>
                          <p className="mt-0.5 text-[11px] text-muted-foreground">{a.actor} · {formatDateTime(a.createdAt)}</p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )
            }
          </QueryState>
        </Section>
      </div>

      <LeadFormDialog open={editOpen} onOpenChange={setEditOpen} lead={l} />
      <FollowUpDialog open={followUpOpen} onOpenChange={setFollowUpOpen} leadId={l.id} />
      <SiteVisitDialog open={visitOpen} onOpenChange={setVisitOpen} leadId={l.id} />
      <FormDialog open={noteOpen} onOpenChange={setNoteOpen} title="Add note" submitLabel="Save note" pending={addNote.isPending} onSubmit={saveNote}>
        <Field label="Note" error={noteError} required>
          {(p) => <Textarea {...p} rows={4} value={note} onChange={(e) => setNote(e.target.value)} placeholder={`What did you learn about ${l.name}?`} />}
        </Field>
      </FormDialog>
    </>
  );
}
