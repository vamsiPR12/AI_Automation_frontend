import type { ID } from "./common";

export type FollowUpStatus = "pending" | "completed" | "cancelled";

export interface FollowUp {
  id: ID;
  leadId: ID;
  customerName: string;
  phone: string;
  /** yyyy-MM-dd */
  date: string;
  /** HH:mm */
  time: string;
  assignedToId: ID | null;
  reason: string;
  notes: string;
  status: FollowUpStatus;
  source: "manual" | "ai_recommendation";
  createdAt: string;
}

export type FollowUpInput = Pick<
  FollowUp,
  "leadId" | "date" | "time" | "assignedToId" | "reason" | "notes" | "source"
>;

export type VisitStatus = "scheduled" | "completed" | "cancelled";

export interface SiteVisit {
  id: ID;
  leadId: ID;
  customerName: string;
  phone: string;
  propertyId: ID;
  propertyName: string;
  date: string;
  time: string;
  assignedToId: ID | null;
  status: VisitStatus;
  notes: string;
  createdAt: string;
}

export type SiteVisitInput = Pick<
  SiteVisit,
  "leadId" | "propertyId" | "date" | "time" | "assignedToId" | "notes"
>;
