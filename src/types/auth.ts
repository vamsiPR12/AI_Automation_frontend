import type { ID } from "./common";
import type { TeamRole } from "./team";

export interface User {
  id: ID;
  fullName: string;
  email: string;
  phone: string;
  role: TeamRole;
  emailVerified: boolean;
}

/** The tenant. Always supplied by the backend, never hardcoded in the UI. */
export interface Business {
  id: ID;
  name: string;
  type: string;
  email: string;
  phone: string;
  website: string;
  address: string;
  city: string;
  state: string;
  employees: string;
  salesExecutives: string;
  propertyCategories: string[];
  onboardingCompleted: boolean;
}

export interface AuthSession {
  token: string;
  user: User;
  business: Business;
}

export interface LoginPayload {
  email: string;
  password: string;
  rememberMe: boolean;
}

export interface RegisterPayload {
  fullName: string;
  businessName: string;
  email: string;
  phone: string;
  password: string;
}

export interface OnboardingPayload {
  business: Pick<
    Business,
    "name" | "type" | "email" | "phone" | "website" | "address" | "city" | "state"
  >;
  planId: import("./subscription").PlanId;
  employees: string;
  salesExecutives: string;
  operatingCity: string;
  propertyCategories: string[];
}
