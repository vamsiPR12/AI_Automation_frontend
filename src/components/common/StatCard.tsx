import { ArrowDownRight, ArrowUpRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Tone } from "@/types/common";
import { TONE_CLASS } from "./StatusBadge";

interface Props {
  label: string;
  value: string | number;
  icon?: LucideIcon;
  tone?: Tone;
  /** Percentage change vs. the previous period. */
  change?: number | null;
  hint?: string;
  className?: string;
}

export function StatCard({ label, value, icon: Icon, tone = "primary", change, hint, className }: Props) {
  return (
    <div className={cn("rounded-xl border bg-card p-4 shadow-card", className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        {Icon && (
          <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg border", TONE_CLASS[tone])}>
            <Icon className="size-4" aria-hidden />
          </span>
        )}
      </div>
      <p className="mt-2 text-2xl font-semibold tracking-tight tabular text-foreground">{value}</p>
      {(change !== undefined && change !== null) || hint ? (
        <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
          {change !== undefined && change !== null && (
            <span className={cn("inline-flex items-center font-medium", change >= 0 ? "text-success" : "text-danger")}>
              {change >= 0 ? <ArrowUpRight className="size-3.5" aria-hidden /> : <ArrowDownRight className="size-3.5" aria-hidden />}
              {Math.abs(change)}%
            </span>
          )}
          {hint ?? "vs previous period"}
        </p>
      ) : null}
    </div>
  );
}
