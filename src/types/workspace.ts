import type { ID } from "./common";

export type KnowledgeSection =
  | "company_profile"
  | "property_information"
  | "pricing"
  | "amenities"
  | "location_details"
  | "faqs"
  | "payment_plans"
  | "booking_procedures"
  | "terms_conditions";

export type DocumentProcessingStatus = "uploaded" | "processing" | "processed" | "failed";

export interface KnowledgeDocument {
  id: ID;
  name: string;
  fileType: "PDF" | "DOCX" | "TXT";
  section: KnowledgeSection;
  uploadedAt: string;
  sizeBytes: number;
  status: DocumentProcessingStatus;
  active: boolean;
}

export type IntegrationKey =
  | "telephony"
  | "whatsapp"
  | "email"
  | "website_lead_capture"
  | "property_portals";

export type IntegrationStatus = "connected" | "disconnected" | "configuration_required";

export interface Integration {
  key: IntegrationKey;
  name: string;
  description: string;
  status: IntegrationStatus;
  provider: string | null;
  lastSyncedAt: string | null;
}

export interface AppNotification {
  id: ID;
  title: string;
  description: string;
  createdAt: string;
  read: boolean;
  link: "leads" | "follow-ups" | "ai-insights" | "site-visits" | "call-history";
}

export interface NotificationPreferences {
  newLead: boolean;
  followUpDue: boolean;
  aiAnalysisReady: boolean;
  siteVisitReminder: boolean;
  weeklyReport: boolean;
}
