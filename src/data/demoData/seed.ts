/**
 * Builds the DEMO dataset. Every name, number and figure here is sample data for testing the
 * UI and is never mixed with backend data. Dates are generated relative to "now".
 */
import { addDays, format, subDays, subHours, subMinutes } from "date-fns";
import apartmentInterior from "@/assets/properties/apartment-interior.asset.json";
import apartmentPool from "@/assets/properties/apartment-pool.asset.json";
import apartmentTowers from "@/assets/properties/apartment-towers.asset.json";
import commercial from "@/assets/properties/commercial.asset.json";
import independentHouse from "@/assets/properties/independent-house.asset.json";
import plot from "@/assets/properties/plot.asset.json";
import villa from "@/assets/properties/villa.asset.json";
import villaRow from "@/assets/properties/villa-row.asset.json";
import type { Campaign } from "@/types/agent";
import type { Call, CallOutcome } from "@/types/call";
import type { FollowUp, SiteVisit } from "@/types/followup";
import type { Activity, Lead, LeadSource, LeadStatus } from "@/types/lead";
import type { Property, PropertyType } from "@/types/property";
import type { Permission } from "@/types/team";
import { priorityFromScore } from "@/utils/leadScore";
import { demoFeaturesForPlan } from "@/utils/permissions";
import { factsForLead, makeExtraction, makeSummary, makeTranscript } from "./callContent";
import type { DemoDb, SeedTeamMember } from "./db";

export const DEMO_PRICES = { crm_only: 4999, ai_crm: 14999 } as const;
export const DEMO_BUSINESS_NAME = "Skyline Realty";
export const DEMO_AGENT_NAME = "Aria";

