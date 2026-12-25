import { useQuery } from "@tanstack/react-query";
import { leadService } from "@/services/leadService";
import type { LeadInput } from "@/types/lead";
import { useAppMutation } from "./useAppMutation";

export const useLeads = () => useQuery({ queryKey: ["leads"], queryFn: leadService.list });
export const useLead = (id: string) =>
  useQuery({ queryKey: ["leads", id], queryFn: () => leadService.get(id), retry: false });
export const useLeadActivities = (id: string) =>
  useQuery({ queryKey: ["leads", id, "activities"], queryFn: () => leadService.activities(id) });
export const useRecentActivities = (limit = 8) =>
  useQuery({ queryKey: ["activities", limit], queryFn: () => leadService.recentActivities(limit) });

export const useCreateLead = () => useAppMutation(leadService.create, { success: (l) => `Lead ${l.id} created` });
export const useUpdateLead = (success = "Lead updated") =>
  useAppMutation((v: { id: string; patch: Partial<LeadInput> }) => leadService.update(v.id, v.patch), { success });
export const useDeleteLead = () => useAppMutation(leadService.remove, { success: "Lead deleted" });
export const useImportLeads = () =>
  useAppMutation(leadService.importMany, { success: (r) => `${r.imported} leads imported` });
export const useAddLeadNote = () =>
  useAppMutation((v: { id: string; text: string }) => leadService.addNote(v.id, v.text), { success: "Note added" });
