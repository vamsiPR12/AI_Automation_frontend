import type { ID } from "./common";
import type { Level } from "./lead";

export type CallType = "human" | "ai";

export type CallStatus =
  | "initiated"
  | "ringing"
  | "connected"
  | "in_progress"
  | "completed"
  | "no_answer"
  | "failed";

/** Post-call pipeline, reported by the backend. The frontend never computes it. */
export type AnalysisStatus =
  | "not_started"
  | "recording_processing"
  | "transcription_completed"
  | "analysis_completed"
  | "analysis_failed";

export type ConsentStatus = "consented" | "declined" | "not_disclosed" | "unknown";

export type CallOutcome =
  | "interested"
  | "qualified"
  | "site_visit_booked"
  | "callback_requested"
  | "not_interested"
  | "no_response";

export interface Recording {
  status: "unavailable" | "processing" | "available" | "failed";
  durationSec: number;
  /** Signed playback URL from the backend; null in demo mode. */
  url: string | null;
}

export type Speaker = "representative" | "customer" | "ai_agent";

export interface TranscriptMessage {
  id: ID;
  speaker: Speaker;
  text: string;
  timestampSec: number;
}

export interface CallSummary {
  summary: string;
  customerInterest: string;
  propertyRequirements: string;
  budget: string;
  preferredLocation: string;
  purchaseTimeline: string;
  objections: string[];
  customerQuestions: string[];
  nextAction: string;
  sentiment: "positive" | "neutral" | "negative";
  intent: Level;
}

export type ExtractableField =
  | "budget"
  | "location"
  | "propertyType"
  | "configuration"
  | "buyingTimeline"
  | "purchasePurpose";

export type ExtractionStatus = "pending" | "approved" | "rejected" | "auto_applied";

export interface ExtractedField {
  id: ID;
  field: ExtractableField;
  previousValue: string | null;
  extractedValue: string;
  /** 0-1, when the backend supplies it. */
  confidence: number | null;
  status: ExtractionStatus;
}

export interface Call {
  id: ID;
  leadId: ID;
  leadName: string;
  phone: string;
  type: CallType;
  status: CallStatus;
  analysisStatus: AnalysisStatus;
  startedAt: string;
  connectedAt: string | null;
  endedAt: string | null;
  durationSec: number;
  agentId: ID;
  agentName: string;
  campaignId: ID | null;
  outcome: CallOutcome | null;
  consent: ConsentStatus;
  notes: string;
  recording: Recording;
  transcript: TranscriptMessage[] | null;
  summary: CallSummary | null;
  extraction: ExtractedField[] | null;
  processingTimeSec: number | null;
}

export type UpdateMode = "auto" | "approval";
export type AutoUpdateSettings = Record<ExtractableField, UpdateMode>;

export interface AiSettings {
  analysisEnabled: boolean;
  summaryLength: "short" | "standard" | "detailed";
  summaryLanguage: string;
  includeSentiment: boolean;
  autoUpdate: AutoUpdateSettings;
}

export interface AnalysisStats {
  totalAnalysed: number;
  successful: number;
  pending: number;
  failed: number;
  avgProcessingSec: number;
}
