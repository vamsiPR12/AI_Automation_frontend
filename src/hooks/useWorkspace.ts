import { useQuery } from "@tanstack/react-query";
import { agentService } from "@/services/agentService";
import { analyticsService } from "@/services/analyticsService";
import { followupService, siteVisitService, type FollowUpPatch, type SiteVisitPatch } from "@/services/followupService";
import { teamService } from "@/services/teamService";
import { integrationService, knowledgeService, notificationService } from "@/services/workspaceService";
import type { AgentConfig, CampaignAction } from "@/types/agent";
import type { DateRangeKey } from "@/types/common";
import type { TeamMemberInput } from "@/types/team";
import type { IntegrationKey, KnowledgeSection, NotificationPreferences } from "@/types/workspace";
import { useAppMutation } from "./useAppMutation";

// Team
export const useTeam = () => useQuery({ queryKey: ["team"], queryFn: teamService.list });
export const useCreateTeamMember = () => useAppMutation(teamService.create, { success: (m) => `${m.name} added to the team` });
export const useUpdateTeamMember = (success = "Team member updated") =>
  useAppMutation((v: { id: string; patch: Partial<TeamMemberInput> }) => teamService.update(v.id, v.patch), { success });

// Follow-ups
export const useFollowUps = () => useQuery({ queryKey: ["follow-ups"], queryFn: followupService.list });
export const useCreateFollowUp = () => useAppMutation(followupService.create, { success: "Follow-up scheduled" });
export const useUpdateFollowUp = (success = "Follow-up updated") =>
  useAppMutation((v: { id: string; patch: FollowUpPatch }) => followupService.update(v.id, v.patch), { success });

// Site visits
export const useSiteVisits = () => useQuery({ queryKey: ["site-visits"], queryFn: siteVisitService.list });
export const useCreateSiteVisit = () => useAppMutation(siteVisitService.create, { success: "Site visit scheduled" });
export const useUpdateSiteVisit = (success = "Site visit updated") =>
  useAppMutation((v: { id: string; patch: SiteVisitPatch }) => siteVisitService.update(v.id, v.patch), { success });

// AI agent and campaigns
export const useAgentOverview = () => useQuery({ queryKey: ["agent", "overview"], queryFn: agentService.overview });
export const useAgentConfig = () => useQuery({ queryKey: ["agent", "config"], queryFn: agentService.getConfig });
export const useLiveCalls = () => useQuery({ queryKey: ["agent", "live"], queryFn: agentService.liveCalls });
export const useCampaigns = () => useQuery({ queryKey: ["campaigns"], queryFn: agentService.listCampaigns });
export const useUpdateAgentConfig = () =>
  useAppMutation((c: AgentConfig) => agentService.updateConfig(c), { success: "Agent configuration saved" });
export const useCreateCampaign = () => useAppMutation(agentService.createCampaign, { success: (c) => `Campaign "${c.name}" created` });
export const useCampaignAction = () =>
  useAppMutation((v: { id: string; action: CampaignAction }) => agentService.campaignAction(v.id, v.action), {
    success: (c) => `Campaign "${c.name}" is now ${c.status}`,
  });

// Analytics
export const useOverview = (range: DateRangeKey) =>
  useQuery({ queryKey: ["analytics", "overview", range], queryFn: () => analyticsService.overview(range) });
export const useReports = (range: DateRangeKey) =>
  useQuery({ queryKey: ["analytics", "reports", range], queryFn: () => analyticsService.reports(range) });
export const useNavCounts = () => useQuery({ queryKey: ["nav-counts"], queryFn: analyticsService.navCounts, retry: false });

// Knowledge base
export const useDocuments = () => useQuery({ queryKey: ["documents"], queryFn: knowledgeService.list });
export const useUploadDocument = () =>
  useAppMutation((v: { file: File; section: KnowledgeSection }) => knowledgeService.upload(v.file, v.section), {
    success: (d) => `${d.name} sent for processing`,
  });
export const useSetDocumentActive = () =>
  useAppMutation((v: { id: string; active: boolean }) => knowledgeService.setActive(v.id, v.active), {
    success: (d) => (d.active ? "Document activated" : "Document deactivated"),
  });
export const useDeleteDocument = () => useAppMutation(knowledgeService.remove, { success: "Document deleted" });

// Integrations
export const useIntegrations = () => useQuery({ queryKey: ["integrations"], queryFn: integrationService.list });
export const useConfigureIntegration = () =>
  useAppMutation(
    (v: { key: IntegrationKey; provider: string; identifier: string }) =>
      integrationService.configure(v.key, { provider: v.provider, identifier: v.identifier }),
    { success: "Configuration submitted. Waiting for the backend to confirm the connection." },
  );
export const useDisconnectIntegration = () => useAppMutation(integrationService.disconnect, { success: "Integration disconnected" });

// Notifications
export const useNotifications = () => useQuery({ queryKey: ["notifications"], queryFn: notificationService.list, retry: false });
export const useMarkAllRead = () => useAppMutation(notificationService.markAllRead);
export const useNotificationPrefs = () => useQuery({ queryKey: ["notification-prefs"], queryFn: notificationService.getPreferences });
export const useUpdateNotificationPrefs = () =>
  useAppMutation((p: NotificationPreferences) => notificationService.updatePreferences(p), { success: "Notification preferences saved" });
