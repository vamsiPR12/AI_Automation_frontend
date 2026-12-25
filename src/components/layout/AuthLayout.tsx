import { Link } from "@tanstack/react-router";
import { BarChart3, FlaskConical, PhoneCall, Server, Sparkles } from "lucide-react";
import type { ReactNode } from "react";
import { appConfig } from "@/config/appConfig";
import { useAuth } from "@/contexts/AuthContext";
import { LogoMark } from "./Logo";

const POINTS = [
  { icon: PhoneCall, title: "Every call, captured", text: "Call customers from the CRM and keep the full history against each lead." },
  { icon: Sparkles, title: "AI call intelligence", text: "Summaries and customer requirements extracted from recorded calls." },
  { icon: BarChart3, title: "Clear sales pipeline", text: "Track enquiries from first contact to site visit and closure." },
];

export function AuthLayout({ title, subtitle, children, footer }: { title: string; subtitle: string; children: ReactNode; footer?: ReactNode }) {
  const { mode } = useAuth();
  return (
    <div className="grid min-h-svh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-sidebar p-10 text-sidebar-foreground lg:flex">
        <Link to="/" className="flex items-center gap-2.5">
          <LogoMark />
          <span className="text-base font-semibold text-sidebar-accent-foreground">{appConfig.productName}</span>
        </Link>
        <div>
          <h2 className="max-w-md text-3xl font-semibold leading-tight tracking-tight text-sidebar-accent-foreground">
            Intelligent Conversations. Smarter Leads. Faster Closures.
          </h2>
          <p className="mt-3 max-w-md text-sm text-sidebar-muted">The CRM built for real estate agencies, developers and property consultants.</p>
          <ul className="mt-8 space-y-5">
            {POINTS.map((p) => (
              <li key={p.title} className="flex gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-sidebar-accent text-sidebar-accent-foreground">
                  <p.icon className="size-4" aria-hidden />
                </span>
                <span>
                  <span className="block text-sm font-medium text-sidebar-accent-foreground">{p.title}</span>
                  <span className="block text-sm text-sidebar-muted">{p.text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-sidebar-muted">© {new Date().getFullYear()} {appConfig.productName}</p>
      </aside>
      <main className="flex flex-col items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <Link to="/" className="mb-8 flex items-center gap-2.5 lg:hidden">
            <LogoMark />
            <span className="text-base font-semibold">{appConfig.productName}</span>
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">{subtitle}</p>
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-warning/25 bg-warning-soft px-3 py-2 text-xs text-warning data-[mode=api]:border-info/20 data-[mode=api]:bg-info-soft data-[mode=api]:text-info" data-mode={mode}>
            {mode === "demo" ? <FlaskConical className="mt-0.5 size-3.5 shrink-0" aria-hidden /> : <Server className="mt-0.5 size-3.5 shrink-0" aria-hidden />}
            {mode === "demo"
              ? "Demo mode: no backend is connected. Any valid email and a password of 8+ characters opens the sample workspace. Nothing is sent to a server."
              : "API mode: this form calls your backend's authentication endpoint."}
          </div>
          <div className="mt-6">{children}</div>
          {footer && <div className="mt-6 text-center text-sm text-muted-foreground">{footer}</div>}
        </div>
      </main>
    </div>
  );
}
