import type { Option, Tone } from "@/types/common";
import type {
  AnalysisStatus,
  CallOutcome,
  CallStatus,
  CallType,
  ConsentStatus,
  ExtractableField,
  ExtractionStatus,
} from "@/types/call";
import type { ActivityType, LeadPriority, LeadSource, LeadStatus, LeadTemperature } from "@/types/lead";
import type { Availability, PropertyType } from "@/types/property";
import type { CampaignStatus } from "@/types/agent";
import type { FollowUpStatus, VisitStatus } from "@/types/followup";
import type { Permission, TeamRole } from "@/types/team";
import type {
  DocumentProcessingStatus,
  IntegrationStatus,
  KnowledgeSection,
} from "@/types/workspace";

export interface Meta {
  label: string;
  tone: Tone;
}

const m = (label: string, tone: Tone = "neutral"): Meta => ({ label, tone });

export const LEAD_STATUS: Record<LeadStatus, Meta> = {
  new: m("New", "info"),
  contacted: m("Contacted", "neutral"),
  interested: m("Interested", "primary"),
  qualified: m("Qualified", "ai"),
  site_visit_scheduled: m("Site Visit Scheduled", "warning"),
  negotiation: m("Negotiation", "warning"),
  converted: m("Converted", "success"),
  lost: m("Lost", "danger"),
};

export const LEAD_SOURCE: Record<LeadSource, Meta> = {
  website: m("Website"),
  whatsapp: m("WhatsApp"),
  phone: m("Phone"),
  property_portal: m("Property Portals"),
  referral: m("Referrals"),
  social_media: m("Social Media"),
  unknown: m("Unknown"),
};

export const LEAD_PRIORITY: Record<LeadPriority, Meta> = {
  high: m("High", "danger"),
  medium: m("Medium", "warning"),
  low: m("Low", "neutral"),
};

export const LEAD_TEMPERATURE: Record<LeadTemperature, Meta> = {
  hot: m("Hot", "danger"),
  warm: m("Warm", "warning"),
  cold: m("Cold", "info"),
};

export const PROPERTY_TYPE: Record<PropertyType, Meta> = {
  apartment: m("Apartment"),
  villa: m("Villa"),
  plot: m("Plot"),
  commercial: m("Commercial"),
  independent_house: m("Independent House"),
};

export const AVAILABILITY: Record<Availability, Meta> = {
  available: m("Available", "success"),
  reserved: m("Reserved", "warning"),
  sold: m("Sold", "neutral"),
  unavailable: m("Unavailable", "danger"),
};

export const CALL_TYPE: Record<CallType, Meta> = {
  human: m("Human Call", "primary"),
  ai: m("AI Call", "ai"),
};

export const CALL_STATUS: Record<CallStatus, Meta> = {
  initiated: m("Call Initiated", "info"),
  ringing: m("Ringing", "info"),
  connected: m("Connected", "success"),
  in_progress: m("In Progress", "success"),
  completed: m("Completed", "neutral"),
  no_answer: m("No Answer", "warning"),
  failed: m("Failed", "danger"),
};

export const ANALYSIS_STATUS: Record<AnalysisStatus, Meta> = {
  not_started: m("Not Started", "neutral"),
  recording_processing: m("Recording Processing", "warning"),
  transcription_completed: m("Transcription Completed", "info"),
  analysis_completed: m("AI Analysis Completed", "ai"),
  analysis_failed: m("Analysis Failed", "danger"),
};

export const CONSENT: Record<ConsentStatus, Meta> = {
  consented: m("Disclosed, customer consented", "success"),
  declined: m("Disclosed, customer declined", "danger"),
  not_disclosed: m("Recording not disclosed", "warning"),
  unknown: m("Consent status unknown", "neutral"),
};

export const CALL_OUTCOME: Record<CallOutcome, Meta> = {
  interested: m("Interested", "primary"),
  qualified: m("Qualified", "ai"),
  site_visit_booked: m("Site Visit Booked", "success"),
  callback_requested: m("Callback Requested", "warning"),
  not_interested: m("Not Interested", "danger"),
  no_response: m("No Response", "neutral"),
};

