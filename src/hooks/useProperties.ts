import { useQuery } from "@tanstack/react-query";
import { propertyService } from "@/services/propertyService";
import type { PropertyInput } from "@/types/property";
import { useAppMutation } from "./useAppMutation";

export const useProperties = () => useQuery({ queryKey: ["properties"], queryFn: propertyService.list });
export const useProperty = (id: string) =>
  useQuery({ queryKey: ["properties", id], queryFn: () => propertyService.get(id), retry: false });
export const useCreateProperty = () => useAppMutation(propertyService.create, { success: (p) => `${p.name} added` });
export const useUpdateProperty = () =>
  useAppMutation((v: { id: string; patch: Partial<PropertyInput> }) => propertyService.update(v.id, v.patch), { success: "Property updated" });
export const useDeleteProperty = () => useAppMutation(propertyService.remove, { success: "Property deleted" });
