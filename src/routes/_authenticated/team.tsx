import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { Pencil, Plus, TrendingUp } from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { z } from "zod";
import { DataTable, type Column } from "@/components/common/DataTable";
import { Field, SelectField } from "@/components/common/Fields";
import { FormDialog } from "@/components/common/FormDialog";
import { UserAvatar } from "@/components/common/Misc";
import { PageHeader } from "@/components/common/PageHeader";
import { Section } from "@/components/common/Section";
import { QueryState } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { pageHead } from "@/components/layout/pageHead";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { useCreateTeamMember, useTeam, useUpdateTeamMember } from "@/hooks/useWorkspace";
import type { TeamMember, TeamRole } from "@/types/team";
import { TEAM_ROLE, toOptions } from "@/utils/labels";
import { emailSchema, phoneSchema, requiredText, validate } from "@/utils/validation";

export const Route = createFileRoute("/_authenticated/team")({
  head: () => pageHead("Team Members", "Manage your sales team, roles and permissions."),
  component: TeamPage,
});

function TeamPage() {
  const { user } = useAuth();
  const team = useTeam();
  if (user?.role !== "business_owner") return <Navigate to="/dashboard" replace />;
  const [dialog, setDialog] = useState<{ member?: TeamMember } | null>(null);
  const columns: Column<TeamMember>[] = [
    { key: "name", header: "Employee Name", sortValue: (m) => m.name, cell: (m) => <span className="flex items-center gap-3"><UserAvatar name={m.name} size="sm" /><span><span className="block font-medium">{m.name}</span>{!m.active && <span className="text-xs text-muted-foreground">Inactive</span>}</span></span> },
    { key: "email", header: "Email", cell: (m) => <span className="text-muted-foreground">{m.email}</span> },
    { key: "phone", header: "Phone", cell: (m) => <span className="tabular">{m.phone}</span> },
    { key: "role", header: "Role", cell: (m) => <StatusBadge tone={TEAM_ROLE[m.role].tone}>{TEAM_ROLE[m.role].label}</StatusBadge> },
    { key: "leads", header: "Assigned Leads", sortValue: (m) => m.assignedLeads, cell: (m) => <span className="tabular">{m.assignedLeads}</span> },
    { key: "calls", header: "Calls Completed", sortValue: (m) => m.callsCompleted, cell: (m) => <span className="tabular">{m.callsCompleted}</span> },
    { key: "qualified", header: "Qualified Leads", sortValue: (m) => m.qualifiedLeads, cell: (m) => <span className="tabular">{m.qualifiedLeads}</span> },
    { key: "converted", header: "Converted Leads", sortValue: (m) => m.convertedLeads, cell: (m) => <span className="tabular">{m.convertedLeads}</span> },
    { key: "performance", header: "Performance", sortValue: (m) => m.performance, cell: (m) => <span className="flex w-28 items-center gap-2"><Progress value={m.performance} className="h-1.5" aria-label={`Performance ${m.performance}%`} /><span className="text-xs tabular">{m.performance}</span></span> },
    { key: "actions", header: "Actions", align: "right", cell: (m) => <Button variant="ghost" size="icon-sm" aria-label={`Edit ${m.name} and manage permissions`} onClick={() => setDialog({ member: m })}><Pencil /></Button> },
  ];
  return (
    <>
      <PageHeader title="Team Members" subtitle="Your sales team, their roles and what they can do." actions={<><Button asChild variant="outline"><Link to="/performance"><TrendingUp /> View Performance</Link></Button><Button onClick={() => setDialog({})}><Plus /> Add Team Member</Button></>} />
      <Section flush><QueryState query={team}>{(rows) => <DataTable columns={columns} rows={rows} rowKey={(m) => m.id} minWidth="min-w-[1200px]" emptyTitle="No team members yet" />}</QueryState></Section>
      <MemberDialog open={dialog !== null} onOpenChange={(o) => !o && setDialog(null)} {...(dialog?.member ? { member: dialog.member } : {})} />
    </>
  );
}

const schema = z.object({ name: requiredText("Name"), email: emailSchema, phone: phoneSchema });

function MemberDialog({ open, onOpenChange, member }: { open: boolean; onOpenChange: (o: boolean) => void; member?: TeamMember }) {
  const init = () => ({ name: member?.name ?? "", email: member?.email ?? "", phone: member?.phone ?? "", role: member?.role ?? ("sales_executive" as TeamRole), permissions: member?.permissions ?? [], active: member?.active ?? true, password: "" });
  const [f, setF] = useState(init);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const create = useCreateTeamMember();
  const update = useUpdateTeamMember();
  useEffect(() => { if (open) { setF(init()); setErrors({}); } }, [open, member?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const submit = () => {
    const r = validate(schema, f);
    if (!r.ok) return setErrors(r.errors);
    if (!member && f.password.length < 8) {
      setErrors({ password: "Password must contain at least 8 characters." });
      return;
    }
    if (member && f.password.length > 0 && f.password.length < 8) {
      setErrors({ password: "Password must contain at least 8 characters." });
      return;
    }
    setErrors({});
    const input = {
      ...r.data,
      role: f.role,
      active: f.active,
      ...(f.password ? { password: f.password } : {}),
    };
    const done = { onSuccess: () => onOpenChange(false) };
    if (member) update.mutate({ id: member.id, patch: input }, done);
    else create.mutate({ ...input, password: f.password }, done);
  };
  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title={member ? `Edit ${member.name}` : "Add team member"} submitLabel={member ? "Save changes" : "Add member"} pending={create.isPending || update.isPending} onSubmit={submit}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full Name" error={errors["name"]} required className="sm:col-span-2">{(p) => <Input {...p} value={f.name} onChange={(e) => setF((s) => ({ ...s, name: e.target.value }))} />}</Field>
        <Field label="Email" error={errors["email"]} required>{(p) => <Input {...p} type="email" value={f.email} onChange={(e) => setF((s) => ({ ...s, email: e.target.value }))} />}</Field>
        <Field label="Phone" error={errors["phone"]} required>{(p) => <Input {...p} type="tel" value={f.phone} onChange={(e) => setF((s) => ({ ...s, phone: e.target.value }))} />}</Field>
        <Field label="Role">{(p) => <SelectField {...p} value={f.role} onChange={(v) => setF((s) => ({ ...s, role: v }))} options={toOptions(TEAM_ROLE).filter((option) => option.value !== "business_owner")} />}</Field>
        <Field label={member ? "New Password (optional)" : "Temporary Password"} error={errors["password"]} required={!member} className="sm:col-span-2">
          {(p) => <Input {...p} type="password" autoComplete="new-password" minLength={8} value={f.password} onChange={(e) => setF((s) => ({ ...s, password: e.target.value }))} />}
        </Field>
        <div className="flex items-center gap-2 self-end pb-2"><Switch id="member-active" checked={f.active} onCheckedChange={(v) => setF((s) => ({ ...s, active: v }))} /><Label htmlFor="member-active">Active</Label></div>
      </div>
    </FormDialog>
  );
}
