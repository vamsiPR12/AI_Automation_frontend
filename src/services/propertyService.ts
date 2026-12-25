import { isDemoMode } from "@/config/appConfig";
import { demoProperties } from "@/data/demoData/handlers";
import type { Property, PropertyInput } from "@/types/property";
import { api } from "./api";
import { endpoints as e } from "./endpoints";

export const propertyService = {
  list: (): Promise<Property[]> =>
    isDemoMode() ? demoProperties.list() : api.call<Property[]>(e.properties.list),
  get: (id: string): Promise<Property> =>
    isDemoMode() ? demoProperties.get(id) : api.call<Property>(e.properties.get, { params: { id } }),
  create: (input: PropertyInput): Promise<Property> =>
    isDemoMode() ? demoProperties.create(input) : api.call<Property>(e.properties.create, { body: input }),
  update: (id: string, patch: Partial<PropertyInput>): Promise<Property> =>
    isDemoMode() ? demoProperties.update(id, patch) : api.call<Property>(e.properties.update, { params: { id }, body: patch }),
  remove: (id: string): Promise<void> =>
    isDemoMode() ? demoProperties.remove(id) : api.call<void>(e.properties.remove, { params: { id } }),
};
