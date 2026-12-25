import type { ID } from "./common";

export type PropertyType = "apartment" | "villa" | "plot" | "commercial" | "independent_house";
export type Availability = "available" | "reserved" | "sold" | "unavailable";

export interface Property {
  id: ID;
  name: string;
  description: string;
  type: PropertyType;
  address: string;
  location: string;
  city: string;
  state: string;
  price: number;
  bedrooms: number;
  bathrooms: number;
  areaSqFt: number;
  amenities: string[];
  images: string[];
  availability: Availability;
  createdAt: string;
}

export type PropertyInput = Omit<Property, "id" | "createdAt">;
