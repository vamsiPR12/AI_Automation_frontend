import type {
  AgentChatRequest,
  AgentChatResult,
  AgentConfig,
  AgentOverview,
  Campaign,
  CampaignAction,
  CampaignInput,
  LiveCall,
} from "@/types/agent";
import { ApiError } from "@/services/api";
import { clone, delay, getDb, nextId, persist } from "../db";
import { notFound, syncLiveCalls } from "./shared";

const NEXT_STATUS: Record<CampaignAction, Campaign["status"]> = {
  start: "running",
  pause: "paused",
  stop: "completed",
};
const ALLOWED: Record<CampaignAction, Campaign["status"][]> = {
  start: ["draft", "scheduled", "paused"],
  pause: ["running"],
  stop: ["running", "paused"],
};

export const demoAgent = {
  /** DEMO: no model is called. The reply only states that this is a placeholder. */
  async chat(request: AgentChatRequest): Promise<AgentChatResult> {
    await delay(600);
    return {
      reply:
        "This is a demo placeholder, not an AI response. Switch to API mode in Settings > Developer to get real replies from POST /agent/chat.",
      sessionId: request.sessionId,
      raw: { demo: true, echo: request },
      simulated: true,
    };
  },
  async getConfig(): Promise<AgentConfig> {
    await delay(150);
    return clone(getDb().agentConfig);
  },
  async updateConfig(config: AgentConfig): Promise<AgentConfig> {
    await delay(350);
    getDb().agentConfig = clone(config);
    persist();
    return clone(config);
  },
  async overview(): Promise<AgentOverview> {
    await delay(150);
    const db = syncLiveCalls();
    const today = new Date().toDateString();
    const ai = db.calls.filter((c) => c.type === "ai");
    const todays = ai.filter((c) => new Date(c.startedAt).toDateString() === today);
    const completed = ai.filter((c) => c.status === "completed");
    const running = db.campaigns.some((c) => c.status === "running");
    return {
      agentName: db.agentConfig.agentName,
      status: running ? "active" : "paused",
      availability: running ? "Calling 10:00 – 19:00" : "No campaign running",
      callsToday: todays.length,
      successfulCalls: completed.length,
      failedCalls: ai.length - completed.length,
      qualifiedLeads: ai.filter((c) => c.outcome === "qualified" || c.outcome === "site_visit_booked").length,
      avgCallDurationSec: completed.length
        ? Math.round(completed.reduce((s, c) => s + c.durationSec, 0) / completed.length)
        : 0,
    };
  },
  async listCampaigns(): Promise<Campaign[]> {
    await delay();
    return clone(getDb().campaigns);
  },
  async createCampaign(input: CampaignInput): Promise<Campaign> {
    await delay(350);
    const db = getDb();
    const campaign: Campaign = {
      ...input,
      id: nextId("CMP"),
      status: new Date(input.scheduleStart) > new Date() ? "scheduled" : "draft",
      totalLeads: 0,
      callsMade: 0,
      connected: 0,
      qualified: 0,
      createdAt: new Date().toISOString(),
    };
    db.campaigns.unshift(campaign);
    persist();
    return clone(campaign);
  },
  async campaignAction(id: string, action: CampaignAction): Promise<Campaign> {
    await delay(350);
    const db = getDb();
    const campaign = db.campaigns.find((c) => c.id === id) ?? notFound("Campaign");
    if (!ALLOWED[action].includes(campaign.status)) {
      throw new ApiError(`A ${campaign.status} campaign cannot be ${action === "stop" ? "stopped" : action === "pause" ? "paused" : "started"}.`, 409, "INVALID_STATE");
    }
    campaign.status = NEXT_STATUS[action];
    persist();
    return clone(campaign);
  },
  /** DEMO: a fixed sample of what live monitoring looks like. Not live data. */
  async liveCalls(): Promise<LiveCall[]> {
    await delay(150);
    const db = getDb();
    const running = db.campaigns.filter((c) => c.status === "running");
    if (running.length === 0) return [];
    const leads = db.leads.filter((l) => l.status === "new" || l.status === "contacted").slice(0, 2);
    const agent = db.agentConfig.agentName;
    return leads.map((lead, i) => ({
      id: `LIVE-${lead.id}`,
      customerName: lead.name,
      phone: lead.phone,
      campaignName: running[i % running.length]?.name ?? "Campaign",
      durationSec: i === 0 ? 96 : 14,
      connectionStatus: i === 0 ? "connected" : "ringing",
      stage: i === 0 ? "Budget qualification" : "Dialling",
      agentStatus: i === 0 ? "listening" : "thinking",
      transcript:
        i === 0
          ? [
              { speaker: "ai_agent", text: `Hello, this is ${agent} from ${db.agentConfig.businessName}. Is this a good time to talk about your property enquiry?`, timestampSec: 2 },
              { speaker: "customer", text: "Yes, I have a few minutes.", timestampSec: 11 },
              { speaker: "ai_agent", text: "Great. Are you looking for an apartment, a villa or a plot?", timestampSec: 15 },
              { speaker: "customer", text: "A 3BHK apartment, somewhere close to the Financial District.", timestampSec: 24 },
              { speaker: "ai_agent", text: "Understood. What budget range are you comfortable with?", timestampSec: 33 },
            ]
          : [],
    }));
  },
};