export const EXTRACTABLE_FIELD: Record<ExtractableField, string> = {
  budget: "Budget",
  location: "Preferred Location",
  propertyType: "Property Type",
  configuration: "Configuration",
  buyingTimeline: "Buying Timeline",
  purchasePurpose: "Purchase Purpose",
};

export const EXTRACTION_STATUS: Record<ExtractionStatus, Meta> = {
  pending: m("Awaiting approval", "warning"),
  approved: m("Approved", "success"),
  rejected: m("Rejected", "danger"),
  auto_applied: m("Auto-applied, unverified", "ai"),
};

export const CAMPAIGN_STATUS: Record<CampaignStatus, Meta> = {
  draft: m("Draft", "neutral"),
  scheduled: m("Scheduled", "info"),
  running: m("Running", "success"),
  paused: m("Paused", "warning"),
  completed: m("Completed", "primary"),
  failed: m("Failed", "danger"),
};

export const FOLLOWUP_STATUS: Record<FollowUpStatus, Meta> = {
  pending: m("Pending", "warning"),
  completed: m("Completed", "success"),
  cancelled: m("Cancelled", "neutral"),
};

export const VISIT_STATUS: Record<VisitStatus, Meta> = {
  scheduled: m("Scheduled", "info"),
  completed: m("Completed", "success"),
  cancelled: m("Cancelled", "neutral"),
};

export const TEAM_ROLE: Record<TeamRole, Meta> = {
  business_owner: m("Business Owner", "primary"),
  administrator: m("Administrator", "ai"),
  manager: m("Manager", "info"),
  sales_executive: m("Sales Executive", "neutral"),
};

export const PERMISSION: Record<Permission, string> = {
  "leads.manage": "Create and edit leads",
  "leads.assign": "Assign leads",
  "calls.make": "Make calls",
  "properties.manage": "Manage properties",
  "team.manage": "Manage team members",
  "billing.manage": "Manage billing",
  "ai.configure": "Configure AI",
  "analytics.view": "View analytics",
};

export const DOCUMENT_STATUS: Record<DocumentProcessingStatus, Meta> = {
  uploaded: m("Uploaded", "info"),
  processing: m("Processing", "warning"),
  processed: m("Processed", "success"),
  failed: m("Failed", "danger"),
};

export const INTEGRATION_STATUS: Record<IntegrationStatus, Meta> = {
  connected: m("Connected", "success"),
  disconnected: m("Disconnected", "neutral"),
  configuration_required: m("Configuration Required", "warning"),
};

export const KNOWLEDGE_SECTION: Record<KnowledgeSection, string> = {
  company_profile: "Company Profile",
  property_information: "Property Information",
  pricing: "Pricing",
  amenities: "Amenities",
  location_details: "Location Details",
  faqs: "Frequently Asked Questions",
  payment_plans: "Payment Plans",
  booking_procedures: "Booking Procedures",
  terms_conditions: "Terms and Conditions",
};

export const ACTIVITY_LABEL: Record<ActivityType, string> = {
  lead_created: "Lead Created",
  call_initiated: "Call Initiated",
  call_completed: "Call Completed",
  ai_analysis_completed: "AI Analysis Completed",
  lead_updated: "Lead Updated",
  lead_qualified: "Lead Qualified",
  followup_created: "Follow-up Created",
  site_visit_scheduled: "Property Visit Scheduled",
  note_added: "Note Added",
};

export function toOptions<K extends string>(map: Record<K, Meta | string>): Option<K>[] {
  return (Object.keys(map) as K[]).map((value) => {
    const entry = map[value];
    return { value, label: typeof entry === "string" ? entry : entry.label };
  });
}

export const BUYING_TIMELINES = [
  "Immediately",
  "Within 3 months",
  "3 to 6 months",
  "6 to 12 months",
  "More than a year",
];
export const PURCHASE_PURPOSES = ["Self use", "Investment", "Rental income", "Second home"];
export const CONFIGURATIONS = ["1BHK", "2BHK", "3BHK", "4BHK", "Duplex", "Plot", "Office space"];
export const BUSINESS_TYPES = [
  "Real estate agency",
  "Property developer",
  "Builder",
  "Real estate sales company",
  "Property consultant",
  "Real estate marketing company",
];
