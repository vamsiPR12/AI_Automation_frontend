import type { ID } from "./common";
import type { LeadSource } from "./lead";

/** Request body of the existing POST /api/agent/chat endpoint. */
export interface AgentChatRequest {
  message: string;
  sessionId: string;
  leadSource: LeadSource;
}

/**
 * The response shape of /agent/chat is owned by the backend. The service keeps the raw
 * payload and only picks out a reply and session id when it can find them.
 */
export interface AgentChatResult {
  reply: string | null;
  sessionId: string | null;
  raw: unknown;
  simulated: boolean;
}

export type AgentPersonality = "professional" | "friendly" | "conversational" | "formal";
export type AgentLanguage = "english" | "hindi" | "telugu" | "tamil" | "kannada";

export interface AgentConfig {
  id: ID;
  agentName: string;
  businessName: string;
  businessDescription: string;
  agentRole: string;
  personality: AgentPersonality;
  languages: AgentLanguage[];
  greetingMessage: string;
  qualificationQuestions: string;
  budgetQuestions: string;
  locationQuestions: string;
  timelineQuestions: string;
  propertyPreferenceQuestions: string;
  propertyInformation: string;
  pricing: string;
  amenities: string;
  faqs: string;
  bookingProcess: string;
  maxCallDurationMin: number;
  followUpBehaviour: string;
  escalationInstructions: string;
  humanHandoffRules: string;
}

export type AgentStatus = "active" | "paused" | "offline";

export interface AgentOverview {
  agentName: string;
  status: AgentStatus;
  availability: string;
  callsToday: number;
  successfulCalls: number;
  failedCalls: number;
  qualifiedLeads: number;
  avgCallDurationSec: number;
}

export type CampaignStatus = "draft" | "scheduled" | "running" | "paused" | "completed" | "failed";
export type CampaignPriority = "high" | "medium" | "low";

export interface Campaign {
  id: ID;
  name: string;
  description: string;
  targetLeadGroup: string;
  callingPurpose: string;
  agentName: string;
  maxAttempts: number;
  scheduleStart: string;
  scheduleWindow: string;
  priority: CampaignPriority;
  status: CampaignStatus;
  totalLeads: number;
  callsMade: number;
  connected: number;
  qualified: number;
  createdAt: string;
}

export type CampaignInput = Pick<
  Campaign,
  | "name"
  | "description"
  | "targetLeadGroup"
  | "callingPurpose"
  | "agentName"
  | "maxAttempts"
  | "scheduleStart"
  | "scheduleWindow"
  | "priority"
>;

export type CampaignAction = "start" | "pause" | "stop";

export interface LiveCall {
  id: ID;
  customerName: string;
  phone: string;
  campaignName: string;
  durationSec: number;
  connectionStatus: "ringing" | "connected" | "on_hold";
  stage: string;
  agentStatus: "listening" | "speaking" | "thinking";
  transcript: { speaker: "ai_agent" | "customer"; text: string; timestampSec: number }[];
}
