import type { AiSettings, AnalysisStats, Call } from "@/types/call";
import { ApiError } from "@/services/api";
import { clone, delay, getDb, nextId, persist } from "../db";
import { applyField, currentActor, findLead, logActivity, notFound, syncLiveCalls } from "./shared";

function findCall(id: string): Call {
  return syncLiveCalls().calls.find((c) => c.id === id) ?? notFound("Call");
}

export const demoCalls = {
  async list(): Promise<Call[]> {
    await delay();
    return clone(syncLiveCalls().calls);
  },
  async get(id: string): Promise<Call> {
    await delay(120);
    return clone(findCall(id));
  },
  /** DEMO: creates a simulated call record. No phone call is placed. */
  async initiate(leadId: string): Promise<Call> {
    await delay(300);
    const db = syncLiveCalls();
    const lead = findLead(db, leadId);
    const active = db.calls.find((c) => db.liveCallIds.includes(c.id) && c.endedAt === null);
    if (active) throw new ApiError("Another call is already in progress.", 409, "CALL_IN_PROGRESS");
    const actor = currentActor(db);
    const call: Call = {
      id: nextId("CL"),
      leadId: lead.id,
      leadName: lead.name,
      phone: lead.phone,
      type: "human",
      status: "initiated",
      analysisStatus: "not_started",
      startedAt: new Date().toISOString(),
      connectedAt: null,
      endedAt: null,
      durationSec: 0,
      agentId: db.session?.user.id ?? "demo-user",
      agentName: actor,
      campaignId: null,
      outcome: null,
      consent: "unknown",
      notes: "",
      recording: { status: "unavailable", durationSec: 0, url: null },
      transcript: null,
      summary: null,
      extraction: null,
      processingTimeSec: null,
    };
    db.calls.unshift(call);
    db.liveCallIds.push(call.id);
    logActivity(db, lead, "call_initiated", "Call initiated (simulated in demo mode)", actor);
    persist();
    return clone(call);
  },
  async end(id: string): Promise<Call> {
    await delay(200);
    const db = syncLiveCalls();
    const call = findCall(id);
    if (call.endedAt !== null) return clone(call);
    const now = new Date();
    call.endedAt = now.toISOString();
    if (call.connectedAt) {
      call.status = "completed";
      call.durationSec = Math.max(1, Math.round((now.getTime() - new Date(call.connectedAt).getTime()) / 1000));
      call.recording = { status: "processing", durationSec: call.durationSec, url: null };
      call.analysisStatus = db.aiSettings.analysisEnabled ? "recording_processing" : "not_started";
      db.subscription.usage.callMinutesUsed += Math.ceil(call.durationSec / 60);
      const lead = db.leads.find((l) => l.id === call.leadId);
      if (lead) logActivity(db, lead, "call_completed", "Human call completed (simulated in demo mode)", call.agentName);
    } else {
      call.status = "no_answer";
      call.outcome = "no_response";
      db.liveCallIds = db.liveCallIds.filter((x) => x !== id);
    }
    persist();
    return clone(call);
  },
  async control(): Promise<void> {
    await delay(120);
  },
  async updateNotes(id: string, notes: string): Promise<Call> {
    await delay(200);
    const call = findCall(id);
    call.notes = notes;
    persist();
    return clone(call);
  },
  async updateConsent(id: string, consent: Call["consent"]): Promise<Call> {
    await delay(150);
    const call = findCall(id);
    call.consent = consent;
    persist();
    return clone(call);
  },
  async stats(): Promise<AnalysisStats> {
    await delay(150);
    const calls = syncLiveCalls().calls.filter((c) => c.status === "completed");
    const done = calls.filter((c) => c.analysisStatus === "analysis_completed");
    const times = done.map((c) => c.processingTimeSec).filter((t): t is number => t !== null);
    return {
      totalAnalysed: calls.filter((c) => c.analysisStatus !== "not_started").length,
      successful: done.length,
      pending: calls.filter((c) => ["recording_processing", "transcription_completed"].includes(c.analysisStatus)).length,
      failed: calls.filter((c) => c.analysisStatus === "analysis_failed").length,
      avgProcessingSec: times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : 0,
    };
  },
  async reviewField(callId: string, fieldId: string, decision: "approve" | "reject"): Promise<Call> {
    await delay(250);
    const db = getDb();
    const call = findCall(callId);
    const item = call.extraction?.find((f) => f.id === fieldId) ?? notFound("Extracted field");
    const lead = db.leads.find((l) => l.id === call.leadId);
    const actor = currentActor(db);
    if (decision === "approve") {
      if (lead) {
        applyField(lead, item.field, item.extractedValue);
        logActivity(db, lead, "lead_updated", `AI-extracted ${item.field} approved: ${item.extractedValue}`, actor);
      }
      item.status = "approved";
    } else {
      if (lead && item.status === "auto_applied") applyField(lead, item.field, item.previousValue);
      item.status = "rejected";
    }
    persist();
    return clone(call);
  },
  async retryAnalysis(id: string): Promise<Call> {
    await delay(300);
    const db = getDb();
    const call = findCall(id);
    call.analysisStatus = "recording_processing";
    call.recording.status = "processing";
    call.endedAt = new Date().toISOString();
    if (!db.liveCallIds.includes(id)) db.liveCallIds.push(id);
    persist();
    return clone(call);
  },
  async getSettings(): Promise<AiSettings> {
    await delay(120);
    return clone(getDb().aiSettings);
  },
  async updateSettings(settings: AiSettings): Promise<AiSettings> {
    await delay(300);
    getDb().aiSettings = clone(settings);
    persist();
    return clone(settings);
  },
};
