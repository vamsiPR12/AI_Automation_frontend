import type { ReactNode } from "react";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { useCallStatusSync } from "@/hooks/useCalls";
import { AppSidebar } from "./AppSidebar";
import { DemoBanner } from "./DemoBanner";
import { TopBar } from "./TopBar";

export function AppShell({ children }: { children: ReactNode }) {
  useCallStatusSync();
  return (
    <SidebarProvider>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:text-primary-foreground">
        Skip to content
      </a>
      <AppSidebar />
      <SidebarInset className="min-w-0 bg-background">
        <DemoBanner />
        <TopBar />
        <main id="main" className="mx-auto w-full max-w-[1500px] flex-1 space-y-5 p-3 sm:p-5 lg:p-6">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
