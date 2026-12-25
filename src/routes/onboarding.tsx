import { createFileRoute, Navigate, useNavigate } from "@tanstack/react-router";
import { Check, CheckCircle2, Loader2, Sparkles } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import { Field, SelectField } from "@/components/common/Fields";
import { FormError } from "@/components/layout/authForm";
import { FullScreenLoader } from "@/components/layout/FullScreenLoader";
import { LogoMark } from "@/components/layout/Logo";
import { pageHead } from "@/components/layout/pageHead";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { appConfig } from "@/config/appConfig";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import { errorMessage } from "@/services/api";
import type { PlanId } from "@/types/subscription";
import { BUSINESS_TYPES, PROPERTY_TYPE } from "@/utils/labels";
import { PLANS } from "@/utils/permissions";
import { emailSchema, phoneSchema, requiredText, validate } from "@/utils/validation";

export const Route = createFileRoute("/onboarding")({
  head: () => pageHead("Set up your business", "Tell us about your real estate business and choose your product."),
  component: OnboardingPage,
});

const STEPS = ["Business Information", "Select Product", "Business Configuration", "Complete Setup"];
const SIZES = ["1-10", "11-50", "51-200", "200+"].map((v) => ({ value: v, label: v }));
const EXEC_SIZES = ["1-5", "6-15", "16-50", "50+"].map((v) => ({ value: v, label: v }));
const CATEGORIES = Object.values(PROPERTY_TYPE).map((m) => m.label);

const businessSchema = z.object({
  name: requiredText("Business name"),
  type: requiredText("Business type"),
  email: emailSchema,
  phone: phoneSchema,
  website: z.string().trim().max(200).refine((v) => v === "" || /^https?:\/\/.+\..+/.test(v), "Enter a full URL starting with http:// or https://"),
  address: requiredText("Business address", 240),
  city: requiredText("City"),
  state: requiredText("State"),
});
const configSchema = z.object({
  employees: requiredText("Number of employees"),
  salesExecutives: requiredText("Number of sales executives"),
  operatingCity: requiredText("Main operating city"),
  propertyCategories: z.array(z.string()).min(1, "Choose at least one property category"),
});

const PLAN_POINTS: Record<PlanId, string[]> = {
  crm_only: ["CRM", "Human Calling", "AI Call Analysis"],
  ai_crm: ["CRM", "Human Calling", "AI Call Analysis", "Autonomous AI Telecalling"],
};

