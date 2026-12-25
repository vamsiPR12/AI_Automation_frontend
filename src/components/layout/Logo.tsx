import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-8 shrink-0", className)} aria-hidden>
      <rect width="32" height="32" rx="8" className="fill-primary" />
      <path d="M8 23V13.5L16 8l8 5.5V23h-5v-5.5h-6V23z" className="fill-primary-foreground" />
      <circle cx="23.5" cy="8.5" r="2.5" className="fill-ai-soft" />
    </svg>
  );
}
