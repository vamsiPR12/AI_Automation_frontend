import type { UseQueryResult } from "@tanstack/react-query";
import { AlertTriangle, Inbox, PlugZap, RefreshCw, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { EndpointNotConnectedError, errorMessage } from "@/services/api";

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-12 text-center", className)}>
      <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Icon className="size-5" aria-hidden />
      </span>
      <p className="mt-3 text-sm font-medium text-foreground">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry, className }: { error: unknown; onRetry?: () => void; className?: string }) {
  const notConnected = error instanceof EndpointNotConnectedError;
  const Icon = notConnected ? PlugZap : AlertTriangle;
  return (
    <div role="alert" className={cn("flex flex-col items-center justify-center px-6 py-12 text-center", className)}>
      <span className={cn("flex size-11 items-center justify-center rounded-full", notConnected ? "bg-warning-soft text-warning" : "bg-danger-soft text-danger")}>
        <Icon className="size-5" aria-hidden />
      </span>
      <p className="mt-3 text-sm font-medium text-foreground">
        {notConnected ? "This endpoint is not connected yet" : "Could not load this data"}
      </p>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">{errorMessage(error)}</p>
      {onRetry && (
        <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>
          <RefreshCw /> Try again
        </Button>
      )}
    </div>
  );
}

export function LoadingBlock({ rows = 5, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn("space-y-3 p-4", className)} aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-9 w-full" />
      ))}
    </div>
  );
}

/** Renders loading, error and success states for a query in one place. */
export function QueryState<T>({
  query,
  children,
  rows,
  loading,
  className,
}: {
  query: UseQueryResult<T>;
  children: (data: T) => ReactNode;
  rows?: number;
  loading?: ReactNode;
  className?: string;
}) {
  if (query.isPending) return <>{loading ?? <LoadingBlock {...(rows ? { rows } : {})} {...(className ? { className } : {})} />}</>;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} {...(className ? { className } : {})} />;
  return <>{children(query.data)}</>;
}
