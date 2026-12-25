import { useEffect, useState } from "react";
import { z } from "zod";
import { DateField, Field, SelectField } from "@/components/common/Fields";
import { FormDialog } from "@/components/common/FormDialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useLeads } from "@/hooks/useLeads";
import { useProperties } from "@/hooks/useProperties";
import { useCreateFollowUp, useCreateSiteVisit, useTeam, useUpdateFollowUp, useUpdateSiteVisit } from "@/hooks/useWorkspace";
import type { FollowUp, SiteVisit } from "@/types/followup";
import { todayISO } from "@/utils/formatters";
import { requiredText, validate } from "@/utils/validation";

const NONE = "none";
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date");
const timeSchema = z.string().regex(/^\d{2}:\d{2}$/, "Pick a time");

function useAssignees() {
  const team = useTeam();
  return [{ value: NONE, label: "Unassigned" }, ...(team.data ?? []).filter((m) => m.active).map((m) => ({ value: m.id, label: m.name }))];
}

function useLeadOptions() {
  const leads = useLeads();
  return (leads.data ?? []).map((l) => ({ value: l.id, label: `${l.name} · ${l.id}` }));
}

interface FollowUpProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Edit or reschedule an existing follow-up. */
  followUp?: FollowUp;
  /** Pre-select a lead when opened from a lead profile or a call. */
  leadId?: string;
  defaultReason?: string;
  source?: FollowUp["source"];
  defaultDate?: string;
}

export function FollowUpDialog({ open, onOpenChange, followUp, leadId, defaultReason, source = "manual", defaultDate }: FollowUpProps) {
  const init = () => ({
    leadId: followUp?.leadId ?? leadId ?? "",
    date: followUp?.date ?? defaultDate ?? todayISO(),
    time: followUp?.time ?? "11:00",
    assignedToId: followUp?.assignedToId ?? NONE,
    reason: followUp?.reason ?? defaultReason ?? "",
    notes: followUp?.notes ?? "",
  });
  const [form, setForm] = useState(init);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const create = useCreateFollowUp();
  const update = useUpdateFollowUp();
  const assignees = useAssignees();
  const leadOptions = useLeadOptions();

  useEffect(() => {
    if (open) {
      setForm(init());
      setErrors({});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, followUp?.id, leadId]);

  const submit = () => {
    const result = validate(
      z.object({ leadId: requiredText("Customer"), date: dateSchema, time: timeSchema, reason: requiredText("Reason", 200), notes: z.string().max(1000) }),
      form,
    );
    if (!result.ok) return setErrors(result.errors);
    setErrors({});
    const assignedToId = form.assignedToId === NONE ? null : form.assignedToId;
    const done = { onSuccess: () => onOpenChange(false) };
    if (followUp) update.mutate({ id: followUp.id, patch: { date: result.data.date, time: result.data.time, reason: result.data.reason, notes: result.data.notes, assignedToId } }, done);
    else create.mutate({ ...result.data, assignedToId, source }, done);
  };

  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title={followUp ? "Edit follow-up" : "Schedule follow-up"} submitLabel={followUp ? "Save changes" : "Schedule"} pending={create.isPending || update.isPending} onSubmit={submit}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Customer" error={errors["leadId"]} required className="sm:col-span-2">
          {(p) => (followUp || leadId ? <Input {...p} readOnly value={leadOptions.find((o) => o.value === form.leadId)?.label ?? followUp?.customerName ?? form.leadId} /> : <SelectField {...p} value={form.leadId} onChange={(v) => setForm((f) => ({ ...f, leadId: v }))} options={leadOptions} placeholder="Select a lead" />)}
        </Field>
        <Field label="Follow-up Date" error={errors["date"]} required>{(p) => <DateField {...p} value={form.date} onChange={(v) => setForm((f) => ({ ...f, date: v }))} />}</Field>
        <Field label="Follow-up Time" error={errors["time"]} required>{(p) => <Input {...p} type="time" value={form.time} onChange={(e) => setForm((f) => ({ ...f, time: e.target.value }))} />}</Field>
        <Field label="Assigned Executive" className="sm:col-span-2">{(p) => <SelectField {...p} value={form.assignedToId} onChange={(v) => setForm((f) => ({ ...f, assignedToId: v }))} options={assignees} />}</Field>
        <Field label="Reason" error={errors["reason"]} required className="sm:col-span-2">{(p) => <Input {...p} placeholder="e.g. Share brochure and price sheet" value={form.reason} onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))} />}</Field>
        <Field label="Notes" error={errors["notes"]} className="sm:col-span-2">{(p) => <Textarea {...p} rows={3} value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} />}</Field>
      </div>
    </FormDialog>
  );
}

