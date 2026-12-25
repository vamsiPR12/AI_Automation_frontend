import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, CalendarPlus, Check, MapPin, Trash2 } from "lucide-react";
import { useState } from "react";
import { SelectField } from "@/components/common/Fields";
import { ConfirmDialog, ScoreBadge } from "@/components/common/Misc";
import { DetailRow, Section } from "@/components/common/Section";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { SiteVisitDialog } from "@/components/followups/ScheduleDialogs";
import { pageHead } from "@/components/layout/pageHead";
import { Button } from "@/components/ui/button";
import { useLeads } from "@/hooks/useLeads";
import { useDeleteProperty, useProperty, useUpdateProperty } from "@/hooks/useProperties";
import { useSiteVisits } from "@/hooks/useWorkspace";
import type { Availability } from "@/types/property";
import { formatDate, formatINR, formatNumber, formatTime } from "@/utils/formatters";
import { AVAILABILITY, PROPERTY_TYPE, VISIT_STATUS, toOptions } from "@/utils/labels";

export const Route = createFileRoute("/_authenticated/properties/$propertyId")({
  head: ({ params }) => pageHead(`Property ${params.propertyId}`, "Property details, pricing, amenities, interested leads and scheduled visits."),
  component: PropertyDetailPage,
});

function PropertyDetailPage() {
  const { propertyId } = Route.useParams();
  const navigate = useNavigate();
  const query = useProperty(propertyId);
  const visits = useSiteVisits();
  const leads = useLeads();
  const update = useUpdateProperty();
  const remove = useDeleteProperty();
  const [image, setImage] = useState(0);
  const [visitOpen, setVisitOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (query.isPending) return <LoadingBlock rows={8} />;
  if (query.isError) return <Section><ErrorState error={query.error} onRetry={() => void query.refetch()} /><div className="pb-4 text-center"><Button asChild variant="outline"><Link to="/properties"><ArrowLeft /> Back to properties</Link></Button></div></Section>;
  const p = query.data;
  const propertyVisits = (visits.data ?? []).filter((v) => v.propertyId === p.id);
  const visitLeadIds = new Set(propertyVisits.map((v) => v.leadId));
  const interested = (leads.data ?? []).filter((l) => visitLeadIds.has(l.id) || (l.propertyType === p.type && l.location === p.location && !["converted", "lost"].includes(l.status))).slice(0, 8);

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-2">
          <Button asChild variant="ghost" size="icon" aria-label="Back to properties"><Link to="/properties"><ArrowLeft /></Link></Button>
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-semibold tracking-tight">{p.name}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground"><MapPin className="size-4" aria-hidden />{p.address}, {p.city} · {p.id}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <SelectField<Availability> aria-label="Availability" className="w-auto min-w-[9rem]" value={p.availability} onChange={(v) => v !== p.availability && update.mutate({ id: p.id, patch: { availability: v } })} options={toOptions(AVAILABILITY)} />
          <Button onClick={() => setVisitOpen(true)}><CalendarPlus /> Schedule Visit</Button>
          <Button variant="outline" className="text-danger hover:text-danger" onClick={() => setDeleting(true)}><Trash2 /> Delete</Button>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          <Section flush>
            {p.images.length === 0 ? <EmptyState title="No images" /> : (
              <>
                <img src={p.images[Math.min(image, p.images.length - 1)]} alt={p.name} width={1200} height={800} className="aspect-[16/9] w-full rounded-t-xl object-cover" />
                {p.images.length > 1 && (
                  <div className="flex gap-2 p-3">
                    {p.images.map((src, i) => (
                      <button key={src} type="button" aria-label={`Show image ${i + 1}`} aria-pressed={i === image} onClick={() => setImage(i)} className={`overflow-hidden rounded-md border-2 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring ${i === image ? "border-primary" : "border-transparent"}`}>
                        <img src={src} alt="" loading="lazy" className="h-14 w-20 object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </Section>
          <Section title="Description"><p className="text-sm text-muted-foreground">{p.description || "No description added."}</p></Section>
          <Section title="Amenities">
            {p.amenities.length === 0 ? <p className="text-sm text-muted-foreground">No amenities listed.</p> : (
              <ul className="grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-3">{p.amenities.map((a) => <li key={a} className="flex items-center gap-2"><Check className="size-4 text-success" aria-hidden />{a}</li>)}</ul>
            )}
          </Section>
        </div>
        <div className="space-y-5">
          <Section title="Pricing and details">
            <p className="text-2xl font-semibold tabular">{formatINR(p.price)}</p>
            <dl className="mt-2 divide-y">
              <DetailRow label="Availability"><StatusBadge tone={AVAILABILITY[p.availability].tone} dot>{AVAILABILITY[p.availability].label}</StatusBadge></DetailRow>
              <DetailRow label="Property type">{PROPERTY_TYPE[p.type].label}</DetailRow>
              <DetailRow label="Bedrooms">{p.bedrooms || "—"}</DetailRow>
              <DetailRow label="Bathrooms">{p.bathrooms || "—"}</DetailRow>
              <DetailRow label="Area">{formatNumber(p.areaSqFt)} sq ft</DetailRow>
              <DetailRow label="Location">{p.location}, {p.city}, {p.state}</DetailRow>
            </dl>
          </Section>
          <Section title="Interested Leads" flush>
            {interested.length === 0 ? <EmptyState title="No interested leads yet" className="py-8" /> : (
              <ul className="divide-y">{interested.map((l) => (
                <li key={l.id}><Link to="/leads/$leadId" params={{ leadId: l.id }} className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-accent/60"><span className="truncate text-sm font-medium">{l.name}</span><ScoreBadge score={l.score} /></Link></li>
              ))}</ul>
            )}
          </Section>
          <Section title="Scheduled Visits" flush>
            {propertyVisits.length === 0 ? <EmptyState title="No visits scheduled" className="py-8" /> : (
              <ul className="divide-y">{propertyVisits.map((v) => (
                <li key={v.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"><span className="min-w-0"><span className="block truncate font-medium">{v.customerName}</span><span className="text-xs tabular text-muted-foreground">{formatDate(v.date)} · {formatTime(v.time)}</span></span><StatusBadge tone={VISIT_STATUS[v.status].tone}>{VISIT_STATUS[v.status].label}</StatusBadge></li>
              ))}</ul>
            )}
          </Section>
        </div>
      </div>
      <SiteVisitDialog open={visitOpen} onOpenChange={setVisitOpen} propertyId={p.id} />
      <ConfirmDialog open={deleting} onOpenChange={setDeleting} title={`Delete ${p.name}?`} description="The property and its site visits will be removed. This cannot be undone." confirmLabel="Delete property" destructive onConfirm={() => remove.mutate(p.id, { onSuccess: () => void navigate({ to: "/properties" }) })} />
    </>
  );
}
