import type { FollowUp, FollowUpInput, SiteVisit, SiteVisitInput } from "@/types/followup";
import { clone, delay, getDb, nextId, persist } from "../db";
import { currentActor, findLead, logActivity, notFound } from "./shared";

export const demoFollowUps = {
  async list(): Promise<FollowUp[]> {
    await delay();
    return clone(getDb().followUps);
  },
  async create(input: FollowUpInput): Promise<FollowUp> {
    await delay(300);
    const db = getDb();
    const lead = findLead(db, input.leadId);
    const followUp: FollowUp = {
      ...input,
      id: nextId("FU"),
      customerName: lead.name,
      phone: lead.phone,
      status: "pending",
      createdAt: new Date().toISOString(),
    };
    db.followUps.unshift(followUp);
    logActivity(db, lead, "followup_created", `Follow-up scheduled: ${input.reason}`, input.source === "ai_recommendation" ? "AI recommendation" : currentActor(db));
    persist();
    return clone(followUp);
  },
  async update(id: string, patch: Partial<Pick<FollowUp, "date" | "time" | "assignedToId" | "reason" | "notes" | "status">>): Promise<FollowUp> {
    await delay(250);
    const followUp = getDb().followUps.find((f) => f.id === id) ?? notFound("Follow-up");
    Object.assign(followUp, patch);
    persist();
    return clone(followUp);
  },
};

export const demoSiteVisits = {
  async list(): Promise<SiteVisit[]> {
    await delay();
    return clone(getDb().siteVisits);
  },
  async create(input: SiteVisitInput): Promise<SiteVisit> {
    await delay(300);
    const db = getDb();
    const lead = findLead(db, input.leadId);
    const property = db.properties.find((p) => p.id === input.propertyId) ?? notFound("Property");
    const visit: SiteVisit = {
      ...input,
      id: nextId("SV"),
      customerName: lead.name,
      phone: lead.phone,
      propertyName: property.name,
      status: "scheduled",
      createdAt: new Date().toISOString(),
    };
    db.siteVisits.unshift(visit);
    if (!["negotiation", "converted", "lost"].includes(lead.status)) lead.status = "site_visit_scheduled";
    logActivity(db, lead, "site_visit_scheduled", `Property visit booked for ${property.name}`, currentActor(db));
    persist();
    return clone(visit);
  },
  async update(id: string, patch: Partial<Pick<SiteVisit, "date" | "time" | "assignedToId" | "notes" | "status" | "propertyId">>): Promise<SiteVisit> {
    await delay(250);
    const db = getDb();
    const visit = db.siteVisits.find((v) => v.id === id) ?? notFound("Site visit");
    Object.assign(visit, patch);
    if (patch.propertyId) {
      visit.propertyName = db.properties.find((p) => p.id === patch.propertyId)?.name ?? visit.propertyName;
    }
    persist();
    return clone(visit);
  },
};
