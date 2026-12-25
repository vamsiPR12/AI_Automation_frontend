import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { callService } from "@/services/callService";
import type { AiSettings, Call, ConsentStatus } from "@/types/call";
import { useAppMutation } from "./useAppMutation";

const ACTIVE: Call["status"][] = ["initiated", "ringing", "connected", "in_progress"];

export function isCallActive(call: Call): boolean {
  return ACTIVE.includes(call.status);
}
export function isAnalysisRunning(call: Call): boolean {
  return call.analysisStatus === "recording_processing" || call.analysisStatus === "transcription_completed";
}

/** Polls while a call is live or being processed, so backend status changes show up. */
export const useCalls = () =>
  useQuery({
    queryKey: ["calls"],
    queryFn: callService.list,
    refetchInterval: (query) => {
      const calls = query.state.data;
      if (!calls) return false;
      if (calls.some(isCallActive)) return 1000;
      return calls.some(isAnalysisRunning) ? 2500 : false;
    },
  });

export const useCall = (id: string) =>
  useQuery({
    queryKey: ["calls", id],
    queryFn: () => callService.get(id),
    retry: false,
    refetchInterval: (query) => {
      const call = query.state.data;
      return call && (isCallActive(call) || isAnalysisRunning(call)) ? 2000 : false;
    },
  });

/** Refreshes lead data whenever a call's status or analysis moves on. Mounted once in the app shell. */
export function useCallStatusSync() {
  const queryClient = useQueryClient();
  const { data } = useCalls();
  const previous = useRef<string | null>(null);
  useEffect(() => {
    if (!data) return;
    const signature = data.map((c) => `${c.id}:${c.status}:${c.analysisStatus}`).join("|");
    if (previous.current !== null && previous.current !== signature) {
      void queryClient.invalidateQueries({ predicate: (q) => q.queryKey[0] !== "calls" });
    }
    previous.current = signature;
  }, [data, queryClient]);
}

export const useAnalysisStats = () => useQuery({ queryKey: ["analysis-stats"], queryFn: callService.analysisStats });
export const useAiSettings = () => useQuery({ queryKey: ["ai-settings"], queryFn: callService.getSettings });

export const useInitiateCall = () => useAppMutation(callService.initiate);
export const useEndCall = () => useAppMutation(callService.end);
export const useCallControl = () =>
  useAppMutation((v: { id: string; action: "mute" | "unmute" | "hold" | "resume" }) => callService.control(v.id, v.action));
export const useUpdateCallNotes = () =>
  useAppMutation((v: { id: string; notes: string }) => callService.updateNotes(v.id, v.notes), { success: "Call notes saved" });
export const useUpdateConsent = () =>
  useAppMutation((v: { id: string; consent: ConsentStatus }) => callService.updateConsent(v.id, v.consent), { success: "Consent status updated" });
export const useReviewField = () =>
  useAppMutation(
    (v: { callId: string; fieldId: string; decision: "approve" | "reject" }) => callService.reviewField(v.callId, v.fieldId, v.decision),
    { success: (_d, v) => (v.decision === "approve" ? "Value approved and saved to the lead" : "Value rejected") },
  );
export const useRetryAnalysis = () => useAppMutation(callService.retryAnalysis, { success: "Analysis re-queued" });
export const useUpdateAiSettings = () =>
  useAppMutation((s: AiSettings) => callService.updateSettings(s), { success: "AI settings saved" });
