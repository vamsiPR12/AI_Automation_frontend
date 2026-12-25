import { createFileRoute } from "@tanstack/react-router";
import { Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { DataTable, type Column } from "@/components/common/DataTable";
import { FilterSelect, SelectField } from "@/components/common/Fields";
import { ConfirmDialog } from "@/components/common/Misc";
import { PageHeader } from "@/components/common/PageHeader";
import { stringSearch } from "@/components/common/search";
import { Section } from "@/components/common/Section";
import { QueryState } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { pageHead } from "@/components/layout/pageHead";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useDeleteDocument, useDocuments, useSetDocumentActive, useUploadDocument } from "@/hooks/useWorkspace";
import type { KnowledgeDocument, KnowledgeSection } from "@/types/workspace";
import { formatDate, formatFileSize } from "@/utils/formatters";
import { DOCUMENT_STATUS, KNOWLEDGE_SECTION, toOptions } from "@/utils/labels";

export const Route = createFileRoute("/_authenticated/knowledge-base")({
  validateSearch: stringSearch(["section"] as const),
  head: () => pageHead("Knowledge Base", "Verified company documents the AI uses to answer property questions."),
  component: KnowledgeBasePage,
});

const MAX_BYTES = 20 * 1024 * 1024;

function KnowledgeBasePage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const docs = useDocuments();
  const upload = useUploadDocument();
  const setActive = useSetDocumentActive();
  const remove = useDeleteDocument();
  const input = useRef<HTMLInputElement>(null);
  const [section, setSection] = useState<KnowledgeSection>("company_profile");
  const [deleting, setDeleting] = useState<KnowledgeDocument | null>(null);

  const onFile = (file: File | undefined) => {
    if (!file) return;
    if (!/\.(pdf|docx|txt)$/i.test(file.name)) return void toast.error("Only PDF, DOCX and TXT files are supported.");
    if (file.size > MAX_BYTES) return void toast.error("The file is larger than 20 MB.");
    upload.mutate({ file, section });
  };

  const columns: Column<KnowledgeDocument>[] = [
    { key: "name", header: "Document Name", sortValue: (d) => d.name, cell: (d) => <span className="font-medium">{d.name}</span> },
    { key: "type", header: "Document Type", cell: (d) => d.fileType },
    { key: "section", header: "Section", cell: (d) => KNOWLEDGE_SECTION[d.section] },
    { key: "date", header: "Upload Date", sortValue: (d) => d.uploadedAt, cell: (d) => formatDate(d.uploadedAt) },
    { key: "size", header: "File Size", sortValue: (d) => d.sizeBytes, cell: (d) => <span className="tabular">{formatFileSize(d.sizeBytes)}</span> },
    { key: "status", header: "Processing Status", cell: (d) => <StatusBadge tone={DOCUMENT_STATUS[d.status].tone} dot>{DOCUMENT_STATUS[d.status].label}</StatusBadge> },
    { key: "active", header: "Active", cell: (d) => <Switch checked={d.active} aria-label={`${d.name} active`} onCheckedChange={(v) => setActive.mutate({ id: d.id, active: v })} /> },
    { key: "actions", header: "Actions", align: "right", cell: (d) => <Button variant="ghost" size="icon-sm" aria-label={`Delete ${d.name}`} onClick={() => setDeleting(d)}><Trash2 /></Button> },
  ];

  return (
    <>
      <PageHeader title="Knowledge Base" subtitle="Verified company information the AI uses to answer property questions." />
      <Section title="Upload document" description="PDF, DOCX or TXT up to 20 MB. Parsing and indexing happen in the backend; this page shows the status it reports.">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <SelectField aria-label="Section" className="sm:w-72" value={section} onChange={setSection} options={toOptions(KNOWLEDGE_SECTION)} />
          <input ref={input} type="file" accept=".pdf,.docx,.txt" className="sr-only" aria-label="Document file" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
          <Button disabled={upload.isPending} onClick={() => input.current?.click()}><Upload /> Upload Document</Button>
        </div>
      </Section>
      <Section flush>
        <div className="border-b p-3">
          <FilterSelect label="Section" value={search.section} onChange={(v) => void navigate({ search: { section: v }, replace: true })} options={toOptions(KNOWLEDGE_SECTION)} />
        </div>
        <QueryState query={docs}>
          {(rows) => <DataTable columns={columns} rows={rows.filter((d) => !search.section || d.section === search.section)} rowKey={(d) => d.id} minWidth="min-w-[1000px]" emptyTitle="No documents" emptyDescription="Upload a document to this section." />}
        </QueryState>
      </Section>
      <ConfirmDialog open={deleting !== null} onOpenChange={(o) => !o && setDeleting(null)} title={`Delete ${deleting?.name ?? "document"}?`} description="The AI will no longer use this document." confirmLabel="Delete document" destructive onConfirm={() => deleting && remove.mutate(deleting.id, { onSettled: () => setDeleting(null) })} />
    </>
  );
}
