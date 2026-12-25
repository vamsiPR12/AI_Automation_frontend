import { useEffect, useState } from "react";
import { z } from "zod";
import { Field, SelectField } from "@/components/common/Fields";
import { FormDialog } from "@/components/common/FormDialog";
import { Input } from "@/components/ui/input";
import { useCreateLead, useUpdateLead } from "@/hooks/useLeads";
import { useTeam } from "@/hooks/useWorkspace";
import type { Lead, LeadInput, LeadPriority, LeadSource, LeadStatus } from "@/types/lead";
import type { PropertyType } from "@/types/property";
import { BUYING_TIMELINES, CONFIGURATIONS, LEAD_PRIORITY, LEAD_SOURCE, LEAD_STATUS, PROPERTY_TYPE, PURCHASE_PURPOSES, toOptions } from "@/utils/labels";
import { emailSchema, phoneSchema, requiredText, validate } from "@/utils/validation";

const NONE = "none";
const withNone = (list: string[]) => [{ value: NONE, label: "Not specified" }, ...list.map((v) => ({ value: v, label: v }))];

const schema = z.object({
  name: requiredText("Customer name"),
  phone: phoneSchema,
  email: z.union([z.literal(""), emailSchema]),
  location: z.string().trim().max(120),
  budgetLakhs: z.string().trim().refine((v) => v === "" || (Number(v) > 0 && Number(v) < 100000), "Enter the budget in lakhs, e.g. 90"),
});

interface FormState {
  name: string; phone: string; email: string; location: string; budgetLakhs: string;
  propertyType: string; configuration: string; purchasePurpose: string; buyingTimeline: string;
  source: LeadSource; priority: LeadPriority; status: LeadStatus; assignedToId: string;
}

function initial(lead?: Lead): FormState {
  return {
    name: lead?.name ?? "", phone: lead?.phone ?? "", email: lead?.email ?? "", location: lead?.location ?? "",
    budgetLakhs: lead?.budget ? String(lead.budget / 1_00_000) : "",
    propertyType: lead?.propertyType ?? NONE, configuration: lead?.configuration ?? NONE,
    purchasePurpose: lead?.purchasePurpose ?? NONE, buyingTimeline: lead?.buyingTimeline ?? NONE,
    source: lead?.source ?? "website", priority: lead?.priority ?? "medium", status: lead?.status ?? "new",
    assignedToId: lead?.assignedToId ?? NONE,
  };
}

export function LeadFormDialog({ open, onOpenChange, lead }: { open: boolean; onOpenChange: (open: boolean) => void; lead?: Lead }) {
  const [form, setForm] = useState<FormState>(() => initial(lead));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const team = useTeam();
  const create = useCreateLead();
  const update = useUpdateLead();
  const pending = create.isPending || update.isPending;

  useEffect(() => {
    if (open) {
      setForm(initial(lead));
      setErrors({});
    }
  }, [open, lead]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));
  const text = (key: "name" | "phone" | "email" | "location" | "budgetLakhs") => (e: React.ChangeEvent<HTMLInputElement>) => set(key, e.target.value);
  const orNull = (v: string) => (v === NONE ? null : v);

  const submit = () => {
    const result = validate(schema, form);
    if (!result.ok) return setErrors(result.errors);
    setErrors({});
    const input: LeadInput = {
      name: result.data.name, phone: result.data.phone, email: result.data.email, location: result.data.location,
      budget: result.data.budgetLakhs === "" ? null : Math.round(Number(result.data.budgetLakhs) * 1_00_000),
      propertyType: orNull(form.propertyType) as PropertyType | null,
      configuration: orNull(form.configuration), purchasePurpose: orNull(form.purchasePurpose), buyingTimeline: orNull(form.buyingTimeline),
      source: form.source, priority: form.priority, status: form.status, assignedToId: orNull(form.assignedToId),
    };
    const done = { onSuccess: () => onOpenChange(false) };
    if (lead) update.mutate({ id: lead.id, patch: input }, done);
    else create.mutate(input, done);
  };

  const members = [{ value: NONE, label: "Unassigned" }, ...(team.data ?? []).filter((m) => m.active).map((m) => ({ value: m.id, label: m.name }))];

  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title={lead ? `Edit lead ${lead.id}` : "Add lead"} description="Capture the enquiry details. Fields the customer hasn't shared can stay empty." submitLabel={lead ? "Save changes" : "Add lead"} pending={pending} onSubmit={submit} wide>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Customer Name" error={errors["name"]} required>{(p) => <Input {...p} value={form.name} onChange={text("name")} />}</Field>
        <Field label="Phone Number" error={errors["phone"]} required>{(p) => <Input {...p} type="tel" placeholder="+91 98480 12345" value={form.phone} onChange={text("phone")} />}</Field>
        <Field label="Email" error={errors["email"]}>{(p) => <Input {...p} type="email" value={form.email} onChange={text("email")} />}</Field>
        <Field label="Preferred Location" error={errors["location"]}>{(p) => <Input {...p} placeholder="e.g. Gachibowli" value={form.location} onChange={text("location")} />}</Field>
        <Field label="Property Type">{(p) => <SelectField {...p} value={form.propertyType} onChange={(v) => set("propertyType", v)} options={[{ value: NONE, label: "Not specified" }, ...toOptions(PROPERTY_TYPE)]} />}</Field>
        <Field label="Configuration">{(p) => <SelectField {...p} value={form.configuration} onChange={(v) => set("configuration", v)} options={withNone(CONFIGURATIONS)} />}</Field>
        <Field label="Budget (₹ lakhs)" error={errors["budgetLakhs"]} hint="100 lakhs = ₹1 Cr">{(p) => <Input {...p} inputMode="decimal" placeholder="e.g. 90" value={form.budgetLakhs} onChange={text("budgetLakhs")} />}</Field>
        <Field label="Buying Timeline">{(p) => <SelectField {...p} value={form.buyingTimeline} onChange={(v) => set("buyingTimeline", v)} options={withNone(BUYING_TIMELINES)} />}</Field>
        <Field label="Purchase Purpose">{(p) => <SelectField {...p} value={form.purchasePurpose} onChange={(v) => set("purchasePurpose", v)} options={withNone(PURCHASE_PURPOSES)} />}</Field>
        <Field label="Lead Source">{(p) => <SelectField {...p} value={form.source} onChange={(v) => set("source", v)} options={toOptions(LEAD_SOURCE)} />}</Field>
        <Field label="Priority">{(p) => <SelectField {...p} value={form.priority} onChange={(v) => set("priority", v)} options={toOptions(LEAD_PRIORITY)} />}</Field>
        <Field label="Status">{(p) => <SelectField {...p} value={form.status} onChange={(v) => set("status", v)} options={toOptions(LEAD_STATUS)} />}</Field>
        <Field label="Assigned To" className="sm:col-span-2">{(p) => <SelectField {...p} value={form.assignedToId} onChange={(v) => set("assignedToId", v)} options={members} />}</Field>
      </div>
    </FormDialog>
  );
}
