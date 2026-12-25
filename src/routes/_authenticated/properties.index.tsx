import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Bath, BedDouble, LayoutGrid, List, MapPin, Plus, Ruler } from "lucide-react";
import { useEffect, useState } from "react";
import { z } from "zod";
import { DataTable, type Column } from "@/components/common/DataTable";
import { Field, FilterSelect, SearchInput, SelectField } from "@/components/common/Fields";
import { FormDialog } from "@/components/common/FormDialog";
import { PageHeader } from "@/components/common/PageHeader";
import { stringSearch } from "@/components/common/search";
import { Section } from "@/components/common/Section";
import { EmptyState, QueryState } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { pageHead } from "@/components/layout/pageHead";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useCreateProperty, useProperties } from "@/hooks/useProperties";
import type { Availability, Property, PropertyType } from "@/types/property";
import { formatINR, formatNumber } from "@/utils/formatters";
import { AVAILABILITY, PROPERTY_TYPE, toOptions } from "@/utils/labels";
import { requiredText, validate } from "@/utils/validation";

export const Route = createFileRoute("/_authenticated/properties/")({
  validateSearch: stringSearch(["q", "type", "availability", "view"] as const),
  head: () => pageHead("Properties", "Your property inventory: apartments, villas, plots and commercial spaces."),
  component: PropertiesPage,
});

function PropertiesPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const go = useNavigate();
  const properties = useProperties();
  const [addOpen, setAddOpen] = useState(false);
  const view = search.view === "table" ? "table" : "cards";
  const set = (patch: Partial<typeof search>) => void navigate({ search: (prev) => ({ ...prev, ...patch }), replace: true });
  const q = search.q?.toLowerCase();
  const rows = (properties.data ?? []).filter((p) => (!q || `${p.name} ${p.id} ${p.location}`.toLowerCase().includes(q)) && (!search.type || p.type === search.type) && (!search.availability || p.availability === search.availability));

  const columns: Column<Property>[] = [
    { key: "name", header: "Property Name", sortValue: (p) => p.name, cell: (p) => <span className="flex items-center gap-3"><img src={p.images[0]} alt="" loading="lazy" className="size-10 rounded-md object-cover" /><span className="font-medium">{p.name}</span></span> },
    { key: "id", header: "Property ID", cell: (p) => <span className="tabular text-muted-foreground">{p.id}</span> },
    { key: "location", header: "Location", sortValue: (p) => p.location, cell: (p) => p.location },
    { key: "type", header: "Property Type", cell: (p) => PROPERTY_TYPE[p.type].label },
    { key: "price", header: "Price", sortValue: (p) => p.price, cell: (p) => <span className="tabular">{formatINR(p.price)}</span> },
    { key: "beds", header: "Bedrooms", cell: (p) => p.bedrooms || "—" },
    { key: "baths", header: "Bathrooms", cell: (p) => p.bathrooms || "—" },
    { key: "area", header: "Square Footage", sortValue: (p) => p.areaSqFt, cell: (p) => <span className="tabular">{formatNumber(p.areaSqFt)} sq ft</span> },
    { key: "availability", header: "Availability", cell: (p) => <StatusBadge tone={AVAILABILITY[p.availability].tone} dot>{AVAILABILITY[p.availability].label}</StatusBadge> },
  ];

  return (
    <>
      <PageHeader
        title="Properties"
        subtitle="Manage the inventory your team and AI agent sell from."
        actions={
          <>
            <ToggleGroup type="single" variant="outline" size="sm" value={view} onValueChange={(v) => v && set({ view: v === "table" ? "table" : undefined })} aria-label="View">
              <ToggleGroupItem value="cards" aria-label="Card view"><LayoutGrid /> Cards</ToggleGroupItem>
              <ToggleGroupItem value="table" aria-label="Table view"><List /> Table</ToggleGroupItem>
            </ToggleGroup>
            <Button onClick={() => setAddOpen(true)}><Plus /> Add Property</Button>
          </>
        }
      />
      <div className="flex flex-wrap items-center gap-2">
        <SearchInput value={search.q ?? ""} onChange={(v) => set({ q: v || undefined })} placeholder="Search name, ID or location" className="w-full sm:w-72" />
        <FilterSelect label="Type" value={search.type} onChange={(v) => set({ type: v })} options={toOptions(PROPERTY_TYPE)} />
        <FilterSelect label="Availability" value={search.availability} onChange={(v) => set({ availability: v })} options={toOptions(AVAILABILITY)} />
      </div>
      <QueryState query={properties} rows={6}>
        {() =>
          rows.length === 0 ? (
            <Section><EmptyState title="No properties found" description="Add a property or change the filters." /></Section>
          ) : view === "table" ? (
            <Section flush><DataTable columns={columns} rows={rows} rowKey={(p) => p.id} rowLabel={(p) => `Open ${p.name}`} onRowClick={(p) => void go({ to: "/properties/$propertyId", params: { propertyId: p.id } })} minWidth="min-w-[1100px]" /></Section>
          ) : (
            <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {rows.map((p, i) => (
                <li key={p.id}>
                  <Link to="/properties/$propertyId" params={{ propertyId: p.id }} className="group block overflow-hidden rounded-xl border bg-card shadow-card transition-shadow hover:shadow-pop focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring">
                    <div className="relative aspect-[3/2] overflow-hidden bg-muted">
                      <img src={p.images[0]} alt={p.name} width={1200} height={800} loading={i < 4 ? "eager" : "lazy"} className="size-full object-cover transition-transform duration-300 group-hover:scale-105" />
                      <StatusBadge tone={AVAILABILITY[p.availability].tone} dot className="absolute left-3 top-3 bg-card">{AVAILABILITY[p.availability].label}</StatusBadge>
                    </div>
                    <div className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="truncate text-sm font-semibold">{p.name}</h2>
                        <span className="shrink-0 text-xs tabular text-muted-foreground">{p.id}</span>
                      </div>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="size-3.5" aria-hidden />{p.location} · {PROPERTY_TYPE[p.type].label}</p>
                      <p className="mt-3 text-lg font-semibold tabular">{formatINR(p.price)}</p>
                      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t pt-3 text-xs text-muted-foreground">
                        {p.bedrooms > 0 && <span className="flex items-center gap-1"><BedDouble className="size-3.5" aria-hidden />{p.bedrooms} Beds</span>}
                        {p.bathrooms > 0 && <span className="flex items-center gap-1"><Bath className="size-3.5" aria-hidden />{p.bathrooms} Baths</span>}
                        <span className="flex items-center gap-1"><Ruler className="size-3.5" aria-hidden />{formatNumber(p.areaSqFt)} sq ft</span>
                      </div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )
        }
      </QueryState>
      <PropertyDialog open={addOpen} onOpenChange={setAddOpen} fallbackImage={properties.data?.[0]?.images[0]} />
    </>
  );
}

const schema = z.object({
  name: requiredText("Property name"),
  description: z.string().trim().max(1000),
  address: requiredText("Address", 240),
  city: requiredText("City"),
  state: requiredText("State"),
  priceLakhs: z.number().positive("Enter the price in lakhs"),
  areaSqFt: z.number().positive("Enter the area in sq ft"),
  bedrooms: z.number().int().min(0).max(20),
  bathrooms: z.number().int().min(0).max(20),
});

function PropertyDialog({ open, onOpenChange, fallbackImage }: { open: boolean; onOpenChange: (o: boolean) => void; fallbackImage: string | undefined }) {
  const init = () => ({ name: "", description: "", type: "apartment" as PropertyType, address: "", city: "", state: "", priceLakhs: 0, areaSqFt: 0, bedrooms: 0, bathrooms: 0, amenities: "", availability: "available" as Availability });
  const [f, setF] = useState(init);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const create = useCreateProperty();
  useEffect(() => { if (open) { setF(init()); setErrors({}); } }, [open]);
  const num = (key: "priceLakhs" | "areaSqFt" | "bedrooms" | "bathrooms") => (e: React.ChangeEvent<HTMLInputElement>) => setF((s) => ({ ...s, [key]: Number(e.target.value) }));
  const txt = (key: "name" | "description" | "address" | "city" | "state" | "amenities") => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((s) => ({ ...s, [key]: e.target.value }));
  const submit = () => {
    const r = validate(schema, f);
    if (!r.ok) return setErrors(r.errors);
    setErrors({});
    create.mutate(
      { name: r.data.name, description: r.data.description, type: f.type, address: r.data.address, location: r.data.city, city: r.data.city, state: r.data.state, price: Math.round(r.data.priceLakhs * 1_00_000), bedrooms: r.data.bedrooms, bathrooms: r.data.bathrooms, areaSqFt: r.data.areaSqFt, amenities: f.amenities.split(",").map((a) => a.trim()).filter(Boolean).slice(0, 20), images: fallbackImage ? [fallbackImage] : [], availability: f.availability },
      { onSuccess: () => onOpenChange(false) },
    );
  };
  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title="Add property" description="Image upload will be handled by your backend; a placeholder photo is used until then." submitLabel="Add property" pending={create.isPending} onSubmit={submit} wide>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Property Name" error={errors["name"]} required className="sm:col-span-2">{(p) => <Input {...p} value={f.name} onChange={txt("name")} />}</Field>
        <Field label="Description" error={errors["description"]} className="sm:col-span-2">{(p) => <Textarea {...p} rows={2} value={f.description} onChange={txt("description")} />}</Field>
        <Field label="Property Type">{(p) => <SelectField {...p} value={f.type} onChange={(v) => setF((s) => ({ ...s, type: v }))} options={toOptions(PROPERTY_TYPE)} />}</Field>
        <Field label="Availability">{(p) => <SelectField {...p} value={f.availability} onChange={(v) => setF((s) => ({ ...s, availability: v }))} options={toOptions(AVAILABILITY)} />}</Field>
        <Field label="Address" error={errors["address"]} required className="sm:col-span-2">{(p) => <Input {...p} value={f.address} onChange={txt("address")} />}</Field>
        <Field label="City" error={errors["city"]} required>{(p) => <Input {...p} value={f.city} onChange={txt("city")} />}</Field>
        <Field label="State" error={errors["state"]} required>{(p) => <Input {...p} value={f.state} onChange={txt("state")} />}</Field>
        <Field label="Price (₹ lakhs)" error={errors["priceLakhs"]} required>{(p) => <Input {...p} type="number" min={0} value={f.priceLakhs || ""} onChange={num("priceLakhs")} />}</Field>
        <Field label="Area (sq ft)" error={errors["areaSqFt"]} required>{(p) => <Input {...p} type="number" min={0} value={f.areaSqFt || ""} onChange={num("areaSqFt")} />}</Field>
        <Field label="Bedrooms" error={errors["bedrooms"]}>{(p) => <Input {...p} type="number" min={0} value={f.bedrooms} onChange={num("bedrooms")} />}</Field>
        <Field label="Bathrooms" error={errors["bathrooms"]}>{(p) => <Input {...p} type="number" min={0} value={f.bathrooms} onChange={num("bathrooms")} />}</Field>
        <Field label="Amenities" hint="Separate with commas" className="sm:col-span-2">{(p) => <Input {...p} value={f.amenities} onChange={txt("amenities")} />}</Field>
      </div>
    </FormDialog>
  );
}
