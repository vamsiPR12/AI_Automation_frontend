/** Canned DEMO call content. Real transcripts, summaries and extractions come from the backend. */
import type {
  AutoUpdateSettings,
  CallSummary,
  ExtractableField,
  ExtractedField,
  TranscriptMessage,
} from "@/types/call";
import type { Lead } from "@/types/lead";
import type { PropertyType } from "@/types/property";
import { formatINR } from "@/utils/formatters";
import { PROPERTY_TYPE } from "@/utils/labels";

export interface CallFacts {
  location: string;
  budget: number;
  propertyType: PropertyType;
  configuration: string;
  buyingTimeline: string;
  purchasePurpose: string;
}

const LOCATIONS = ["Gachibowli", "Kokapet", "Kondapur", "Narsingi", "Tellapur", "Financial District"];
const BUDGETS = [65_00_000, 90_00_000, 1_20_00_000, 1_50_00_000, 2_25_00_000, 78_00_000];
const CONFIGS = ["2BHK", "3BHK", "3BHK", "4BHK", "3BHK", "2BHK"];
const TYPES: PropertyType[] = ["apartment", "apartment", "villa", "apartment", "independent_house", "apartment"];
const TIMELINES = ["Within 3 months", "3 to 6 months", "Immediately", "6 to 12 months"];
const PURPOSES = ["Self use", "Investment", "Self use", "Rental income"];

function hash(text: string): number {
  let h = 7;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h;
}

function at<T>(list: readonly T[], index: number): T {
  return list[index % list.length] as T;
}

/** What the customer "says" on a demo call: existing lead details win, gaps are filled in. */
export function factsForLead(lead: Lead): CallFacts {
  const h = hash(lead.id);
  const vague = lead.location === "Hyderabad" || lead.location.trim() === "";
  return {
    location: vague ? at(LOCATIONS, h) : lead.location,
    budget: lead.budget ?? at(BUDGETS, h >> 3),
    propertyType: lead.propertyType ?? at(TYPES, h >> 5),
    configuration: lead.configuration ?? at(CONFIGS, h >> 5),
    buyingTimeline: lead.buyingTimeline ?? at(TIMELINES, h >> 7),
    purchasePurpose: lead.purchasePurpose ?? at(PURPOSES, h >> 9),
  };
}

export function makeTranscript(
  lead: Lead,
  facts: CallFacts,
  speaker: "representative" | "ai_agent",
  agentName: string,
  businessName: string,
): TranscriptMessage[] {
  const first = lead.name.split(" ")[0] ?? lead.name;
  const type = `${facts.configuration} ${PROPERTY_TYPE[facts.propertyType].label.toLowerCase()}`;
  const lines: [TranscriptMessage["speaker"], string][] = [
    [speaker, `Hello, am I speaking with ${lead.name}? This is ${agentName} calling from ${businessName}. This call is recorded for quality purposes. Is that all right?`],
    ["customer", "Yes, that's fine. Go ahead."],
    [speaker, `Thank you, ${first}. You recently enquired about properties with us. Could you tell me what you are looking for?`],
    ["customer", `I'm looking for a ${type}, preferably around ${facts.location}.`],
    [speaker, "That's a great area. May I know the budget you have in mind?"],
    ["customer", `Somewhere around ${formatINR(facts.budget)}. I can stretch a little for the right property.`],
    [speaker, "Understood. Is this for your own use or as an investment, and when are you planning to buy?"],
    ["customer", `${facts.purchasePurpose}. We'd like to close ${facts.buyingTimeline.toLowerCase()}.`],
    ["customer", "What is the possession date, and are there any bank loan tie-ups?"],
    [speaker, "I'll share the possession schedule and the approved banks on WhatsApp right after this call. Would you like to visit the site this weekend?"],
    ["customer", "Saturday could work. Please send me the details first."],
    [speaker, `Certainly. I'll send them over and confirm the visit time. Thank you for your time, ${first}.`],
  ];
  let t = 0;
  return lines.map(([who, text], i) => {
    const message = { id: `m${i + 1}`, speaker: who, text, timestampSec: t };
    t += 6 + Math.round(text.length / 9);
    return message;
  });
}

export function makeSummary(lead: Lead, facts: CallFacts): CallSummary {
  const type = `${facts.configuration} ${PROPERTY_TYPE[facts.propertyType].label}`;
  return {
    summary: `${lead.name} confirmed interest in a ${type} around ${facts.location} with a budget of about ${formatINR(facts.budget)}. The purchase is for ${facts.purchasePurpose.toLowerCase()} and they aim to buy ${facts.buyingTimeline.toLowerCase()}. They asked about possession and loan tie-ups and are open to a site visit on Saturday.`,
    customerInterest: "Actively looking and open to a site visit",
    propertyRequirements: type,
    budget: `${formatINR(facts.budget)} (slightly flexible)`,
    preferredLocation: facts.location,
    purchaseTimeline: facts.buyingTimeline,
    objections: ["Wants to review details before committing to a visit"],
    customerQuestions: ["What is the possession date?", "Are there bank loan tie-ups?"],
    nextAction: "Send project details on WhatsApp and confirm a Saturday site visit",
    sentiment: "positive",
    intent: "high",
  };
}

function previous(lead: Lead, field: ExtractableField): string | null {
  switch (field) {
    case "budget":
      return lead.budget === null ? null : formatINR(lead.budget);
    case "location":
      return lead.location.trim() === "" ? null : lead.location;
    case "propertyType":
      return lead.propertyType ? PROPERTY_TYPE[lead.propertyType].label : null;
    case "configuration":
      return lead.configuration;
    case "buyingTimeline":
      return lead.buyingTimeline;
    case "purchasePurpose":
      return lead.purchasePurpose;
  }
}

function extracted(facts: CallFacts, field: ExtractableField): string {
  switch (field) {
    case "budget":
      return formatINR(facts.budget);
    case "location":
      return facts.location;
    case "propertyType":
      return PROPERTY_TYPE[facts.propertyType].label;
    case "configuration":
      return facts.configuration;
    case "buyingTimeline":
      return facts.buyingTimeline;
    case "purchasePurpose":
      return facts.purchasePurpose;
  }
}

const FIELDS: ExtractableField[] = [
  "budget",
  "location",
  "propertyType",
  "configuration",
  "buyingTimeline",
  "purchasePurpose",
];
const CONFIDENCE = [0.94, 0.88, 0.91, 0.86, 0.79, 0.72];

/** Only fields whose value differs from what the CRM already holds are returned. */
export function makeExtraction(
  lead: Lead,
  facts: CallFacts,
  settings: AutoUpdateSettings,
  callId: string,
): ExtractedField[] {
  const result: ExtractedField[] = [];
  FIELDS.forEach((field, i) => {
    const before = previous(lead, field);
    const after = extracted(facts, field);
    if (before === after) return;
    result.push({
      id: `${callId}-${field}`,
      field,
      previousValue: before,
      extractedValue: after,
      confidence: CONFIDENCE[i] ?? null,
      status: settings[field] === "auto" ? "auto_applied" : "pending",
    });
  });
  return result;
}
