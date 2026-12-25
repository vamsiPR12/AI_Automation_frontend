import { createFileRoute } from "@tanstack/react-router";
import { Check, Minus } from "lucide-react";
import { useState } from "react";
import { SubscriptionBadge, UsageMeter } from "@/components/common/FeatureGate";
import { ConfirmDialog } from "@/components/common/Misc";
import { PageHeader } from "@/components/common/PageHeader";
import { Section } from "@/components/common/Section";
import { ErrorState, LoadingBlock } from "@/components/common/States";
import { pageHead } from "@/components/layout/pageHead";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/hooks/useSubscription";
import { errorMessage } from "@/services/api";
import type { PlanId } from "@/types/subscription";
import { formatDate } from "@/utils/formatters";
import { demoFeaturesForPlan, FEATURE_ROWS, PLANS } from "@/utils/permissions";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/billing")({
  head: () => pageHead("Billing and Subscription", "Your plan, usage and plan comparison."),
  component: BillingPage,
});

function BillingPage() {
  const { mode } = useAuth();
  const { subscription, isLoading, error, changePlan, isChangingPlan } = useSubscription();
  const [target, setTarget] = useState<PlanId | null>(null);
  if (isLoading) return <LoadingBlock rows={6} />;
  if (!subscription) return <Section><ErrorState error={error} /></Section>;
  const u = subscription.usage;
  const other: PlanId = subscription.planId === "ai_crm" ? "crm_only" : "ai_crm";

  return (
    <>
      <PageHeader title="Billing and Subscription" subtitle="Plan and usage figures are supplied by the backend." />
      <Section title="Current Plan" action={<Button disabled={isChangingPlan} variant={other === "ai_crm" ? "default" : "outline"} onClick={() => setTarget(other)}>{other === "ai_crm" ? "Upgrade Plan" : "Downgrade Plan"}</Button>}>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3 text-sm">
          <div><p className="text-xs text-muted-foreground">Plan</p><SubscriptionBadge planId={subscription.planId} /></div>
          <div><p className="text-xs text-muted-foreground">Status</p><p className="font-medium capitalize">{subscription.status.replace("_", " ")}</p></div>
          <div><p className="text-xs text-muted-foreground">Subscription Renewal</p><p className="font-medium">{formatDate(subscription.renewalDate)}</p></div>
          <div><p className="text-xs text-muted-foreground">Price</p><p className="font-medium tabular">{subscription.priceMonthly === null ? "Set by backend" : `₹${subscription.priceMonthly.toLocaleString("en-IN")} / month`}{mode === "demo" && subscription.priceMonthly !== null ? " (sample)" : ""}</p></div>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">{PLANS[subscription.planId].positioning}</p>
      </Section>

      <div className="grid gap-5 xl:grid-cols-2">
        <Section title="Monthly Usage">
          <div className="space-y-5">
            <UsageMeter label="Call Minutes" used={u.callMinutesUsed} limit={u.callMinutesLimit} unit="minutes" />
            <UsageMeter label="AI Analysis Minutes (transcription)" used={u.transcriptionMinutesUsed} limit={u.transcriptionMinutesLimit} unit="minutes" />
          </div>
        </Section>
        <Section title="AI usage">
          <div className="space-y-5">
            <UsageMeter label="AI Analysis Requests" used={u.aiAnalysisRequests} limit={u.aiAnalysisLimit} unit="requests" />
            {subscription.features.aiTelecallingEnabled && <UsageMeter label="AI Calling Minutes" used={u.aiCallingMinutesUsed} limit={u.aiCallingMinutesLimit} unit="minutes" />}
            <UsageMeter label="API Usage" used={u.apiRequests} limit={u.apiRequestsLimit} unit="requests" />
          </div>
        </Section>
      </div>

      <Section title="Plan comparison" flush>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-b bg-muted/50 text-left">
                <th className="px-4 py-3 font-medium text-muted-foreground">Feature</th>
                {(Object.keys(PLANS) as PlanId[]).map((id) => <th key={id} className="px-4 py-3 text-center font-semibold">{PLANS[id].name}{id === subscription.planId && <span className="ml-1.5 text-xs font-normal text-primary">Current</span>}</th>)}
              </tr>
            </thead>
            <tbody>
              {FEATURE_ROWS.map((row) => (
                <tr key={row.key} className="border-b last:border-0">
                  <td className="px-4 py-2.5">{row.label}</td>
                  {(Object.keys(PLANS) as PlanId[]).map((id) => (
                    <td key={id} className="px-4 py-2.5 text-center">
                      {demoFeaturesForPlan(id)[row.key] ? <Check className="mx-auto size-4 text-success" aria-label="Included" /> : <Minus className="mx-auto size-4 text-muted-foreground" aria-label="Not included" />}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <ConfirmDialog
        open={target !== null}
        onOpenChange={(o) => !o && setTarget(null)}
        title={target ? `Switch to ${PLANS[target].name}?` : ""}
        description={mode === "demo" ? "Demo mode: the edition changes in this browser only. No payment is taken." : "The request is sent to your backend, which handles billing and payment."}
        confirmLabel="Change plan"
        onConfirm={() => {
          if (!target) return;
          changePlan(target).then(() => toast.success(`Plan changed to ${PLANS[target].name}`)).catch((e: unknown) => toast.error(errorMessage(e)));
          setTarget(null);
        }}
      />
    </>
  );
}