interface VisitProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  visit?: SiteVisit;
  leadId?: string;
  propertyId?: string;
  defaultDate?: string;
}

export function SiteVisitDialog({ open, onOpenChange, visit, leadId, propertyId, defaultDate }: VisitProps) {
  const init = () => ({
    leadId: visit?.leadId ?? leadId ?? "",
    propertyId: visit?.propertyId ?? propertyId ?? "",
    date: visit?.date ?? defaultDate ?? todayISO(),
    time: visit?.time ?? "11:00",
    assignedToId: visit?.assignedToId ?? NONE,
    notes: visit?.notes ?? "",
  });
  const [form, setForm] = useState(init);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const create = useCreateSiteVisit();
  const update = useUpdateSiteVisit();
  const assignees = useAssignees();
  const leadOptions = useLeadOptions();
  const properties = useProperties();
  const propertyOptions = (properties.data ?? []).filter((p) => p.availability === "available" || p.availability === "reserved" || p.id === form.propertyId).map((p) => ({ value: p.id, label: `${p.name} · ${p.location}` }));

  useEffect(() => {
    if (open) {
      setForm(init());
      setErrors({});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, visit?.id, leadId, propertyId]);

  const submit = () => {
    const result = validate(
      z.object({ leadId: requiredText("Customer"), propertyId: requiredText("Property"), date: dateSchema, time: timeSchema, notes: z.string().max(1000) }),
      form,
    );
    if (!result.ok) return setErrors(result.errors);
    setErrors({});
    const assignedToId = form.assignedToId === NONE ? null : form.assignedToId;
    const done = { onSuccess: () => onOpenChange(false) };
    if (visit) update.mutate({ id: visit.id, patch: { propertyId: result.data.propertyId, date: result.data.date, time: result.data.time, notes: result.data.notes, assignedToId } }, done);
    else create.mutate({ ...result.data, assignedToId }, done);
  };

  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title={visit ? "Edit site visit" : "Schedule site visit"} submitLabel={visit ? "Save changes" : "Schedule visit"} pending={create.isPending || update.isPending} onSubmit={submit}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Customer" error={errors["leadId"]} required className="sm:col-span-2">
          {(p) => (visit || leadId ? <Input {...p} readOnly value={leadOptions.find((o) => o.value === form.leadId)?.label ?? visit?.customerName ?? form.leadId} /> : <SelectField {...p} value={form.leadId} onChange={(v) => setForm((f) => ({ ...f, leadId: v }))} options={leadOptions} placeholder="Select a lead" />)}
        </Field>
        <Field label="Property" error={errors["propertyId"]} required className="sm:col-span-2">{(p) => <SelectField {...p} value={form.propertyId} onChange={(v) => setForm((f) => ({ ...f, propertyId: v }))} options={propertyOptions} placeholder="Select a property" />}</Field>
        <Field label="Visit Date" error={errors["date"]} required>{(p) => <DateField {...p} value={form.date} onChange={(v) => setForm((f) => ({ ...f, date: v }))} />}</Field>
        <Field label="Visit Time" error={errors["time"]} required>{(p) => <Input {...p} type="time" value={form.time} onChange={(e) => setForm((f) => ({ ...f, time: e.target.value }))} />}</Field>
        <Field label="Assigned Executive" className="sm:col-span-2">{(p) => <SelectField {...p} value={form.assignedToId} onChange={(v) => setForm((f) => ({ ...f, assignedToId: v }))} options={assignees} />}</Field>
        <Field label="Notes" error={errors["notes"]} className="sm:col-span-2">{(p) => <Textarea {...p} rows={3} value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} />}</Field>
      </div>
    </FormDialog>
  );
}
