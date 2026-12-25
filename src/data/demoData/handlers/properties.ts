import type { Property, PropertyInput } from "@/types/property";
import { clone, delay, getDb, nextId, persist } from "../db";
import { notFound } from "./shared";

export const demoProperties = {
  async list(): Promise<Property[]> {
    await delay();
    return clone(getDb().properties);
  },
  async get(id: string): Promise<Property> {
    await delay(150);
    return clone(getDb().properties.find((p) => p.id === id) ?? notFound("Property"));
  },
  async create(input: PropertyInput): Promise<Property> {
    await delay(350);
    const property: Property = { ...input, id: nextId("PR"), createdAt: new Date().toISOString() };
    getDb().properties.unshift(property);
    persist();
    return clone(property);
  },
  async update(id: string, patch: Partial<PropertyInput>): Promise<Property> {
    await delay(300);
    const db = getDb();
    const property = db.properties.find((p) => p.id === id) ?? notFound("Property");
    Object.assign(property, patch);
    if (patch.name) {
      for (const visit of db.siteVisits) if (visit.propertyId === id) visit.propertyName = patch.name;
    }
    persist();
    return clone(property);
  },
  async remove(id: string): Promise<void> {
    await delay(300);
    const db = getDb();
    db.properties = db.properties.filter((p) => p.id !== id);
    db.siteVisits = db.siteVisits.filter((v) => v.propertyId !== id);
    persist();
  },
};
