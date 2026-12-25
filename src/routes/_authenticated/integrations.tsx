import { createFileRoute } from "@tanstack/react-router";
import { Globe, Building2, Mail, MessageCircle, Phone, type LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { z } from "zod";
import { Field } from "@/components/common/Fields";
import { FormDialog } from "@/components/common/FormDialog";
import { PageHeader } from "@/components/common/PageHeader";
import { QueryState } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { pageHead } from "@/components/layout/pageHead";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useConfigureIntegration, useDisconnectIntegration, useIntegrations } from "@/hooks/useWorkspace";
import type { Integration, IntegrationKey } from "@/types/workspace";
import { relativeTime } from "@/utils/formatters";
import { INTEGRATION_STATUS } from "@/utils/labels";
import { requiredText, validate } from "@/utils/validation";

export const Route = createFileRoute("/_authenticated/integrations")({
  head: () => pageHead("Integrations", "Telephony, WhatsApp, email, website lead capture and property portals."),
  component: IntegrationsPage,
});

const ICONS: Record<IntegrationKey, LucideIcon> = { telephony: Phone, whatsapp: MessageCircle, email: Mail, website_lead_capture: Globe, property_portals: Building2 };

function IntegrationsPage() {
  const integrations = useIntegrations();
  const disconnect = useDisconnectIntegration();
  const configure = useConfigureIntegration();
  const [editing, setEditing] = useState<Integration | null>(null);
  const [form, setForm] = useState({ provider: "", identifier: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  useEffect(() => { if (editing) { setForm({ provider: editing.provider ?? "", identifier: "" }); setErrors({}); } }, [editing]);

  const submit = () => {
    const r = validate(z.object({ provider: requiredText("Provider"), identifier: requiredText("Account ID", 200) }), form);
    if (!r.ok) return setErrors(r.errors);
    if (editing) configure.mutate({ key: editing.key, ...r.data }, { onSuccess: () => setEditing(null) });
  };

  return (
    <>
      <PageHeader title="Integrations" subtitle="Connection status is always what the backend reports. Nothing is shown as connected until it confirms." />
      <QueryState query={integrations} rows={5}>
        {(list) => (
          <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {list.map((i) => {
              const Icon = ICONS[i.key];
              const meta = INTEGRATION_STATUS[i.status];
              return (
                <li key={i.key} className="flex flex-col rounded-xl border bg-card p-5 shadow-card">
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex size-10 items-center justify-center rounded-lg bg-primary-soft text-primary"><Icon className="size-5" aria-hidden /></span>
                    <StatusBadge tone={meta.tone} dot>{meta.label}</StatusBadge>
                  </div>
                  <h2 className="mt-3 text-sm font-semibold">{i.name}</h2>
                  <p className="mt-1 flex-1 text-sm text-muted-foreground">{i.description}</p>
                  <p className="mt-3 text-xs text-muted-foreground">{i.provider ? `Provider: ${i.provider}` : "No provider configured"}{i.lastSyncedAt ? ` · Synced ${relativeTime(i.lastSyncedAt)}` : ""}</p>
                  <div className="mt-4 flex gap-2">
                    <Button size="sm" variant={i.status === "connected" ? "outline" : "default"} onClick={() => setEditing(i)}>{i.status === "disconnected" ? "Configure" : "Edit configuration"}</Button>
                    {i.status !== "disconnected" && <Button size="sm" variant="ghost" disabled={disconnect.isPending} onClick={() => disconnect.mutate(i.key)}>Disconnect</Button>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </QueryState>
      <FormDialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)} title={`Configure ${editing?.name ?? ""}`} description="Credentials are entered and stored on your backend. This sends the provider details only." submitLabel="Submit configuration" pending={configure.isPending} onSubmit={submit}>
        <div className="space-y-4">
          <Field label="Provider" error={errors["provider"]} required>{(p) => <Input {...p} value={form.provider} onChange={(e) => setForm((f) => ({ ...f, provider: e.target.value }))} />}</Field>
          <Field label="Account ID" error={errors["identifier"]} required hint="A public identifier, never a secret key">{(p) => <Input {...p} value={form.identifier} onChange={(e) => setForm((f) => ({ ...f, identifier: e.target.value }))} />}</Field>
        </div>
      </FormDialog>
    </>
  );
}