function OnboardingPage() {
  const { status, user, business, mode, completeOnboarding } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [info, setInfo] = useState(() => ({
    name: business?.name ?? "", type: business?.type ?? "", email: business?.email ?? "", phone: business?.phone ?? "",
    website: "", address: "", city: "", state: "",
  }));
  const [planId, setPlanId] = useState<PlanId>("crm_only");
  const [config, setConfig] = useState({ employees: "", salesExecutives: "", operatingCity: "", propertyCategories: [] as string[] });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (status === "loading") return <FullScreenLoader />;
  if (status === "unauthenticated") return <Navigate to="/login" replace />;
  if (user && !user.emailVerified) return <Navigate to="/verify-email" replace />;
  if (business?.onboardingCompleted && step < 3) return <Navigate to="/dashboard" replace />;

  const setI = (key: keyof typeof info) => (e: React.ChangeEvent<HTMLInputElement>) => setInfo((v) => ({ ...v, [key]: e.target.value }));

  const next = async () => {
    setFormError(null);
    if (step === 0) {
      const result = validate(businessSchema, info);
      if (!result.ok) return setErrors(result.errors);
      setErrors({});
      setConfig((c) => ({ ...c, operatingCity: c.operatingCity || info.city }));
      return setStep(1);
    }
    if (step === 1) return setStep(2);
    const result = validate(configSchema, config);
    if (!result.ok) return setErrors(result.errors);
    setErrors({});
    setPending(true);
    try {
      await completeOnboarding({ business: info, planId, ...result.data });
      setStep(3);
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="min-h-svh bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-3xl items-center gap-2.5 px-4 py-3">
          <LogoMark />
          <span className="text-sm font-semibold">{appConfig.productName}</span>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8">
        <ol className="grid grid-cols-4 gap-2" aria-label="Setup progress">
          {STEPS.map((label, i) => (
            <li key={label} aria-current={i === step ? "step" : undefined}>
              <div className={cn("h-1.5 rounded-full", i <= step ? "bg-primary" : "bg-border")} />
              <p className={cn("mt-2 text-xs font-medium", i === step ? "text-foreground" : "text-muted-foreground")}>
                <span className="tabular">Step {i + 1}</span>
                <span className="hidden sm:inline"> · {label}</span>
              </p>
            </li>
          ))}
        </ol>

        <div className="mt-6 rounded-xl border bg-card p-5 shadow-card sm:p-8">
          <h1 className="text-xl font-semibold tracking-tight">{STEPS[step]}</h1>
          <FormError message={formError} />

          {step === 0 && (
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <p className="text-sm text-muted-foreground sm:col-span-2">Tell us about your business. You can change these details later in Settings.</p>
              <Field label="Business Name" error={errors["name"]} required>{(p) => <Input {...p} value={info.name} onChange={setI("name")} />}</Field>
              <Field label="Business Type" error={errors["type"]} required>
                {(p) => <SelectField {...p} value={info.type} onChange={(v) => setInfo((s) => ({ ...s, type: v }))} options={BUSINESS_TYPES.map((t) => ({ value: t, label: t }))} placeholder="Select business type" />}
              </Field>
              <Field label="Business Email" error={errors["email"]} required>{(p) => <Input {...p} type="email" value={info.email} onChange={setI("email")} />}</Field>
              <Field label="Business Phone" error={errors["phone"]} required>{(p) => <Input {...p} type="tel" value={info.phone} onChange={setI("phone")} />}</Field>
              <Field label="Website" error={errors["website"]} className="sm:col-span-2">{(p) => <Input {...p} type="url" placeholder="https://" value={info.website} onChange={setI("website")} />}</Field>
              <Field label="Business Address" error={errors["address"]} required className="sm:col-span-2">{(p) => <Input {...p} value={info.address} onChange={setI("address")} />}</Field>
              <Field label="City" error={errors["city"]} required>{(p) => <Input {...p} value={info.city} onChange={setI("city")} />}</Field>
              <Field label="State" error={errors["state"]} required>{(p) => <Input {...p} value={info.state} onChange={setI("state")} />}</Field>
            </div>
          )}

          {step === 1 && (
            <div className="mt-5">
              <p className="text-sm text-muted-foreground">Both products share the same CRM. You can switch plans later from Billing.</p>
              <div role="radiogroup" aria-label="Product" className="mt-4 grid gap-4 sm:grid-cols-2">
                {(Object.keys(PLANS) as PlanId[]).map((id) => {
                  const selected = planId === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setPlanId(id)}
                      className={cn(
                        "rounded-xl border p-5 text-left transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                        selected ? (id === "ai_crm" ? "border-ai bg-ai-soft/50" : "border-primary bg-primary-soft/50") : "hover:bg-muted/50",
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2 text-base font-semibold">
                          {id === "ai_crm" && <Sparkles className="size-4 text-ai" aria-hidden />}
                          {PLANS[id].name}
                        </span>
                        <span className={cn("flex size-5 items-center justify-center rounded-full border", selected && "border-primary bg-primary text-primary-foreground")}>
                          {selected && <Check className="size-3" aria-hidden />}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm text-muted-foreground">{PLANS[id].positioning}</p>
                      <ul className="mt-4 space-y-1.5 text-sm">
                        {PLAN_POINTS[id].map((point) => (
                          <li key={point} className="flex items-center gap-2"><Check className="size-4 text-success" aria-hidden />{point}</li>
                        ))}
                      </ul>
                    </button>
                  );
                })}
              </div>
              <p className="mt-4 text-xs text-muted-foreground">
                {mode === "demo" ? "Demo mode: no payment is taken. Billing will be handled by your backend." : "Billing is handled by the backend after setup."}
              </p>
            </div>
          )}

          {step === 2 && (
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Number of employees" error={errors["employees"]} required>
                {(p) => <SelectField {...p} value={config.employees} onChange={(v) => setConfig((c) => ({ ...c, employees: v }))} options={SIZES} />}
              </Field>
              <Field label="Number of sales executives" error={errors["salesExecutives"]} required>
                {(p) => <SelectField {...p} value={config.salesExecutives} onChange={(v) => setConfig((c) => ({ ...c, salesExecutives: v }))} options={EXEC_SIZES} />}
              </Field>
              <Field label="Main operating city" error={errors["operatingCity"]} required className="sm:col-span-2">
                {(p) => <Input {...p} value={config.operatingCity} onChange={(e) => setConfig((c) => ({ ...c, operatingCity: e.target.value }))} />}
              </Field>
              <fieldset className="sm:col-span-2">
                <legend className="text-sm font-medium">Main property categories <span className="text-danger">*</span></legend>
                <div className="mt-2 grid gap-2 sm:grid-cols-3">
                  {CATEGORIES.map((category) => {
                    const id = `cat-${category}`;
                    const checked = config.propertyCategories.includes(category);
                    return (
                      <div key={category} className="flex items-center gap-2 rounded-lg border px-3 py-2">
                        <Checkbox
                          id={id}
                          checked={checked}
                          onCheckedChange={(v) => setConfig((c) => ({ ...c, propertyCategories: v === true ? [...c.propertyCategories, category] : c.propertyCategories.filter((x) => x !== category) }))}
                        />
                        <Label htmlFor={id} className="font-normal">{category}</Label>
                      </div>
                    );
                  })}
                </div>
                {errors["propertyCategories"] && <p className="mt-1.5 text-xs text-danger">{errors["propertyCategories"]}</p>}
              </fieldset>
            </div>
          )}

          {step === 3 && (
            <div className="py-6 text-center">
              <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-success-soft text-success"><CheckCircle2 className="size-7" aria-hidden /></span>
              <p className="mt-4 text-lg font-semibold">{info.name} is ready</p>
              <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
                Your workspace is set up on the {PLANS[planId].name} plan. Next, add your properties and team, then start working your leads.
              </p>
              <Button className="mt-6" onClick={() => void navigate({ to: "/dashboard" })}>Go to dashboard</Button>
            </div>
          )}

          {step < 3 && (
            <div className="mt-8 flex items-center justify-between gap-3 border-t pt-5">
              <Button variant="outline" disabled={step === 0 || pending} onClick={() => setStep((s) => s - 1)}>Back</Button>
              <Button disabled={pending} onClick={() => void next()}>
                {pending && <Loader2 className="animate-spin" aria-hidden />}
                {step === 2 ? "Complete setup" : "Continue"}
              </Button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
