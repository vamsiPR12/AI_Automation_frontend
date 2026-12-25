import { createFileRoute, Navigate } from "@tanstack/react-router";
import { FullScreenLoader } from "@/components/layout/FullScreenLoader";
import { useAuth } from "@/contexts/AuthContext";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AI Automation Platform – Real Estate CRM" },
      { name: "description", content: "Real estate CRM with human calling, AI call intelligence and autonomous AI telecalling." },
      { property: "og:title", content: "AI Automation Platform – Real Estate CRM" },
      { property: "og:description", content: "Intelligent Conversations. Smarter Leads. Faster Closures." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  const { status } = useAuth();
  if (status === "loading") return <FullScreenLoader />;
  return <Navigate to={status === "authenticated" ? "/dashboard" : "/login"} replace />;
}
