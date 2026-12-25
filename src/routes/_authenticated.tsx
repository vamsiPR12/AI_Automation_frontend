import { createFileRoute, Navigate, Outlet } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/AppShell";
import { FullScreenLoader } from "@/components/layout/FullScreenLoader";
import { useAuth } from "@/contexts/AuthContext";

/**
 * Gate for the signed-in app. The session lives in the browser (token + your backend), so it
 * is resolved on the client. This only decides what to render: the backend authorizes data.
 */
export const Route = createFileRoute("/_authenticated")({
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const { status, business } = useAuth();
  if (status === "loading") return <FullScreenLoader />;
  if (status === "unauthenticated") return <Navigate to="/login" replace />;
  if (business && !business.onboardingCompleted) return <Navigate to="/onboarding" replace />;
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