function mulberry(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NAMES = [
  "Rahul Verma", "Ananya Reddy", "Vikram Singh", "Lakshmi Narayanan", "Mohammed Farhan",
  "Pooja Agarwal", "Suresh Babu", "Neha Kapoor", "Aditya Rao", "Kavya Menon",
  "Ravi Teja", "Shreya Gupta", "Naveen Kumar", "Fatima Sheikh", "Sandeep Joshi",
  "Deepika Pillai", "Harish Chandra", "Swati Deshmukh", "Manoj Tiwari", "Aishwarya Hegde",
  "Kiran Kumar", "Ritu Malhotra", "Venkat Raman", "Nisha Patel", "Abhishek Mishra",
  "Sowmya Krishnan", "Rohit Bansal", "Tanvi Shah", "Prakash Goud", "Meghana Chowdary",
  "Ajay Nair", "Bhavana Shetty", "Siddharth Jain", "Latha Subramaniam", "Gaurav Saxena",
  "Padma Priya", "Yusuf Ali", "Charitha Varma", "Dinesh Yadav", "Isha Bhatt",
  "Mahesh Naidu", "Radhika Sen", "Tarun Khanna", "Usha Rani", "Varun Mehta", "Zoya Mirza",
];
const LOCATIONS = [
  "Gachibowli", "Kondapur", "Madhapur", "Kokapet", "Narsingi", "Miyapur",
  "Kukatpally", "Banjara Hills", "Jubilee Hills", "Financial District", "Tellapur", "Manikonda",
];
const SOURCES: LeadSource[] = [
  "website", "website", "website", "whatsapp", "whatsapp", "phone",
  "property_portal", "property_portal", "property_portal", "referral", "referral", "social_media",
];
const TYPE_CONFIG: [PropertyType, string, number][] = [
  ["apartment", "2BHK", 68_00_000],
  ["apartment", "3BHK", 95_00_000],
  ["apartment", "3BHK", 1_25_00_000],
  ["villa", "4BHK", 2_40_00_000],
  ["villa", "Duplex", 3_10_00_000],
  ["plot", "Plot", 55_00_000],
  ["independent_house", "3BHK", 1_60_00_000],
  ["commercial", "Office space", 1_85_00_000],
  ["apartment", "2BHK", 78_00_000],
];
const TIMELINES = ["Immediately", "Within 3 months", "3 to 6 months", "6 to 12 months"];
const PURPOSES = ["Self use", "Self use", "Investment", "Rental income"];

const STATUS_PLAN: [LeadStatus, number][] = [
  ["new", 9], ["contacted", 8], ["interested", 7], ["qualified", 7],
  ["site_visit_scheduled", 5], ["negotiation", 4], ["converted", 4], ["lost", 2],
];
const SCORE_RANGE: Record<LeadStatus, [number, number]> = {
  new: [22, 58], contacted: [35, 66], interested: [55, 82], qualified: [76, 93],
  site_visit_scheduled: [80, 95], negotiation: [84, 96], converted: [88, 98], lost: [8, 34],
};
const OUTCOME: Record<LeadStatus, CallOutcome> = {
  new: "callback_requested", contacted: "callback_requested", interested: "interested",
  qualified: "qualified", site_visit_scheduled: "site_visit_booked", negotiation: "qualified",
  converted: "qualified", lost: "not_interested",
};

const ALL_PERMISSIONS: Permission[] = [
  "leads.manage", "leads.assign", "calls.make", "properties.manage",
  "team.manage", "billing.manage", "ai.configure", "analytics.view",
];

export function buildSeed(now: Date): Omit<DemoDb, "version"> {
  const r = mulberry(20260);
  const pick = <T,>(list: readonly T[]): T => list[Math.floor(r() * list.length)] as T;
  const between = (min: number, max: number) => Math.round(min + r() * (max - min));
  const iso = (d: Date) => d.toISOString();
  const day = (d: Date) => format(d, "yyyy-MM-dd");

  const team: SeedTeamMember[] = [
    { id: "tm-1", name: "Rajesh Varma", email: "rajesh@skylinerealty.example", phone: "+91 98480 11001", role: "business_owner", active: true, joinedAt: iso(subDays(now, 720)), permissions: ALL_PERMISSIONS },
    { id: "tm-2", name: "Meera Nair", email: "meera@skylinerealty.example", phone: "+91 98480 11002", role: "administrator", active: true, joinedAt: iso(subDays(now, 540)), permissions: ALL_PERMISSIONS.filter((p) => p !== "billing.manage") },
    { id: "tm-3", name: "Anil Kumar", email: "anil@skylinerealty.example", phone: "+91 98480 11003", role: "manager", active: true, joinedAt: iso(subDays(now, 410)), permissions: ["leads.manage", "leads.assign", "calls.make", "properties.manage", "analytics.view"] },
    { id: "tm-4", name: "Priya Sharma", email: "priya@skylinerealty.example", phone: "+91 98480 11004", role: "sales_executive", active: true, joinedAt: iso(subDays(now, 300)), permissions: ["leads.manage", "calls.make"] },
    { id: "tm-5", name: "Karthik Rao", email: "karthik@skylinerealty.example", phone: "+91 98480 11005", role: "sales_executive", active: true, joinedAt: iso(subDays(now, 260)), permissions: ["leads.manage", "calls.make"] },
    { id: "tm-6", name: "Sneha Iyer", email: "sneha@skylinerealty.example", phone: "+91 98480 11006", role: "sales_executive", active: true, joinedAt: iso(subDays(now, 190)), permissions: ["leads.manage", "calls.make"] },
    { id: "tm-7", name: "Imran Khan", email: "imran@skylinerealty.example", phone: "+91 98480 11007", role: "sales_executive", active: true, joinedAt: iso(subDays(now, 120)), permissions: ["leads.manage", "calls.make"] },
    { id: "tm-8", name: "Divya Menon", email: "divya@skylinerealty.example", phone: "+91 98480 11008", role: "sales_executive", active: false, joinedAt: iso(subDays(now, 60)), permissions: ["calls.make"] },
  ];
  const execs = team.filter((t) => t.role === "sales_executive" && t.active);
  const memberName = (id: string | null) => team.find((t) => t.id === id)?.name ?? "Unassigned";

  const img = {
    towers: apartmentTowers.url, pool: apartmentPool.url, interior: apartmentInterior.url,
    villa: villa.url, villaRow: villaRow.url, plot: plot.url,
    commercial: commercial.url, house: independentHouse.url,
  };
  const propertySeed: [string, PropertyType, string, number, number, number, number, Property["availability"], string[], string[]][] = [
    ["Skyline Heights", "apartment", "Gachibowli", 1_18_00_000, 3, 3, 1850, "available", [img.towers, img.interior], ["Clubhouse", "Swimming pool", "Gym", "24x7 security", "Covered parking"]],
    ["Aurum Residences", "apartment", "Kokapet", 1_45_00_000, 3, 3, 2120, "available", [img.pool, img.interior], ["Infinity pool", "Clubhouse", "Jogging track", "EV charging", "Power backup"]],
    ["Lakeview Villas", "villa", "Narsingi", 3_20_00_000, 4, 5, 4200, "available", [img.villa, img.villaRow], ["Private garden", "Home automation", "Clubhouse", "Gated community"]],
    ["Cedar Court Villas", "villa", "Tellapur", 2_65_00_000, 4, 4, 3600, "reserved", [img.villaRow, img.villa], ["Gated community", "Children's play area", "Tennis court", "Power backup"]],
    ["Green Meadows Plots", "plot", "Shankarpally", 62_00_000, 0, 0, 2400, "available", [img.plot], ["HMDA approved", "Blacktop roads", "Avenue plantation", "Underground drainage"]],
    ["Sunrise Enclave Plots", "plot", "Mokila", 48_00_000, 0, 0, 1800, "available", [img.plot], ["DTCP approved", "Street lighting", "Compound wall"]],
    ["Orbit Business Park", "commercial", "Financial District", 2_10_00_000, 0, 2, 2600, "available", [img.commercial], ["Grade A offices", "High-speed lifts", "Food court", "Basement parking"]],
    ["Vertex Trade Centre", "commercial", "Madhapur", 1_75_00_000, 0, 2, 1900, "sold", [img.commercial], ["Central air conditioning", "Conference rooms", "Visitor parking"]],
    ["Maple House", "independent_house", "Manikonda", 1_55_00_000, 3, 3, 2300, "available", [img.house], ["Car porch", "Terrace garden", "Bore well", "Solar water heater"]],
    ["Tulip Residency", "apartment", "Kondapur", 92_00_000, 2, 2, 1280, "available", [img.interior, img.towers], ["Gym", "Children's play area", "Covered parking", "Power backup"]],
    ["Palm Grove Apartments", "apartment", "Miyapur", 74_00_000, 2, 2, 1150, "reserved", [img.pool], ["Swimming pool", "Community hall", "24x7 security"]],
    ["Heritage Homes", "independent_house", "Kukatpally", 1_30_00_000, 3, 2, 1950, "unavailable", [img.house], ["Car parking", "Vastu compliant", "Municipal water"]],
  ];
  const properties: Property[] = propertySeed.map(
    ([name, type, location, price, bedrooms, bathrooms, areaSqFt, availability, images, amenities], i) => ({
      id: `PR-${1001 + i}`,
      name, type, location, price, bedrooms, bathrooms, areaSqFt, availability, images, amenities,
      description: `${name} is a ${type.replace("_", " ")} project in ${location}, Hyderabad, with well-planned layouts, good connectivity to the IT corridor and ready access to schools and hospitals.`,
      address: `Plot ${12 + i * 7}, Main Road, ${location}`,
      city: "Hyderabad",
      state: "Telangana",
      createdAt: iso(subDays(now, 20 + i * 9)),
    }),
  );

  const campaigns: Campaign[] = [
    { id: "CMP-101", name: "Portal enquiries – first contact", description: "Call new property-portal enquiries within the hour and qualify them.", targetLeadGroup: "New leads from property portals", callingPurpose: "Lead qualification", agentName: DEMO_AGENT_NAME, maxAttempts: 3, scheduleStart: day(subDays(now, 6)), scheduleWindow: "10:00 – 19:00", priority: "high", status: "running", totalLeads: 240, callsMade: 162, connected: 104, qualified: 31, createdAt: iso(subDays(now, 8)) },
    { id: "CMP-102", name: "Skyline Heights launch offer", description: "Share the launch offer with warm leads interested in Gachibowli.", targetLeadGroup: "Warm leads – Gachibowli", callingPurpose: "Promotional outreach", agentName: DEMO_AGENT_NAME, maxAttempts: 2, scheduleStart: day(subDays(now, 3)), scheduleWindow: "11:00 – 18:00", priority: "medium", status: "paused", totalLeads: 120, callsMade: 48, connected: 29, qualified: 9, createdAt: iso(subDays(now, 5)) },
    { id: "CMP-103", name: "Site visit reminders", description: "Confirm tomorrow's scheduled site visits.", targetLeadGroup: "Leads with a visit tomorrow", callingPurpose: "Visit confirmation", agentName: DEMO_AGENT_NAME, maxAttempts: 2, scheduleStart: day(addDays(now, 1)), scheduleWindow: "17:00 – 19:00", priority: "medium", status: "scheduled", totalLeads: 18, callsMade: 0, connected: 0, qualified: 0, createdAt: iso(subDays(now, 1)) },
    { id: "CMP-104", name: "Dormant leads re-engagement", description: "Reconnect with leads that have had no activity for 60 days.", targetLeadGroup: "Cold leads – no activity 60+ days", callingPurpose: "Re-engagement", agentName: DEMO_AGENT_NAME, maxAttempts: 1, scheduleStart: day(subDays(now, 21)), scheduleWindow: "10:00 – 17:00", priority: "low", status: "completed", totalLeads: 310, callsMade: 310, connected: 141, qualified: 22, createdAt: iso(subDays(now, 24)) },
    { id: "CMP-105", name: "Villa buyers – Narsingi", description: "Qualify high-budget villa enquiries.", targetLeadGroup: "Villa enquiries above ₹2 Cr", callingPurpose: "Lead qualification", agentName: DEMO_AGENT_NAME, maxAttempts: 3, scheduleStart: day(addDays(now, 3)), scheduleWindow: "10:00 – 18:00", priority: "high", status: "draft", totalLeads: 64, callsMade: 0, connected: 0, qualified: 0, createdAt: iso(subHours(now, 20)) },
  ];

  const statuses: LeadStatus[] = [];
  for (const [status, count] of STATUS_PLAN) for (let i = 0; i < count; i++) statuses.push(status);
  // Deterministic shuffle, then pull "new" leads towards the most recent slots.
  for (let i = statuses.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    const a = statuses[i] as LeadStatus;
    statuses[i] = statuses[j] as LeadStatus;
    statuses[j] = a;
  }
  const rank = (s: LeadStatus) => (s === "new" ? 0 : s === "contacted" ? 1 : 2);
  statuses.sort((a, b) => rank(a) - rank(b));

  const leads: Lead[] = [];
  const activities: Activity[] = [];
  const calls: Call[] = [];
  const settings: DemoDb["aiSettings"] = {
    analysisEnabled: true,
    summaryLength: "standard",
    summaryLanguage: "English",
    includeSentiment: true,
    autoUpdate: {
      budget: "approval", location: "approval", propertyType: "approval",
      configuration: "approval", buyingTimeline: "auto", purchasePurpose: "auto",
    },
  };

  let activitySeq = 1;
  const addActivity = (lead: Lead, type: Activity["type"], description: string, actor: string, at: Date) => {
    activities.push({ id: `ACT-${activitySeq++}`, leadId: lead.id, leadName: lead.name, type, description, actor, createdAt: iso(at) });
  };

  let callSeq = 5001;
  let thinContacted = 0;
  let completedIndex = 0;

  statuses.forEach((status, i) => {
    const name = NAMES[i % NAMES.length] as string;
    const createdAt = subMinutes(subDays(now, Math.floor(i * 0.62 + r() * 1.5)), between(20, 600));
    const [min, max] = SCORE_RANGE[status];
    const score = between(min, max);
    const thin = status === "new" || (status === "contacted" && thinContacted++ < 5);
    const [propertyType, configuration, baseBudget] = pick(TYPE_CONFIG);
    const assigned = status === "new" && r() < 0.45 ? null : pick(execs).id;
    const lead: Lead = {
      id: `LD-${1046 - i}`,
      name,
      phone: `+91 9${between(1000, 9999)} ${between(10000, 99999)}`,
      email: `${name.toLowerCase().replace(/[^a-z]+/g, ".")}@example.com`,
      location: thin ? "Hyderabad" : pick(LOCATIONS),
      propertyType: thin ? null : propertyType,
      configuration: thin ? null : configuration,
      budget: thin ? null : Math.round((baseBudget * (0.9 + r() * 0.25)) / 1_00_000) * 1_00_000,
      purchasePurpose: thin ? null : pick(PURPOSES),
      buyingTimeline: thin ? null : pick(TIMELINES),
      source: pick(SOURCES),
      score,
      priority: priorityFromScore(score),
      status,
      assignedToId: assigned,
      createdAt: iso(createdAt),
      lastActivityAt: iso(createdAt),
      notes: [],
      aiInsights: null,
    };
    addActivity(lead, "lead_created", `Lead created from ${lead.source.replace("_", " ")}`, "System", createdAt);

    if (status !== "new") {
      const count = status === "contacted" ? 1 : r() < 0.35 ? 3 : 2;
      const span = Math.max(1, now.getTime() - createdAt.getTime());
      for (let c = 0; c < count; c++) {
        const startedAt = new Date(createdAt.getTime() + (span * (c + 1)) / (count + 0.6));
        const isAi = r() < 0.3;
        const roll = r();
        const callStatus: Call["status"] = c === 0 && count > 1 && roll < 0.22 ? "no_answer" : roll > 0.97 ? "failed" : "completed";
        const duration = callStatus === "completed" ? between(95, 430) : 0;
        const agentId = isAi ? "agent-1" : (lead.assignedToId ?? (execs[0] as SeedTeamMember).id);
        const agentName = isAi ? `${DEMO_AGENT_NAME} (AI Agent)` : memberName(agentId);
        const id = `CL-${callSeq++}`;
        const call: Call = {
          id, leadId: lead.id, leadName: lead.name, phone: lead.phone,
          type: isAi ? "ai" : "human",
          status: callStatus,
          analysisStatus: "not_started",
          startedAt: iso(startedAt),
          connectedAt: callStatus === "completed" ? iso(new Date(startedAt.getTime() + 6000)) : null,
          endedAt: iso(new Date(startedAt.getTime() + (duration + 6) * 1000)),
          durationSec: duration,
          agentId, agentName,
          campaignId: isAi ? (pick(campaigns.slice(0, 2)) as Campaign).id : null,
          outcome: callStatus === "completed" ? OUTCOME[status] : "no_response",
          consent: callStatus !== "completed" ? "unknown" : r() < 0.9 ? "consented" : r() < 0.5 ? "not_disclosed" : "unknown",
          notes: "",
          recording: { status: callStatus === "completed" ? "available" : "unavailable", durationSec: duration, url: null },
          transcript: null, summary: null, extraction: null, processingTimeSec: null,
        };
        if (callStatus === "completed") {
          completedIndex++;
          const facts = factsForLead(lead);
          if (completedIndex % 17 === 0) {
            call.analysisStatus = "analysis_failed";
          } else if (completedIndex % 23 === 0) {
            call.analysisStatus = "recording_processing";
            call.recording.status = "processing";
          } else if (completedIndex % 29 === 0) {
            call.analysisStatus = "transcription_completed";
            call.transcript = makeTranscript(lead, facts, isAi ? "ai_agent" : "representative", isAi ? DEMO_AGENT_NAME : agentName, DEMO_BUSINESS_NAME);
          } else {
            call.analysisStatus = "analysis_completed";
            call.transcript = makeTranscript(lead, facts, isAi ? "ai_agent" : "representative", isAi ? DEMO_AGENT_NAME : agentName, DEMO_BUSINESS_NAME);
            call.summary = makeSummary(lead, facts);
            call.processingTimeSec = between(38, 96);
            if (thin) {
              call.extraction = makeExtraction(lead, facts, settings.autoUpdate, id).map((f) => ({ ...f, status: "pending" as const }));
            } else if (c === 0 || calls.every((x) => x.leadId !== lead.id || !x.extraction?.length)) {
              const blank: Lead = { ...lead, location: "Hyderabad", budget: null, propertyType: null, configuration: null, buyingTimeline: null, purchasePurpose: null };
              call.extraction = makeExtraction(blank, facts, settings.autoUpdate, id).map((f) => ({ ...f, status: f.status === "auto_applied" ? ("auto_applied" as const) : ("approved" as const) }));
            } else {
              call.extraction = [];
            }
            lead.aiInsights = {
              buyingIntent: score >= 80 ? "high" : score >= 50 ? "medium" : "low",
              requirements: [call.summary.propertyRequirements, `Around ${facts.location}`, `Budget ${call.summary.budget}`, `Buying ${facts.buyingTimeline.toLowerCase()}`],
              qualificationSummary: call.summary.summary,
              recommendedAction: call.summary.nextAction,
              generatedAt: call.endedAt ?? call.startedAt,
              sourceCallId: id,
            };
            addActivity(lead, "ai_analysis_completed", "AI analysis completed for the call", "AI", new Date(startedAt.getTime() + (duration + 90) * 1000));
          }
          addActivity(lead, "call_completed", `${isAi ? "AI" : "Human"} call completed`, agentName, new Date(startedAt.getTime() + duration * 1000));
        }
        lead.lastActivityAt = call.endedAt ?? call.startedAt;
        calls.push(call);
      }
      if (["qualified", "site_visit_scheduled", "negotiation", "converted"].includes(status)) {
        addActivity(lead, "lead_qualified", "Lead marked as qualified", memberName(lead.assignedToId), new Date(lead.lastActivityAt));
      }
    }
    leads.push(lead);
  });

  const followable = leads.filter((l) => ["contacted", "interested", "qualified", "negotiation"].includes(l.status));
  const reasons = ["Share brochure and price sheet", "Confirm site visit slot", "Discuss payment plan", "Call back as requested", "Follow up on loan eligibility", "Check decision after site visit"];
  const followUpPlan: [number, FollowUp["status"], string][] = [
    [-3, "pending", "11:00"], [-2, "pending", "15:30"], [-1, "pending", "10:15"], [-1, "pending", "17:00"],
    [0, "pending", "10:30"], [0, "pending", "12:00"], [0, "pending", "14:30"], [0, "pending", "16:15"], [0, "pending", "18:00"],
    [1, "pending", "11:00"], [1, "pending", "15:00"], [2, "pending", "10:00"], [3, "pending", "12:30"],
    [4, "pending", "16:00"], [6, "pending", "11:30"], [8, "pending", "14:00"],
    [-4, "completed", "11:00"], [-2, "completed", "13:00"], [-1, "completed", "16:00"], [-5, "cancelled", "10:00"],
  ];
  const followUps: FollowUp[] = followUpPlan.map(([offset, status, time], i) => {
    const lead = followable[i % followable.length] as Lead;
    const ai = i % 4 === 1;
    if (status === "pending") addActivity(lead, "followup_created", `Follow-up scheduled: ${reasons[i % reasons.length]}`, ai ? "AI" : memberName(lead.assignedToId), subDays(now, 1 + (i % 5)));
    return {
      id: `FU-${2001 + i}`, leadId: lead.id, customerName: lead.name, phone: lead.phone,
      date: day(addDays(now, offset)), time,
      assignedToId: lead.assignedToId,
      reason: reasons[i % reasons.length] as string,
      notes: ai ? "Recommended by AI after the last call." : "",
      status, source: ai ? "ai_recommendation" : "manual",
      createdAt: iso(subDays(now, 1 + (i % 5))),
    };
  });

  const visitable = leads.filter((l) => ["site_visit_scheduled", "negotiation", "converted", "qualified"].includes(l.status));
  const visitProps = properties.filter((p) => p.availability !== "sold" && p.availability !== "unavailable");
  const visitPlan: [number, SiteVisit["status"], string][] = [
    [0, "scheduled", "10:30"], [0, "scheduled", "13:00"], [0, "scheduled", "16:30"],
    [1, "scheduled", "11:00"], [2, "scheduled", "10:00"], [3, "scheduled", "15:00"], [5, "scheduled", "12:00"],
    [-2, "completed", "11:00"], [-4, "completed", "16:00"], [-7, "completed", "10:30"],
    [-1, "cancelled", "14:00"], [-3, "cancelled", "12:00"],
  ];
  const siteVisits: SiteVisit[] = visitPlan.map(([offset, status, time], i) => {
    const lead = visitable[i % visitable.length] as Lead;
    const property = visitProps[i % visitProps.length] as Property;
    addActivity(lead, "site_visit_scheduled", `Property visit booked for ${property.name}`, memberName(lead.assignedToId), subDays(now, 2 + (i % 6)));
    return {
      id: `SV-${3001 + i}`, leadId: lead.id, customerName: lead.name, phone: lead.phone,
      propertyId: property.id, propertyName: property.name,
      date: day(addDays(now, offset)), time, assignedToId: lead.assignedToId,
      status, notes: "", createdAt: iso(subDays(now, 2 + (i % 6))),
    };
  });

  activities.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  calls.sort((a, b) => b.startedAt.localeCompare(a.startedAt));

  return {
    session: null,
    subscription: {
      planId: "ai_crm",
      status: "active",
      billingCycle: "monthly",
      renewalDate: iso(addDays(now, 19)),
      priceMonthly: DEMO_PRICES.ai_crm,
      features: demoFeaturesForPlan("ai_crm"),
      usage: {
        callMinutesUsed: 1840, callMinutesLimit: 3000,
        transcriptionMinutesUsed: 1265, transcriptionMinutesLimit: 2000,
        aiAnalysisRequests: 412, aiAnalysisLimit: 1000,
        aiCallingMinutesUsed: 2210, aiCallingMinutesLimit: 5000,
        apiRequests: 18450, apiRequestsLimit: 50000,
      },
    },
    team, leads, activities, calls, liveCallIds: [], followUps, siteVisits, properties, campaigns,
    agentStatus: "active",
    agentConfig: {
      id: "agent-1",
      agentName: DEMO_AGENT_NAME,
      businessName: DEMO_BUSINESS_NAME,
      businessDescription: "A Hyderabad real estate agency selling apartments, villas, plots and commercial spaces across the western corridor.",
      agentRole: "Outbound sales assistant who qualifies property enquiries and books site visits",
      personality: "friendly",
      languages: ["english", "hindi", "telugu"],
      greetingMessage: "Hello, this is Aria calling from Skyline Realty. Is this a good time to talk about your property enquiry?",
      qualificationQuestions: "Are you looking to buy for yourself or as an investment?\nHave you visited any properties so far?",
      budgetQuestions: "What budget range are you comfortable with?\nWill you be taking a home loan?",
      locationQuestions: "Which areas of Hyderabad do you prefer?\nHow important is proximity to your workplace?",
      timelineQuestions: "When are you planning to make the purchase?",
      propertyPreferenceQuestions: "Are you looking for an apartment, villa or plot?\nHow many bedrooms do you need?",
      propertyInformation: "Use the property inventory for availability, sizes and locations.",
      pricing: "Quote only prices from the inventory. Never promise discounts.",
      amenities: "Mention the amenities listed for each property.",
      faqs: "Possession dates, approved banks and registration charges are in the knowledge base.",
      bookingProcess: "A site visit is booked first; the booking amount is discussed by a sales executive.",
      maxCallDurationMin: 8,
      followUpBehaviour: "If the customer is busy, ask for a convenient time and schedule a follow-up.",
      escalationInstructions: "Escalate pricing negotiations and legal questions to a sales executive.",
      humanHandoffRules: "Hand off when the customer asks for a person, or when the lead score is above 85.",
    },
    documents: [
      { id: "DOC-1", name: "Skyline Realty – Company Profile.pdf", fileType: "PDF", section: "company_profile", uploadedAt: iso(subDays(now, 40)), sizeBytes: 2_480_000, status: "processed", active: true },
      { id: "DOC-2", name: "Skyline Heights Brochure.pdf", fileType: "PDF", section: "property_information", uploadedAt: iso(subDays(now, 32)), sizeBytes: 8_120_000, status: "processed", active: true },
      { id: "DOC-3", name: "Price Sheet – Q4.docx", fileType: "DOCX", section: "pricing", uploadedAt: iso(subDays(now, 12)), sizeBytes: 412_000, status: "processed", active: true },
      { id: "DOC-4", name: "Amenities Overview.pdf", fileType: "PDF", section: "amenities", uploadedAt: iso(subDays(now, 12)), sizeBytes: 1_930_000, status: "processed", active: false },
      { id: "DOC-5", name: "Customer FAQs.txt", fileType: "TXT", section: "faqs", uploadedAt: iso(subDays(now, 5)), sizeBytes: 38_000, status: "processing", active: true },
      { id: "DOC-6", name: "Payment Plans 2026.pdf", fileType: "PDF", section: "payment_plans", uploadedAt: iso(subDays(now, 2)), sizeBytes: 640_000, status: "failed", active: false },
      { id: "DOC-7", name: "Booking Procedure.docx", fileType: "DOCX", section: "booking_procedures", uploadedAt: iso(subHours(now, 6)), sizeBytes: 220_000, status: "uploaded", active: true },
    ],
    integrations: [
      { key: "telephony", name: "Telephony Provider", description: "Place and record calls from the CRM through your cloud telephony provider.", status: "configuration_required", provider: null, lastSyncedAt: null },
      { key: "whatsapp", name: "WhatsApp", description: "Capture WhatsApp enquiries and send follow-up messages.", status: "disconnected", provider: null, lastSyncedAt: null },
      { key: "email", name: "Email", description: "Send brochures, price sheets and visit confirmations by email.", status: "connected", provider: "SMTP", lastSyncedAt: iso(subMinutes(now, 42)) },
      { key: "website_lead_capture", name: "Website Lead Capture", description: "Create leads automatically from your website enquiry forms.", status: "connected", provider: "Web form webhook", lastSyncedAt: iso(subMinutes(now, 9)) },
      { key: "property_portals", name: "Property Portals", description: "Import enquiries from property listing portals.", status: "disconnected", provider: null, lastSyncedAt: null },
    ],
    notifications: [
      { id: "NT-1", title: "New lead from Website", description: `${leads[0]?.name ?? "A customer"} submitted an enquiry.`, createdAt: iso(subMinutes(now, 12)), read: false, link: "leads" },
      { id: "NT-2", title: "AI analysis completed", description: "Extracted details are waiting for your approval.", createdAt: iso(subMinutes(now, 48)), read: false, link: "ai-insights" },
      { id: "NT-3", title: "Follow-ups overdue", description: "4 follow-ups are past their scheduled time.", createdAt: iso(subHours(now, 3)), read: false, link: "follow-ups" },
      { id: "NT-4", title: "Site visit today", description: "3 site visits are scheduled for today.", createdAt: iso(subHours(now, 5)), read: true, link: "site-visits" },
      { id: "NT-5", title: "Analysis failed", description: "One call recording could not be analysed.", createdAt: iso(subDays(now, 1)), read: true, link: "call-history" },
    ],
    aiSettings: settings,
    notificationPrefs: { newLead: true, followUpDue: true, aiAnalysisReady: true, siteVisitReminder: true, weeklyReport: false },
    counters: { NT: 5, LD: 1046, CL: callSeq, FU: 2100, SV: 3100, PR: 1100, CMP: 105, DOC: 7, TM: 8, ACT: activitySeq + 1000, NOTE: 0 },
  };
}
