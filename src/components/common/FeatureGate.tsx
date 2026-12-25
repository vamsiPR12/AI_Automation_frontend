import { Link } from "@tanstack/react-router";
import { Check, Lock, Sparkles } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useSubscription } from "@/hooks/useSubscription";
import { cn } from "@/lib/utils";
import type { FeatureKey, PlanId } from "@/types/subscription";
import { formatNumber } from "@/utils/formatters";
import { PLANS } from "@/utils/permissions";
import { LoadingBlock } from "./States";
import { StatusBadge } from "./StatusBadge";

const DEFAULT_POINTS = [
  "AI agent calls and qualifies your leads on its own",
  "Outbound calling campaigns with schedules and attempt limits",
  "Live call monitoring with conversation transcripts",
];

export function UpgradePrompt({
  title = "Unlock AI Telecalling",
  description = "Automate outbound customer calls, qualify leads and scale your sales operations with your AI agent.",
  points = DEFAULT_POINTS,
  compact,
}: {
  title?: string;
  description?: string;
  points?: string[];
  compact?: boolean;
}) {
  return (
    <div className={cn("mx-auto w-full rounded-xl border border-ai/20 bg-card text-center shadow-card", compact ? "p-5" : "max-w-xl p-8 sm:p-10")}>
      <span className="mx-auto flex size-12 items-center justify-center rounded-xl bg-ai-soft text-ai">
        <Lock className="size-5" aria-hidden />
      </span>
      <h2 className={cn("mt-4 font-semibold tracking-tight text-foreground", compact ? "text-base" : "text-xl")}>{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{description}</p>
      {!compact && (
        <ul className="mx-auto mt-5 max-w-sm space-y-2 text-left text-sm text-foreground">
          {points.map((point) => (
            <li key={point} className="flex gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-ai" aria-hidden />
              {point}
            </li>
          ))}
        </ul>
      )}
      <Button asChild className="mt-6 bg-ai text-ai-foreground hover:bg-ai/90">
        <Link to="/billing">
          <Sparkles /> Upgrade to AI CRM
        </Link>
      </Button>
      <p className="mt-3 text-xs text-muted-foreground">Available on the AI CRM plan.</p>
    </div>
  );
}

/**
 * Shows children only when the subscription includes the feature.
 * This is a display rule. The backend must still authorize every request.
 */
export function FeatureGate({
  feature,
  children,
  fallback,
}: {
  feature: FeatureKey;
  children: ReactNode;
  /** Rendered when the feature is not included. Defaults to the upgrade prompt; pass null to hide. */
  fallback?: ReactNode;
}) {
  const { can, isLoading } = useSubscription();
  if (isLoading) return <LoadingBlock rows={3} />;
  if (can(feature)) return <>{children}</>;
  return <>{fallback === undefined ? <UpgradePrompt /> : fallback}</>;
}

export function SubscriptionBadge({ planId, className }: { planId: PlanId; className?: string }) {
  return (
    <StatusBadge tone={planId === "ai_crm" ? "ai" : "primary"} {...(planId === "ai_crm" ? { icon: <Sparkles aria-hidden /> } : {})} {...(className ? { className } : {})}>
      {PLANS[planId].name}
    </StatusBadge>
  );
}

export function UsageMeter({ label, used, limit, unit }: { label: string; used: number; limit: number; unit: string }) {
  const percent = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  const tone = percent >= 90 ? "text-danger" : percent >= 75 ? "text-warning" : "text-muted-foreground";
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium text-foreground">{label}</span>
        <span className={cn("text-xs tabular", tone)}>{percent}% used</span>
      </div>
      <Progress value={percent} className="mt-2 h-2" aria-label={`${label}: ${percent}% used`} />
      <p className="mt-1.5 text-xs tabular text-muted-foreground">
        {formatNumber(used)} of {formatNumber(limit)} {unit} · {formatNumber(Math.max(0, limit - used))} remaining
      </p>
    </div>
  );
}
