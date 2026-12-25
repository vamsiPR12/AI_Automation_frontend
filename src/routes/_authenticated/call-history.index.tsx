import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";
import { DataTable, type Column } from "@/components/common/DataTable";
import { DateField, FilterSelect, SearchInput } from "@/components/common/Fields";
import { PageHeader } from "@/components/common/PageHeader";
import { pageFrom, stringSearch } from "@/components/common/search";
import { Section } from "@/components/common/Section";
import { QueryState } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { pageHead } from "@/components/layout/pageHead";
import { Button } from "@/components/ui/button";
import { useCalls } from "@/hooks/useCalls";
import type { Call } from "@/types/call";
import { formatDateTime, formatDuration } from "@/utils/formatters";
import { ANALYSIS_STATUS, CALL_OUTCOME, CALL_STATUS, CALL_TYPE, toOptions } from "@/utils/labels";

const FILTERS = ["q", "type", "status", "agent", "analysis", "from", "page"] as const;

export const Route = createFileRoute("/_authenticated/call-history/")({
  validateSearch: stringSearch(FILTERS),
  head: () => pageHead("Call History", "Every human and AI call with its recording, transcript and analysis status."),
  component: CallHistoryPage,
});

function CallHistoryPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const go = useNavigate();
  const calls = useCalls();
  const setFilter = (patch: Partial<Record<(typeof FILTERS)[number], string | undefined>>) =>
    void navigate({ search: (prev) => ({ ...prev, page: undefined, ...patch }), replace: true });

  const agents = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of calls.data ?? []) map.set(c.agentId, c.agentName);
    return [...map].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label));
  }, [calls.data]);

  const filtered = useMemo(() => {
    const q = search.q?.toLowerCase();
    return (calls.data ?? []).filter((c) => {
      if (q && !`${c.leadName} ${c.phone} ${c.id}`.toLowerCase().includes(q)) return false;
      if (search.type && c.type !== search.type) return false;
      if (search.status && c.status !== search.status) return false;
      if (search.agent && c.agentId !== search.agent) return false;
      if (search.analysis && c.analysisStatus !== search.analysis) return false;
      if (search.from && c.startedAt.slice(0, 10) < search.from) return false;
      return true;
    });
  }, [calls.data, search]);
  const active = FILTERS.filter((k) => k !== "page" && search[k]).length;

  const columns: Column<Call>[] = [
    { key: "id", header: "Call ID", cell: (c) => <span className="font-medium tabular text-muted-foreground">{c.id}</span> },
    { key: "customer", header: "Customer", sortValue: (c) => c.leadName, cell: (c) => <span className="font-medium">{c.leadName}</span> },
    { key: "phone", header: "Phone Number", cell: (c) => <span className="tabular">{c.phone}</span> },
    { key: "type", header: "Call Type", cell: (c) => <StatusBadge tone={CALL_TYPE[c.type].tone}>{CALL_TYPE[c.type].label}</StatusBadge> },
    { key: "date", header: "Date", sortValue: (c) => c.startedAt, cell: (c) => formatDateTime(c.startedAt) },
    { key: "duration", header: "Duration", sortValue: (c) => c.durationSec, cell: (c) => <span className="tabular">{formatDuration(c.durationSec)}</span> },
    { key: "status", header: "Status", cell: (c) => <StatusBadge tone={CALL_STATUS[c.status].tone} dot>{CALL_STATUS[c.status].label}</StatusBadge> },
    { key: "agent", header: "Agent / Executive", sortValue: (c) => c.agentName, cell: (c) => c.agentName },
    { key: "analysis", header: "Analysis Status", cell: (c) => <StatusBadge tone={ANALYSIS_STATUS[c.analysisStatus].tone}>{ANALYSIS_STATUS[c.analysisStatus].label}</StatusBadge> },
    { key: "outcome", header: "Lead Outcome", cell: (c) => (c.outcome ? <StatusBadge tone={CALL_OUTCOME[c.outcome].tone}>{CALL_OUTCOME[c.outcome].label}</StatusBadge> : <span className="text-muted-foreground">—</span>) },
  ];

  return (
    <>
      <PageHeader title="Call History" subtitle="Human and AI calls, with recording, transcript and analysis for each." />
      <Section flush>
        <div className="flex flex-wrap items-center gap-2 border-b p-3">
          <SearchInput value={search.q ?? ""} onChange={(v) => setFilter({ q: v || undefined })} placeholder="Search customer, phone or call ID" className="w-full sm:w-72" />
          <FilterSelect label="Call Type" value={search.type} onChange={(v) => setFilter({ type: v })} options={toOptions(CALL_TYPE)} />
          <FilterSelect label="Status" value={search.status} onChange={(v) => setFilter({ status: v })} options={toOptions(CALL_STATUS)} />
          <FilterSelect label="Agent / Executive" value={search.agent} onChange={(v) => setFilter({ agent: v })} options={agents} />
          <FilterSelect label="Analysis" value={search.analysis} onChange={(v) => setFilter({ analysis: v })} options={toOptions(ANALYSIS_STATUS)} />
          <DateField value={search.from ?? ""} onChange={(v) => setFilter({ from: v || undefined })} placeholder="From date" clearable aria-label="From date" className="w-auto" />
          {active > 0 && <Button variant="ghost" size="sm" onClick={() => void navigate({ search: {}, replace: true })}>Clear filters ({active})</Button>}
        </div>
        <QueryState query={calls} rows={8}>
          {() => (
            <DataTable
              columns={columns}
              rows={filtered}
              rowKey={(c) => c.id}
              rowLabel={(c) => `Open call ${c.id}`}
              onRowClick={(c) => void go({ to: "/call-history/$callId", params: { callId: c.id } })}
              page={pageFrom(search.page)}
              onPageChange={(p) => void navigate({ search: (prev) => ({ ...prev, page: p > 1 ? String(p) : undefined }), replace: true })}
              minWidth="min-w-[1280px]"
              initialSort={{ key: "date", dir: "desc" }}
              emptyTitle={active > 0 ? "No calls match these filters" : "No calls yet"}
              emptyDescription={active > 0 ? "Try removing a filter." : "Calls will appear here once they are made."}
            />
          )}
        </QueryState>
      </Section>
    </>
  );
}
