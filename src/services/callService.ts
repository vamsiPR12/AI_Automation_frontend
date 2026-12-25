import { isDemoMode } from "@/config/appConfig";
import { demoCalls } from "@/data/demoData/handlers";
import type { AiSettings, AnalysisStats, Call, ConsentStatus } from "@/types/call";
import { api } from "./api";
import { endpoints as e } from "./endpoints";

/**
 * Calling and call-analysis service.
 *
 * The frontend only asks the backend to start or end a call through the telephony
 * integration, then displays the statuses the backend reports. Recording, transcription and
 * AI analysis all happen in the backend; nothing here records or analyses audio.
 */
export const callService = {
  list: (): Promise<Call[]> => (isDemoMode() ? demoCalls.list() : api.call<Call[]>(e.calls.list)),
  get: (id: string): Promise<Call> =>
    isDemoMode() ? demoCalls.get(id) : api.call<Call>(e.calls.get, { params: { id } }),
  initiate: (leadId: string): Promise<Call> =>
    isDemoMode() ? demoCalls.initiate(leadId) : api.call<Call>(e.calls.initiate, { body: { leadId } }),
  end: (id: string): Promise<Call> =>
    isDemoMode() ? demoCalls.end(id) : api.call<Call>(e.calls.end, { params: { id } }),
  control: (id: string, action: "mute" | "unmute" | "hold" | "resume"): Promise<void> =>
    isDemoMode() ? demoCalls.control() : api.call<void>(e.calls.control, { params: { id }, body: { action } }),
  updateNotes: (id: string, notes: string): Promise<Call> =>
    isDemoMode() ? demoCalls.updateNotes(id, notes) : api.call<Call>(e.calls.updateNotes, { params: { id }, body: { notes } }),
  updateConsent: (id: string, consent: ConsentStatus): Promise<Call> =>
    isDemoMode() ? demoCalls.updateConsent(id, consent) : api.call<Call>(e.calls.updateNotes, { params: { id }, body: { consent } }),

  // Call analysis
  analysisStats: (): Promise<AnalysisStats> =>
    isDemoMode() ? demoCalls.stats() : api.call<AnalysisStats>(e.callAnalysis.stats),
  reviewField: (callId: string, fieldId: string, decision: "approve" | "reject"): Promise<Call> =>
    isDemoMode()
      ? demoCalls.reviewField(callId, fieldId, decision)
      : api.call<Call>(e.callAnalysis.reviewField, { params: { id: callId, fieldId }, body: { decision } }),
  retryAnalysis: (id: string): Promise<Call> =>
    isDemoMode() ? demoCalls.retryAnalysis(id) : api.call<Call>(e.callAnalysis.retry, { params: { id } }),
  getSettings: (): Promise<AiSettings> =>
    isDemoMode() ? demoCalls.getSettings() : api.call<AiSettings>(e.callAnalysis.getSettings),
  updateSettings: (settings: AiSettings): Promise<AiSettings> =>
    isDemoMode() ? demoCalls.updateSettings(settings) : api.call<AiSettings>(e.callAnalysis.updateSettings, { body: settings }),
};
