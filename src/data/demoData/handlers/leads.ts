import type { Activity, Lead, LeadInput } from "@/types/lead";
import { priorityFromScore } from "@/utils/leadScore";
import { clone, delay, getDb, nextId, persist } from "../db";
import { currentActor, findLead, logActivity, memberName, syncLiveCalls } from "./shared";

function create(input: LeadInput, actor: string, score = 40): Lead {
  const db = getDb();
  const now = new Date().toISOString();
  const lead: Lead = {
    ...input,
    id: nextId("LD"),
    score,
    priority: input.priority ?? priorityFromScore(score),
    createdAt: now,
    lastActivityAt: now,
    notes: [],
    aiInsights: null,
  };
  db.leads.unshift(lead);
  logActivity(db, lead, "lead_created", `Lead created from ${input.source.replace("_", " ")}`, actor);
  return lead;
}

export const demoLeads = {
  async list(): Promise<Lead[]> {
    await delay();
    return clone(syncLiveCalls().leads);
  },
  async get(id: string): Promise<Lead> {
    await delay(150);
    return clone(findLead(syncLiveCalls(), id));
  },
  async create(input: LeadInput): Promise<Lead> {
    await delay(350);
    const lead = create(input, currentActor(getDb()));
    persist();
    return clone(lead);
  },
  async update(id: string, patch: Partial<LeadInput>): Promise<Lead> {
    await delay(300);
    const db = getDb();
    const lead = findLead(db, id);
    const before = { status: lead.status, assignedToId: lead.assignedToId };
    Object.assign(lead, patch);
    const actor = currentActor(db);
    if (patch.status && patch.status !== before.status) {
      const qualified = patch.status === "qualified";
      logActivity(db, lead, qualified ? "lead_qualified" : "lead_updated", qualified ? "Lead marked as qualified" : `Status changed to ${patch.status.replace(/_/g, " ")}`, actor);
    } else if (patch.assignedToId !== undefined && patch.assignedToId !== before.assignedToId) {
      logActivity(db, lead, "lead_updated", `Assigned to ${memberName(db, patch.assignedToId)}`, actor);
    } else {
      logActivity(db, lead, "lead_updated", "Lead details updated", actor);
    }
    persist();
    return clone(lead);
  },
  async remove(id: string): Promise<void> {
    await delay(300);
    const db = getDb();
    findLead(db, id);
    db.leads = db.leads.filter((l) => l.id !== id);
    db.activities = db.activities.filter((a) => a.leadId !== id);
    db.calls = db.calls.filter((c) => c.leadId !== id);
    db.followUps = db.followUps.filter((f) => f.leadId !== id);
    db.siteVisits = db.siteVisits.filter((v) => v.leadId !== id);
    persist();
  },
  async importMany(inputs: LeadInput[]): Promise<{ imported: number }> {
    await delay(500);
    const actor = currentActor(getDb());
    for (const input of [...inputs].reverse()) create(input, actor, 35);
    persist();
    return { imported: inputs.length };
  },
  async addNote(id: string, text: string): Promise<Lead> {
    await delay(250);
    const db = getDb();
    const lead = findLead(db, id);
    const actor = currentActor(db);
    lead.notes.unshift({ id: nextId("NOTE"), text, author: actor, createdAt: new Date().toISOString() });
    logActivity(db, lead, "note_added", "Note added", actor);
    persist();
    return clone(lead);
  },
  async activities(leadId: string): Promise<Activity[]> {
    await delay(150);
    return clone(syncLiveCalls().activities.filter((a) => a.leadId === leadId));
  },
  async recentActivities(limit: number): Promise<Activity[]> {
    await delay(150);
    return clone(syncLiveCalls().activities.slice(0, limit));
  },
};
