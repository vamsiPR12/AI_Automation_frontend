export type PlanId = "crm_only" | "ai_crm";

export interface SubscriptionFeatures {
  crmEnabled: boolean;
  humanCallingEnabled: boolean;
  aiCallAnalysisEnabled: boolean;
  aiTelecallingEnabled: boolean;
  aiCampaignsEnabled: boolean;
  aiLeadQualificationEnabled: boolean;
  knowledgeBaseEnabled: boolean;
  advancedAnalyticsEnabled: boolean;
}

export type FeatureKey = keyof SubscriptionFeatures;

export interface UsageSummary {
  callMinutesUsed: number;
  callMinutesLimit: number;
  transcriptionMinutesUsed: number;
  transcriptionMinutesLimit: number;
  aiAnalysisRequests: number;
  aiAnalysisLimit: number;
  aiCallingMinutesUsed: number;
  aiCallingMinutesLimit: number;
  apiRequests: number;
  apiRequestsLimit: number;
}

export interface Subscription {
  planId: PlanId;
  status: "active" | "trialing" | "past_due" | "cancelled";
  billingCycle: "monthly" | "yearly";
  renewalDate: string;
  /** Monthly price in INR, when the backend supplies one. */
  priceMonthly: number | null;
  features: SubscriptionFeatures;
  usage: UsageSummary;
}
