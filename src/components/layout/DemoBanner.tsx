import { FlaskConical, Server } from "lucide-react";
import { toast } from "sonner";
import { getApiBaseUrl } from "@/config/appConfig";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/hooks/useSubscription";
import { cn } from "@/lib/utils";
import { errorMessage } from "@/services/api";
import type { PlanId } from "@/types/subscription";
import { PLANS } from "@/utils/permissions";

/** Always-visible strip stating where the data on screen comes from. */
export function DemoBanner() {
  const { mode } = useAuth();
  const { subscription, changePlan, isChangingPlan } = useSubscription();

  if (mode === "api") {
    return (
      <div className="flex items-center gap-2 border-b bg-info-soft px-3 py-1.5 text-xs text-info sm:px-5">
        <Server className="size-3.5 shrink-0" aria-hidden />
        <span className="truncate">API mode · live data from {getApiBaseUrl() || "an unconfigured backend URL"}</span>
      </div>
    );
  }

  const switchTo = (planId: PlanId) => {
    if (subscription?.planId === planId) return;
    changePlan(planId)
      .then(() => toast.success(`Now previewing the ${PLANS[planId].name} edition`))
      .catch((e: unknown) => toast.error(errorMessage(e)));
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-b border-warning/25 bg-warning-soft px-3 py-1.5 text-xs text-warning sm:px-5">
      <p className="flex min-w-0 items-center gap-2">
        <FlaskConical className="size-3.5 shrink-0" aria-hidden />
        <span>
          <strong className="font-semibold">Demo mode.</strong> Everything shown is sample data, not real customer information. Calls and AI results are simulated.
        </span>
      </p>
      <div className="flex items-center gap-2">
        <span className="text-warning">Preview edition</span>
        <div role="group" aria-label="Preview edition" className="inline-flex rounded-md border border-warning/30 bg-card p-0.5">
          {(Object.keys(PLANS) as PlanId[]).map((planId) => (
            <button
              key={planId}
              type="button"
              disabled={isChangingPlan}
              aria-pressed={subscription?.planId === planId}
              onClick={() => switchTo(planId)}
              className={cn(
                "rounded px-2 py-0.5 text-xs font-medium focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                subscription?.planId === planId ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {PLANS[planId].name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
