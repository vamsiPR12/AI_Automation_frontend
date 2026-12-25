import { Download, FileUp } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { FormDialog } from "@/components/common/FormDialog";
import { Button } from "@/components/ui/button";
import { useImportLeads } from "@/hooks/useLeads";
import type { LeadInput, LeadSource } from "@/types/lead";
import { downloadTextFile, parseCsv, toCsv } from "@/utils/csv";
import { LEAD_SOURCE } from "@/utils/labels";

const HEADERS = ["name", "phone", "email", "location", "source"];
const MAX_ROWS = 500;

function toLeads(text: string): { leads: LeadInput[]; skipped: number; error?: string } {
  const rows = parseCsv(text);
  const header = rows[0]?.map((h) => h.trim().toLowerCase());
  if (!header || !header.includes("name") || !header.includes("phone")) {
    return { leads: [], skipped: 0, error: 'The file needs a header row with at least "name" and "phone" columns.' };
  }
  const col = (row: string[], key: string) => (row[header.indexOf(key)] ?? "").trim();
  const leads: LeadInput[] = [];
  let skipped = 0;
  for (const row of rows.slice(1, MAX_ROWS + 1)) {
    const name = col(row, "name").slice(0, 120);
    const phone = col(row, "phone");
    if (!name || !/^\+?[\d\s-]{10,16}$/.test(phone)) {
      skipped++;
      continue;
    }
    const source = col(row, "source").toLowerCase().replace(/\s+/g, "_");
    leads.push({
      name, phone, email: col(row, "email").slice(0, 255), location: col(row, "location").slice(0, 120),
      source: source in LEAD_SOURCE ? (source as LeadSource) : "unknown",
      propertyType: null, configuration: null, budget: null, purchasePurpose: null, buyingTimeline: null,
      priority: "medium", status: "new", assignedToId: null,
    });
  }
  return { leads, skipped: skipped + Math.max(0, rows.length - 1 - MAX_ROWS) };
}

export function ImportLeadsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState("");
  const [parsed, setParsed] = useState<ReturnType<typeof toLeads> | null>(null);
  const importLeads = useImportLeads();

  useEffect(() => {
    if (open) {
      setFileName("");
      setParsed(null);
    }
  }, [open]);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setFileName(file.name);
    if (file.size > 2_000_000) return setParsed({ leads: [], skipped: 0, error: "The file is larger than 2 MB." });
    setParsed(toLeads(await file.text()));
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Import leads"
      description="Upload a CSV file with one lead per row."
      submitLabel={parsed?.leads.length ? `Import ${parsed.leads.length} leads` : "Import"}
      pending={importLeads.isPending}
      onSubmit={() => {
        if (parsed?.leads.length) importLeads.mutate(parsed.leads, { onSuccess: () => onOpenChange(false) });
      }}
    >
      <div className="space-y-3">
        <input ref={input} type="file" accept=".csv,text/csv" className="sr-only" aria-label="CSV file" onChange={(e) => void onFile(e.target.files?.[0])} />
        <button type="button" onClick={() => input.current?.click()} className="flex w-full flex-col items-center rounded-lg border border-dashed px-4 py-8 text-center hover:bg-muted/50 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring">
          <FileUp className="size-6 text-muted-foreground" aria-hidden />
          <span className="mt-2 text-sm font-medium">{fileName || "Choose a CSV file"}</span>
          <span className="text-xs text-muted-foreground">Columns: {HEADERS.join(", ")} · up to {MAX_ROWS} rows</span>
        </button>
        {parsed?.error && <p role="alert" className="text-sm text-danger">{parsed.error}</p>}
        {parsed && !parsed.error && (
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">{parsed.leads.length}</span> leads ready to import
            {parsed.skipped > 0 && <>, {parsed.skipped} rows skipped (missing name or invalid phone)</>}.
          </p>
        )}
        <Button type="button" variant="link" className="h-auto p-0" onClick={() => downloadTextFile("lead-import-template.csv", toCsv(HEADERS, [["Customer Name", "+91 98480 12345", "customer@example.com", "Gachibowli", "website"]]))}>
          <Download /> Download CSV template
        </Button>
      </div>
    </FormDialog>
  );
}
