/**
 * In-browser store for DEMO mode only. Nothing in this folder is used in API mode.
 * The data is seeded once, kept in localStorage so edits survive a reload, and can be
 * reset from Settings > Developer.
 */
import type { AgentConfig, AgentStatus, Campaign } from "@/types/agent";
import type { Business, User } from "@/types/auth";
import type { AiSettings, Call } from "@/types/call";
import type { FollowUp, SiteVisit } from "@/types/followup";
import type { Activity, Lead } from "@/types/lead";
import type { Property } from "@/types/property";
import type { Subscription } from "@/types/subscription";
import type { TeamMember } from "@/types/team";
import type {
  AppNotification,
  Integration,
  KnowledgeDocument,
  NotificationPreferences,
} from "@/types/workspace";
import { buildSeed } from "./seed";

export type SeedTeamMember = Omit<
  TeamMember,
  "assignedLeads" | "callsCompleted" | "qualifiedLeads" | "convertedLeads" | "performance"
>;

export interface DemoDb {
  version: number;
  session: { user: User; business: Business } | null;
  subscription: Subscription;
  team: SeedTeamMember[];
  leads: Lead[];
  activities: Activity[];
  calls: Call[];
  /** Calls started from the UI in demo mode; their status advances with the clock. */
  liveCallIds: string[];
  followUps: FollowUp[];
  siteVisits: SiteVisit[];
  properties: Property[];
  campaigns: Campaign[];
  agentConfig: AgentConfig;
  agentStatus: AgentStatus;
  documents: KnowledgeDocument[];
  integrations: Integration[];
  notifications: AppNotification[];
  aiSettings: AiSettings;
  notificationPrefs: NotificationPreferences;
  counters: Record<string, number>;
}

const STORAGE_KEY = "aap.demo.db";
const DB_VERSION = 1;

let db: DemoDb | null = null;

function load(): DemoDb | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DemoDb;
    return parsed.version === DB_VERSION ? parsed : null;
  } catch {
    return null;
  }
}

export function persist() {
  if (typeof window === "undefined" || !db) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Storage full or unavailable: the in-memory copy keeps working for this visit.
  }
}

export function getDb(): DemoDb {
  if (!db) {
    db = load() ?? { ...buildSeed(new Date()), version: DB_VERSION };
    persist();
  }
  return db;
}

export function resetDemoData() {
  const session = db?.session ?? null;
  db = { ...buildSeed(new Date()), version: DB_VERSION, session };
  persist();
}

export function delay(ms = 220): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function clone<T>(value: T): T {
  return structuredClone(value);
}

export function nextId(prefix: string): string {
  const store = getDb();
  const current = store.counters[prefix] ?? 1000;
  const next = current + 1;
  store.counters[prefix] = next;
  return `${prefix}-${next}`;
}
