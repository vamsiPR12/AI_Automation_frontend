import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Field, SelectField } from "@/components/common/Fields";
import { ConfirmDialog } from "@/components/common/Misc";
import { PageHeader } from "@/components/common/PageHeader";
import { stringSearch } from "@/components/common/search";
import { Section } from "@/components/common/Section";
import { QueryState } from "@/components/common/States";
import { pageHead } from "@/components/layout/pageHead";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getApiBaseUrl, type AppMode } from "@/config/appConfig";
import { useAuth } from "@/contexts/AuthContext";
import { resetDemoData } from "@/data/demoData/db";
import { useAppMutation } from "@/hooks/useAppMutation";
import { useAiSettings, useUpdateAiSettings } from "@/hooks/useCalls";
import { useNotificationPrefs, useUpdateNotificationPrefs } from "@/hooks/useWorkspace";
import { authService } from "@/services/authService";
import type { NotificationPreferences } from "@/types/workspace";

export const Route = createFileRoute("/_authenticated/settings")({
  validateSearch: stringSearch(["tab"] as const),
  head: () => pageHead("Settings", "Business, profile, notification, AI and developer settings."),
  component: SettingsPage,
});

const TABS = ["business", "profile", "ai", "developer"] as const;
const PREFS: [keyof NotificationPreferences, string][] = [["newLead", "New lead"], ["followUpDue", "Follow-up due"], ["aiAnalysisReady", "AI analysis ready"], ["siteVisitReminder", "Site visit reminder"], ["weeklyReport", "Weekly report"]];

function SettingsPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const go = useNavigate();
  const tab = TABS.find((t) => t === search.tab) ?? "business";
  const { user, business, mode, setBusiness, setUser, switchMode } = useAuth();
  const [biz, setBiz] = useState(business);
  const [profile, setProfile] = useState({ fullName: user?.fullName ?? "", phone: user?.phone ?? "" });
  useEffect(() => setBiz(business), [business]);
  const saveBiz = useAppMutation(authService.updateBusiness, { success: "Business settings saved", onSuccess: setBusiness });
  const saveProfile = useAppMutation(authService.updateProfile, { success: "Profile saved", onSuccess: setUser });
  const prefs = useNotificationPrefs();
  const savePrefs = useUpdateNotificationPrefs();
  const ai = useAiSettings();
  const saveAi = useUpdateAiSettings();
  const [nextMode, setNextMode] = useState<AppMode>(mode);
  const [baseUrl, setBaseUrl] = useState("");
  const [confirmMode, setConfirmMode] = useState(false);
  useEffect(() => { setBaseUrl(getApiBaseUrl()); setNextMode(mode); }, [mode]);

  const bizField = (key: "name" | "address" | "email" | "phone" | "website" | "city" | "state", label: string) => (
    <Field label={label}>{(p) => <Input {...p} value={biz?.[key] ?? ""} onChange={(e) => setBiz((b) => (b ? { ...b, [key]: e.target.value.slice(0, 240) } : b))} />}</Field>
  );

  return (
    <>
      <PageHeader title="Settings" subtitle="Manage your business, profile and how the app connects to your backend." />
      <Tabs value={tab} onValueChange={(v) => void navigate({ search: { tab: v === "business" ? undefined : v }, replace: true })}>
        <TabsList className="h-auto flex-wrap justify-start">
          <TabsTrigger value="business">Business</TabsTrigger>
          <TabsTrigger value="profile">User</TabsTrigger>
          <TabsTrigger value="ai">AI</TabsTrigger>
          <TabsTrigger value="developer">Developer</TabsTrigger>
        </TabsList>
      </Tabs>

      {tab === "business" && (
        <Section title="Business settings">
          <div className="grid gap-4 sm:grid-cols-2">
            {bizField("name", "Business Name")}{bizField("website", "Website")}{bizField("email", "Contact Email")}{bizField("phone", "Contact Phone")}
            <div className="sm:col-span-2">{bizField("address", "Address")}</div>
            {bizField("city", "City")}{bizField("state", "State")}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Logo upload will be available once the backend file endpoint is connected.</p>
          <div className="mt-4 flex justify-end"><Button disabled={!biz?.name.trim() || saveBiz.isPending} onClick={() => biz && saveBiz.mutate(biz)}>Save business settings</Button></div>
        </Section>
      )}

      {tab === "profile" && (
        <div className="grid gap-5 xl:grid-cols-2">
          <Section title="Profile">
            <div className="grid gap-4">
              <Field label="Full Name">{(p) => <Input {...p} value={profile.fullName} onChange={(e) => setProfile((s) => ({ ...s, fullName: e.target.value.slice(0, 120) }))} />}</Field>
              <Field label="Email" hint="Managed by your account">{(p) => <Input {...p} readOnly value={user?.email ?? ""} />}</Field>
              <Field label="Phone">{(p) => <Input {...p} value={profile.phone} onChange={(e) => setProfile((s) => ({ ...s, phone: e.target.value.slice(0, 20) }))} />}</Field>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="outline" onClick={() => void go({ to: "/forgot-password" })}>Change password</Button>
              <Button disabled={!profile.fullName.trim() || saveProfile.isPending} onClick={() => saveProfile.mutate(profile)}>Save profile</Button>
            </div>
          </Section>
          <Section title="Notifications">
            <QueryState query={prefs} className="p-0">
              {(p) => (
                <ul className="divide-y">
                  {PREFS.map(([key, label]) => (
                    <li key={key} className="flex items-center justify-between py-2.5"><Label htmlFor={`pref-${key}`} className="font-normal">{label}</Label><Switch id={`pref-${key}`} checked={p[key]} onCheckedChange={(v) => savePrefs.mutate({ ...p, [key]: v })} /></li>
                  ))}
                </ul>
              )}
            </QueryState>
          </Section>
        </div>
      )}

      {tab === "ai" && (
        <Section title="AI settings" description="Per-field automatic update and approval rules are under AI Insights → Update rules.">
          <QueryState query={ai} className="p-0">
            {(s) => (
              <div className="space-y-4">
                <div className="flex items-center justify-between"><Label htmlFor="ai-enabled" className="font-normal">Analyse calls automatically after they complete</Label><Switch id="ai-enabled" checked={s.analysisEnabled} onCheckedChange={(v) => saveAi.mutate({ ...s, analysisEnabled: v })} /></div>
                <div className="flex items-center justify-between"><Label htmlFor="ai-sentiment" className="font-normal">Include customer sentiment and intent</Label><Switch id="ai-sentiment" checked={s.includeSentiment} onCheckedChange={(v) => saveAi.mutate({ ...s, includeSentiment: v })} /></div>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <span className="text-sm">AI summary length</span>
                  <SelectField aria-label="AI summary length" className="sm:w-56" value={s.summaryLength} onChange={(v) => saveAi.mutate({ ...s, summaryLength: v })} options={[{ value: "short", label: "Short" }, { value: "standard", label: "Standard" }, { value: "detailed", label: "Detailed" }]} />
                </div>
              </div>
            )}
          </QueryState>
        </Section>
      )}

      {tab === "developer" && (
        <Section title="Data mode" description="Demo mode uses bundled sample data. API mode calls your backend; endpoints still marked as placeholders in src/services/endpoints.ts fail with a clear message.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Mode">{(p) => <SelectField<AppMode> {...p} value={nextMode} onChange={setNextMode} options={[{ value: "demo", label: "Demo Mode" }, { value: "api", label: "API Mode" }]} />}</Field>
            <Field label="API base URL" hint="Defaults to VITE_API_BASE_URL">{(p) => <Input {...p} type="url" placeholder="http://localhost:3000/api" value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} />}</Field>
          </div>
          <div className="mt-4 flex flex-wrap justify-end gap-2">
            {mode === "demo" && <Button variant="outline" onClick={() => { resetDemoData(); toast.success("Demo data reset"); window.location.reload(); }}>Reset demo data</Button>}
            <Button onClick={() => setConfirmMode(true)}>Apply</Button>
          </div>
        </Section>
      )}

      <ConfirmDialog open={confirmMode} onOpenChange={setConfirmMode} title={`Switch to ${nextMode === "api" ? "API" : "Demo"} mode?`} description="You will be signed out, because sessions are separate for each mode." confirmLabel="Switch mode" onConfirm={() => { switchMode(nextMode, baseUrl); void go({ to: "/login" }); }} />
    </>
  );
}
