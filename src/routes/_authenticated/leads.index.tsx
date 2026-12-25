import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CheckCircle2, Download, MoreHorizontal, Pencil, Phone, Plus, Target, Trash2, Upload, UserPlus, Users, XCircle, PhoneCall } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { DataTable, type Column } from "@/components/common/DataTable";
import { DateField, FilterSelect, SearchInput } from "@/components/common/Fields";
import { ConfirmDialog, PriorityBadge, ScoreBadge } from "@/components/common/Misc";
import { PageHeader } from "@/components/common/PageHeader";
import { pageFrom, stringSearch } from "@/components/common/search";
import { Section } from "@/components/common/Section";
import { StatCard } from "@/components/common/StatCard";
import { QueryState } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { pageHead } from "@/components/layout/pageHead";
import { ImportLeadsDialog } from "@/components/leads/ImportLeadsDialog";
import { LeadFormDialog } from "@/components/leads/LeadFormDialog";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useDeleteLead, useLeads } from "@/hooks/useLeads";
import { useTeam } from "@/hooks/useWorkspace";
import type { Lead } from "@/types/lead";
import { downloadTextFile, toCsv } from "@/utils/csv";
import { formatDate, formatINR, todayISO } from "@/utils/formatters";
import { LEAD_PRIORITY, LEAD_SOURCE, LEAD_STATUS, PROPERTY_TYPE, toOptions } from "@/utils/labels";

const FILTERS = ["q", "status", "source", "location", "type", "budget", "priority", "assigned", "from", "page"] as const;

export const Route = createFileRoute("/_authenticated/leads/")({
  validateSearch: stringSearch(FILTERS),
  head: () => pageHead("Leads", "Manage, track and convert your real estate enquiries."),
  component: LeadsPage,
});

const BUDGETS = [
  { value: "u75", label: "Under ₹75 Lakhs", test: (b: number) => b < 75_00_000 },
  { value: "75-150", label: "₹75 Lakhs – ₹1.5 Cr", test: (b: number) => b >= 75_00_000 && b < 1_50_00_000 },
  { value: "150-300", label: "₹1.5 Cr – ₹3 Cr", test: (b: number) => b >= 1_50_00_000 && b < 3_00_00_000 },
  { value: "300+", label: "Above ₹3 Cr", test: (b: number) => b >= 3_00_00_000 },
];

function LeadsPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const go = useNavigate();
  const leads = useLeads();
  const team = useTeam();
  const remove = useDeleteLead();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Lead | undefined>();
  const [importOpen, setImportOpen] = useState(false);
  const [deleting, setDeleting] = useState<Lead | null>(null);

  const setFilter = (patch: Partial<Record<(typeof FILTERS)[number], string | undefined>>) =>
    void navigate({ search: (prev) => ({ ...prev, page: undefined, ...patch }), replace: true });
  const memberName = (id: string | null) => team.data?.find((m) => m.id === id)?.name ?? "Unassigned";

  const filtered = useMemo(() => {
    const q = search.q?.toLowerCase();
    const budget = BUDGETS.find((b) => b.value === search.budget);
    return (leads.data ?? []).filter((l) => {
      if (q && !`${l.name} ${l.id} ${l.phone} ${l.email} ${l.location}`.toLowerCase().includes(q)) return false;
      if (search.status && l.status !== search.status) return false;
      if (search.source && l.source !== search.source) return false;
      if (search.location && l.location !== search.location) return false;
      if (search.type && l.propertyType !== search.type) return false;
      if (search.priority && l.priority !== search.priority) return false;
      if (search.assigned && (l.assignedToId ?? "unassigned") !== search.assigned) return false;
      if (budget && (l.budget === null || !budget.test(l.budget))) return false;
      if (search.from && l.createdAt.slice(0, 10) < search.from) return false;
      return true;
    });
  }, [leads.data, search]);

  const activeFilters = FILTERS.filter((k) => k !== "page" && search[k]).length;
  const locations = [...new Set((leads.data ?? []).map((l) => l.location).filter(Boolean))].sort();

  const exportCsv = () => {
    if (filtered.length === 0) {
      toast.info("There are no leads to export with the current filters.");
      return;
    }
    downloadTextFile(
      `leads-${todayISO()}.csv`,
      toCsv(
        ["Lead ID", "Customer Name", "Phone", "Email", "Preferred Location", "Property Type", "Budget (INR)", "Source", "Score", "Priority", "Status", "Assigned To", "Created"],
        filtered.map((l) => [l.id, l.name, l.phone, l.email, l.location, l.propertyType ? PROPERTY_TYPE[l.propertyType].label : "", l.budget, LEAD_SOURCE[l.source].label, l.score, LEAD_PRIORITY[l.priority].label, LEAD_STATUS[l.status].label, memberName(l.assignedToId), l.createdAt.slice(0, 10)]),
      ),
    );
    toast.success(`${filtered.length} leads exported`);
  };

  const columns: Column<Lead>[] = [
    { key: "id", header: "Lead ID", sortValue: (l) => l.id, cell: (l) => <span className="font-medium tabular text-muted-foreground">{l.id}</span> },
    { key: "name", header: "Customer Name", sortValue: (l) => l.name, cell: (l) => <span className="font-medium">{l.name}</span> },
    { key: "phone", header: "Phone Number", cell: (l) => <span className="tabular">{l.phone}</span> },
    { key: "email", header: "Email", cell: (l) => <span className="text-muted-foreground">{l.email || "—"}</span> },
    { key: "location", header: "Preferred Location", sortValue: (l) => l.location, cell: (l) => l.location || "—" },
    { key: "type", header: "Property Type", cell: (l) => (l.propertyType ? PROPERTY_TYPE[l.propertyType].label : <span className="text-muted-foreground">Not specified</span>) },
    { key: "budget", header: "Budget", sortValue: (l) => l.budget ?? 0, cell: (l) => <span className="tabular">{l.budget === null ? <span className="text-muted-foreground">Not specified</span> : formatINR(l.budget)}</span> },
    { key: "source", header: "Lead Source", cell: (l) => LEAD_SOURCE[l.source].label },
    { key: "score", header: "Lead Score", sortValue: (l) => l.score, cell: (l) => <ScoreBadge score={l.score} /> },
    { key: "priority", header: "Priority", cell: (l) => <PriorityBadge priority={l.priority} /> },
    { key: "status", header: "Status", sortValue: (l) => LEAD_STATUS[l.status].label, cell: (l) => <StatusBadge tone={LEAD_STATUS[l.status].tone} dot>{LEAD_STATUS[l.status].label}</StatusBadge> },
    { key: "assigned", header: "Assigned To", cell: (l) => memberName(l.assignedToId) },
    { key: "created", header: "Created Date", sortValue: (l) => l.createdAt, cell: (l) => <span className="text-muted-foreground">{formatDate(l.createdAt)}</span> },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      cell: (l) => (
        <div onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${l.name}`}><MoreHorizontal /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => void go({ to: "/leads/$leadId", params: { leadId: l.id } })}><Users /> View profile</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => void go({ to: "/calling", search: { lead: l.id } })}><Phone /> Call customer</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => { setEditing(l); setFormOpen(true); }}><Pencil /> Edit lead</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-danger focus:text-danger" onSelect={() => setDeleting(l)}><Trash2 /> Delete</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ];

  const count = (status: Lead["status"]) => (leads.data ?? []).filter((l) => l.status === status).length;

  return (
    <>
      <PageHeader
        title="Leads Management"
        subtitle="Manage, track and convert your real estate enquiries."
        actions={
          <>
            <Button variant="outline" onClick={() => setImportOpen(true)}><Upload /> Import Leads</Button>
            <Button variant="outline" onClick={exportCsv}><Download /> Export Leads</Button>
            <Button onClick={() => { setEditing(undefined); setFormOpen(true); }}><Plus /> Add Lead</Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Total Leads" value={leads.data?.length ?? "—"} icon={Users} />
        <StatCard label="New Leads" value={leads.data ? count("new") : "—"} icon={UserPlus} tone="info" />
        <StatCard label="Contacted" value={leads.data ? count("contacted") : "—"} icon={PhoneCall} tone="neutral" />
        <StatCard label="Qualified" value={leads.data ? count("qualified") : "—"} icon={Target} tone="ai" />
        <StatCard label="Converted" value={leads.data ? count("converted") : "—"} icon={CheckCircle2} tone="success" />
        <StatCard label="Lost" value={leads.data ? count("lost") : "—"} icon={XCircle} tone="danger" />
      </div>

      <Section flush>
        <div className="flex flex-wrap items-center gap-2 border-b p-3">
          <SearchInput value={search.q ?? ""} onChange={(v) => setFilter({ q: v || undefined })} placeholder="Search name, phone, ID or location" className="w-full sm:w-72" />
          <FilterSelect label="Status" value={search.status} onChange={(v) => setFilter({ status: v })} options={toOptions(LEAD_STATUS)} />
          <FilterSelect label="Source" value={search.source} onChange={(v) => setFilter({ source: v })} options={toOptions(LEAD_SOURCE)} />
          <FilterSelect label="Location" value={search.location} onChange={(v) => setFilter({ location: v })} options={locations.map((l) => ({ value: l, label: l }))} />
          <FilterSelect label="Property Type" value={search.type} onChange={(v) => setFilter({ type: v })} options={toOptions(PROPERTY_TYPE)} />
          <FilterSelect label="Budget" value={search.budget} onChange={(v) => setFilter({ budget: v })} options={BUDGETS.map(({ value, label }) => ({ value, label }))} />
          <FilterSelect label="Priority" value={search.priority} onChange={(v) => setFilter({ priority: v })} options={toOptions(LEAD_PRIORITY)} />
          <FilterSelect label="Assigned" value={search.assigned} onChange={(v) => setFilter({ assigned: v })} options={[{ value: "unassigned", label: "Unassigned" }, ...(team.data ?? []).map((m) => ({ value: m.id, label: m.name }))]} />
          <DateField value={search.from ?? ""} onChange={(v) => setFilter({ from: v || undefined })} placeholder="Created from" clearable aria-label="Created from date" className="w-auto" />
          {activeFilters > 0 && (
            <Button variant="ghost" size="sm" onClick={() => void navigate({ search: {}, replace: true })}>Clear filters ({activeFilters})</Button>
          )}
        </div>
        <QueryState query={leads} rows={8}>
          {() => (
            <DataTable
              columns={columns}
              rows={filtered}
              rowKey={(l) => l.id}
              rowLabel={(l) => `Open lead ${l.name}`}
              onRowClick={(l) => void go({ to: "/leads/$leadId", params: { leadId: l.id } })}
              page={pageFrom(search.page)}
              onPageChange={(p) => void navigate({ search: (prev) => ({ ...prev, page: p > 1 ? String(p) : undefined }), replace: true })}
              minWidth="min-w-[1500px]"
              initialSort={{ key: "created", dir: "desc" }}
              emptyTitle={activeFilters > 0 ? "No leads match these filters" : "No leads yet"}
              emptyDescription={activeFilters > 0 ? "Try removing a filter or changing your search." : "Add your first lead or import a CSV file."}
            />
          )}
        </QueryState>
      </Section>

      <LeadFormDialog open={formOpen} onOpenChange={setFormOpen} {...(editing ? { lead: editing } : {})} />
      <ImportLeadsDialog open={importOpen} onOpenChange={setImportOpen} />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.name ?? "lead"}?`}
        description="This removes the lead with its calls, follow-ups and site visits. This cannot be undone."
        confirmLabel="Delete lead"
        destructive
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
      />
    </>
  );
}
