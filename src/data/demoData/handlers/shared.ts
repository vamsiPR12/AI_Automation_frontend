import type { Call, ExtractableField } from "@/types/call";
import type { Activity, Lead } from "@/types/lead";
import type { PropertyType } from "@/types/property";
import { ApiError } from "@/services/api";
import { parseINR } from "@/utils/formatters";
import { PROPERTY_TYPE } from "@/utils/labels";
import { priorityFromScore } from "@/utils/leadScore";
import { factsForLead, makeExtraction, makeSummary, makeTranscript } from "../callContent";
import { getDb, nextId, persist, type DemoDb } from "../db";

export function notFound(what: string): never {
  throw new ApiError(`${what} was not found.`, 404, "NOT_FOUND");
}

export function memberName(db: DemoDb, id: string | null): string {
  return db.team.find((t) => t.id === id)?.name ?? "Unassigned";
}

export function currentActor(db: DemoDb): string {
  return db.session?.user.fullName ?? "You";
}

export function logActivity(
  db: DemoDb,
  lead: Lead,
  type: Activity["type"],
  description: string,
  actor: string,
) {
  const createdAt = new Date().toISOString();
  db.activities.unshift({
    id: nextId("ACT"),
    leadId: lead.id,
    leadName: lead.name,
    type,
    description,
    actor,
    createdAt,
  });
  lead.lastActivityAt = createdAt;
}

export function findLead(db: DemoDb, id: string): Lead {
  return db.leads.find((l) => l.id === id) ?? notFound("Lead");
}

/** Writes an AI-extracted (or reverted) value onto the lead record. */
export function applyField(lead: Lead, field: ExtractableField, value: string | null) {
  switch (field) {
    case "budget":
      lead.budget = value === null ? null : parseINR(value);
      break;
    case "location":
      lead.location = value ?? "";
      break;
    case "propertyType": {
      const match = (Object.keys(PROPERTY_TYPE) as PropertyType[]).find(
        (k) => PROPERTY_TYPE[k].label === value,
      );
      lead.propertyType = match ?? null;
      break;
    }
    case "configuration":
      lead.configuration = value;
      break;
    case "buyingTimeline":
      lead.buyingTimeline = value;
      break;
    case "purchasePurpose":
      lead.purchasePurpose = value;
      break;
  }
}

const RING_MS = 2000;
const CONNECT_MS = 6000;
const PROGRESS_MS = 8000;
const TRANSCRIBE_MS = 5000;
const ANALYSE_MS = 10000;

function finishAnalysis(db: DemoDb, call: Call) {
  const lead = db.leads.find((l) => l.id === call.leadId);
  if (!lead) return;
  const facts = factsForLead(lead);
  call.summary = makeSummary(lead, facts);
  call.extraction = makeExtraction(lead, facts, db.aiSettings.autoUpdate, call.id);
  call.analysisStatus = "analysis_completed";
  call.processingTimeSec = Math.round(ANALYSE_MS / 1000);
  call.outcome = "interested";
  for (const item of call.extraction) {
    if (item.status === "auto_applied") applyField(lead, item.field, item.extractedValue);
  }
  lead.score = Math.max(lead.score, 72);
  lead.priority = priorityFromScore(lead.score);
  if (lead.status === "new") lead.status = "contacted";
  lead.aiInsights = {
    buyingIntent: "high",
    requirements: [
      call.summary.propertyRequirements,
      `Around ${facts.location}`,
      `Budget ${call.summary.budget}`,
    ],
    qualificationSummary: call.summary.summary,
    recommendedAction: call.summary.nextAction,
    generatedAt: new Date().toISOString(),
    sourceCallId: call.id,
  };
  db.subscription.usage.aiAnalysisRequests += 1;
  db.subscription.usage.transcriptionMinutesUsed += Math.ceil(call.durationSec / 60);
  logActivity(db, lead, "ai_analysis_completed", "AI analysis completed for the call (demo)", "AI");
  db.notifications.unshift({
    id: nextId("NT"),
    title: "AI analysis completed",
    description: `Call with ${lead.name} was analysed. Review the extracted details.`,
    createdAt: new Date().toISOString(),
    read: false,
    link: "ai-insights",
  });
}

/**
 * DEMO ONLY. Calls started from the UI have no telephony or AI behind them, so their
 * status is advanced by the clock here, standing in for the events the backend will send.
 */
export function syncLiveCalls(): DemoDb {
  const db = getDb();
  if (db.liveCallIds.length === 0) return db;
  const now = Date.now();
  let changed = false;
  const remaining: string[] = [];
  for (const id of db.liveCallIds) {
    const call = db.calls.find((c) => c.id === id);
    if (!call) {
      changed = true;
      continue;
    }
    const before = `${call.status}|${call.analysisStatus}`;
    let keep = true;
    if (call.endedAt === null) {
      const elapsed = now - new Date(call.startedAt).getTime();
      if (elapsed < RING_MS) call.status = "initiated";
      else if (elapsed < CONNECT_MS) call.status = "ringing";
      else {
        call.status = elapsed < PROGRESS_MS ? "connected" : "in_progress";
        call.connectedAt ??= new Date(new Date(call.startedAt).getTime() + CONNECT_MS).toISOString();
      }
    } else if (call.status !== "completed" || !db.aiSettings.analysisEnabled) {
      keep = false;
    } else {
      const since = now - new Date(call.endedAt).getTime();
      const lead = db.leads.find((l) => l.id === call.leadId);
      if (since < TRANSCRIBE_MS) {
        call.analysisStatus = "recording_processing";
        call.recording.status = "processing";
      } else {
        call.recording.status = "available";
        if (!call.transcript && lead) {
          call.transcript = makeTranscript(
            lead,
            factsForLead(lead),
            "representative",
            call.agentName,
            db.session?.business.name ?? "our company",
          );
        }
        if (since < ANALYSE_MS) call.analysisStatus = "transcription_completed";
        else {
          finishAnalysis(db, call);
          keep = false;
        }
      }
    }
    if (keep) remaining.push(id);
    if (!keep || before !== `${call.status}|${call.analysisStatus}`) changed = true;
  }
  db.liveCallIds = remaining;
  if (changed) persist();
  return db;
}
