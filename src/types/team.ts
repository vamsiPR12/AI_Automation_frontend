import type { ID } from "./common";

export type TeamRole = "business_owner" | "administrator" | "manager" | "sales_executive";

export type Permission =
  | "leads.manage"
  | "leads.assign"
  | "calls.make"
  | "properties.manage"
  | "team.manage"
  | "billing.manage"
  | "ai.configure"
  | "analytics.view";

export interface TeamMember {
  id: ID;
  name: string;
  email: string;
  phone: string;
  role: TeamRole;
  active: boolean;
  joinedAt: string;
  permissions: Permission[];
  assignedLeads: number;
  callsCompleted: number;
  qualifiedLeads: number;
  convertedLeads: number;
  /** 0-100 composite score supplied by the backend. */
  performance: number;
}

export interface TeamMemberInput {
  name: string;
  email: string;
  phone: string;
  role: TeamRole;
  permissions: Permission[];
  active: boolean;
  /** Required when creating an employee; optional when changing an existing password. */
  password?: string;
}
