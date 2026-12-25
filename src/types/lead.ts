import type { ID } from "./common";
import type { PropertyType } from "./property";

export type LeadStatus =
  | "new"
  | "contacted"
  | "interested"
  | "qualified"
  | "site_visit_scheduled"
  | "negotiation"
  | "converted"
  | "lost";

/** Matches the leadSource values the existing backend accepts. */
export type LeadSource =
  | "website"
  | "whatsapp"
  | "phone"
  | "property_portal"
  | "referral"
  | "social_media"
  | "unknown";

export type LeadPriority = "high" | "medium" | "low";
export type LeadTemperature = "hot" | "warm" | "cold";
export type Level = "high" | "medium" | "low";

export interface LeadNote {
  id: ID;
  text: string;
  author: string;
  createdAt: string;
}

export interface LeadAiInsights {
  buyingIntent: Level;
  requirements: string[];
  qualificationSummary: string;
  recommendedAction: string;
  generatedAt: string;
  sourceCallId: ID | null;
}

export interface Lead {
  id: ID;
  name: string;
  phone: string;
  email: string;
  location: string;
  propertyType: PropertyType | null;
  configuration: string | null;
  /** Budget in INR. */
  budget: number | null;
  purchasePurpose: string | null;
  buyingTimeline: string | null;
  source: LeadSource;
  score: number;
  priority: LeadPriority;
  status: LeadStatus;
  assignedToId: ID | null;
  createdAt: string;
  lastActivityAt: string;
  notes: LeadNote[];
  aiInsights: LeadAiInsights | null;
}

export interface LeadInput {
  name: string;
  phone: string;
  email: string;
  location: string;
  propertyType: PropertyType | null;
  configuration: string | null;
  budget: number | null;
  purchasePurpose: string | null;
  buyingTimeline: string | null;
  source: LeadSource;
  priority: LeadPriority;
  status: LeadStatus;
  assignedToId: ID | null;
}

export type ActivityType =
  | "lead_created"
  | "call_initiated"
  | "call_completed"
  | "ai_analysis_completed"
  | "lead_updated"
  | "lead_qualified"
  | "followup_created"
  | "site_visit_scheduled"
  | "note_added";

export interface Activity {
  id: ID;
  leadId: ID;
  leadName: string;
  type: ActivityType;
  description: string;
  actor: string;
  createdAt: string;
}
