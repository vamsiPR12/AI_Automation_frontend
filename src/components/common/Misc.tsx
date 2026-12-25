import { FlaskConical, Sparkles } from "lucide-react";
import type { ReactNode } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { buttonVariants } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import type { DateRangeKey, Tone } from "@/types/common";
import type { LeadPriority } from "@/types/lead";
import { initials } from "@/utils/formatters";
import { LEAD_PRIORITY, LEAD_TEMPERATURE } from "@/utils/labels";
import { scoreCategory } from "@/utils/leadScore";
import { StatusBadge, TONE_CLASS } from "./StatusBadge";

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Confirm",
  destructive,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="text-sm text-muted-foreground">{description}</div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction className={cn(destructive && buttonVariants({ variant: "destructive" }))} onClick={onConfirm}>
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

const AVATAR_TONES: Tone[] = ["primary", "info", "ai", "success", "warning"];

export function UserAvatar({ name, size = "md", className }: { name: string; size?: "sm" | "md" | "lg"; className?: string }) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h + name.charCodeAt(i)) % AVATAR_TONES.length;
  const tone = AVATAR_TONES[h] ?? "primary";
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full border font-semibold",
        size === "sm" ? "size-7 text-[11px]" : size === "lg" ? "size-12 text-base" : "size-9 text-xs",
        TONE_CLASS[tone],
        className,
      )}
    >
      {initials(name) || "?"}
    </span>
  );
}

export function ScoreBadge({ score }: { score: number }) {
  const meta = LEAD_TEMPERATURE[scoreCategory(score)];
  return (
    <StatusBadge tone={meta.tone}>
      <span className="tabular font-semibold">{score}</span>
      {meta.label}
    </StatusBadge>
  );
}

export function PriorityBadge({ priority }: { priority: LeadPriority }) {
  const meta = LEAD_PRIORITY[priority];
  return (
    <StatusBadge tone={meta.tone} dot>
      {meta.label}
    </StatusBadge>
  );
}

export function AiBadge({ children = "AI", className }: { children?: ReactNode; className?: string }) {
  return (
    <StatusBadge tone="ai" icon={<Sparkles aria-hidden />} {...(className ? { className } : {})}>
      {children}
    </StatusBadge>
  );
}

/** Marks anything that is sample data or a simulated operation. */
export function DemoTag({ children = "Demo data", className }: { children?: ReactNode; className?: string }) {
  return (
    <StatusBadge tone="warning" icon={<FlaskConical aria-hidden />} {...(className ? { className } : {})}>
      {children}
    </StatusBadge>
  );
}

const RANGES: { value: DateRangeKey; label: string }[] = [
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "90d", label: "90 days" },
];

export function parseRange(value: string | undefined): DateRangeKey {
  return value === "7d" || value === "90d" ? value : "30d";
}

export function DateRangeTabs({ value, onChange }: { value: DateRangeKey; onChange: (value: DateRangeKey) => void }) {
  return (
    <Tabs value={value} onValueChange={(v) => onChange(parseRange(v))}>
      <TabsList aria-label="Date range">
        {RANGES.map((r) => (
          <TabsTrigger key={r.value} value={r.value}>
            Last {r.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
