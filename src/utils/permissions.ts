import type { FeatureKey, PlanId, SubscriptionFeatures } from "@/types/subscription";

/**
 * Plan catalogue used for marketing copy and for DEMO mode only.
 * In API mode the feature flags always come from the backend subscription payload,
 * and the backend must enforce them again on every request: hiding UI is not authorization.
 */
export interface PlanDefinition {
  id: PlanId;
  name: string;
  positioning: string;
  highlights: string[];
}

export const PLANS: Record<PlanId, PlanDefinition> = {
  crm_only: {
    id: "crm_only",
    name: "CRM Only",
    positioning:
      "Manage your real estate business with intelligent CRM and AI-powered call insights.",
    highlights: [
      "Lead Management",
      "Human Calling",
      "AI Call Intelligence",
      "Property Management",
      "Sales Analytics",
    ],
  },
  ai_crm: {
    id: "ai_crm",
    name: "AI CRM",
    positioning:
      "Automate your real estate sales conversations with an AI telecalling agent and intelligent CRM.",
    highlights: [
      "Everything in CRM Only",
      "Autonomous AI Telecalling",
      "AI Outbound Campaigns",
      "AI Lead Qualification",
      "AI Agent Configuration",
    ],
  },
};

export function demoFeaturesForPlan(plan: PlanId): SubscriptionFeatures {
  const ai = plan === "ai_crm";
  return {
    crmEnabled: true,
    humanCallingEnabled: true,
    aiCallAnalysisEnabled: true,
    knowledgeBaseEnabled: true,
    advancedAnalyticsEnabled: true,
    aiTelecallingEnabled: ai,
    aiCampaignsEnabled: ai,
    aiLeadQualificationEnabled: ai,
  };
}

export const EMPTY_FEATURES: SubscriptionFeatures = {
  crmEnabled: false,
  humanCallingEnabled: false,
  aiCallAnalysisEnabled: false,
  aiTelecallingEnabled: false,
  aiCampaignsEnabled: false,
  aiLeadQualificationEnabled: false,
  knowledgeBaseEnabled: false,
  advancedAnalyticsEnabled: false,
};

export function hasFeature(
  features: SubscriptionFeatures | null | undefined,
  key: FeatureKey,
): boolean {
  return features?.[key] === true;
}

export const FEATURE_ROWS: { key: FeatureKey; label: string }[] = [
  { key: "crmEnabled", label: "Lead management and CRM" },
  { key: "humanCallingEnabled", label: "Human calling" },
  { key: "aiCallAnalysisEnabled", label: "AI call intelligence (transcripts, summaries, extraction)" },
  { key: "knowledgeBaseEnabled", label: "Knowledge base" },
  { key: "advancedAnalyticsEnabled", label: "Sales and calling analytics" },
  { key: "aiTelecallingEnabled", label: "Autonomous AI telecalling" },
  { key: "aiCampaignsEnabled", label: "AI outbound campaigns" },
  { key: "aiLeadQualificationEnabled", label: "AI lead qualification" },
];
