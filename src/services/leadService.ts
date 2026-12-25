import { isDemoMode } from "@/config/appConfig";
import { demoLeads } from "@/data/demoData/handlers";
import type { Activity, Lead, LeadInput } from "@/types/lead";
import { api } from "./api";
import { endpoints as e } from "./endpoints";

export const leadService = {
  list: (): Promise<Lead[]> => (isDemoMode() ? demoLeads.list() : api.call<Lead[]>(e.leads.list)),
  get: (id: string): Promise<Lead> =>
    isDemoMode() ? demoLeads.get(id) : api.call<Lead>(e.leads.get, { params: { id } }),
  create: (input: LeadInput): Promise<Lead> =>
    isDemoMode() ? demoLeads.create(input) : api.call<Lead>(e.leads.create, { body: input }),
  update: (id: string, patch: Partial<LeadInput>): Promise<Lead> =>
    isDemoMode() ? demoLeads.update(id, patch) : api.call<Lead>(e.leads.update, { params: { id }, body: patch }),
  remove: (id: string): Promise<void> =>
    isDemoMode() ? demoLeads.remove(id) : api.call<void>(e.leads.remove, { params: { id } }),
  importMany: (leads: LeadInput[]): Promise<{ imported: number }> =>
    isDemoMode() ? demoLeads.importMany(leads) : api.call<{ imported: number }>(e.leads.import, { body: { leads } }),
  addNote: (id: string, text: string): Promise<Lead> =>
    isDemoMode() ? demoLeads.addNote(id, text) : api.call<Lead>(e.leads.addNote, { params: { id }, body: { text } }),
  activities: (id: string): Promise<Activity[]> =>
    isDemoMode() ? demoLeads.activities(id) : api.call<Activity[]>(e.leads.activities, { params: { id } }),
  recentActivities: (limit = 8): Promise<Activity[]> =>
    isDemoMode() ? demoLeads.recentActivities(limit) : api.call<Activity[]>(e.leads.recentActivities, { query: { limit } }),
};
