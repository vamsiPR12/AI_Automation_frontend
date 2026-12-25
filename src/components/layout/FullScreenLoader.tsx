import { Loader2 } from "lucide-react";

export function FullScreenLoader({ label = "Loading your workspace" }: { label?: string }) {
  return (
    <div className="flex min-h-svh items-center justify-center bg-background" role="status">
      <Loader2 className="size-6 animate-spin text-primary" aria-hidden />
      <span className="sr-only">{label}</span>
    </div>
  );
}
