import { isDemoMode } from "@/config/appConfig";
import { demoFollowUps, demoSiteVisits } from "@/data/demoData/handlers";
import type { FollowUp, FollowUpInput, SiteVisit, SiteVisitInput } from "@/types/followup";
import { api } from "./api";
import { endpoints as e } from "./endpoints";

export type FollowUpPatch = Partial<Pick<FollowUp, "date" | "time" | "assignedToId" | "reason" | "notes" | "status">>;
export type SiteVisitPatch = Partial<Pick<SiteVisit, "date" | "time" | "assignedToId" | "notes" | "status" | "propertyId">>;

export const followupService = {
  list: (): Promise<FollowUp[]> =>
    isDemoMode() ? demoFollowUps.list() : api.call<FollowUp[]>(e.followUps.list),
  create: (input: FollowUpInput): Promise<FollowUp> =>
    isDemoMode() ? demoFollowUps.create(input) : api.call<FollowUp>(e.followUps.create, { body: input }),
  update: (id: string, patch: FollowUpPatch): Promise<FollowUp> =>
    isDemoMode() ? demoFollowUps.update(id, patch) : api.call<FollowUp>(e.followUps.update, { params: { id }, body: patch }),
};

export const siteVisitService = {
  list: (): Promise<SiteVisit[]> =>
    isDemoMode() ? demoSiteVisits.list() : api.call<SiteVisit[]>(e.siteVisits.list),
  create: (input: SiteVisitInput): Promise<SiteVisit> =>
    isDemoMode() ? demoSiteVisits.create(input) : api.call<SiteVisit>(e.siteVisits.create, { body: input }),
  update: (id: string, patch: SiteVisitPatch): Promise<SiteVisit> =>
    isDemoMode() ? demoSiteVisits.update(id, patch) : api.call<SiteVisit>(e.siteVisits.update, { params: { id }, body: patch }),
};
