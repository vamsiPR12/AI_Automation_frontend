import { isDemoMode } from "@/config/appConfig";
import { demoAgent } from "@/data/demoData/handlers";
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
import { api } from "./api";
import { endpoints as e } from "./endpoints";

function pickString(source: unknown, keys: string[]): string | null {
  if (typeof source !== "object" || source === null) return null;
  const record = source as Record<string, unknown>;
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.length > 0) return value;
  }
  return null;
}

/**
 * Normalises whatever POST /agent/chat returns. The backend owns the response shape, so the
 * reply and session id are looked up under a few common keys (top level or inside `data`)
 * and the untouched payload is kept in `raw` for display.
 */
function normaliseChat(raw: unknown): AgentChatResult {
  if (typeof raw === "string") return { reply: raw, sessionId: null, raw, simulated: false };
  const inner = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>)["data"] : null;
  const replyKeys = ["reply", "response", "message", "answer", "content", "text"];
  const sessionKeys = ["sessionId", "session_id"];
  return {
    reply: pickString(inner, replyKeys) ?? pickString(raw, replyKeys),
    sessionId: pickString(inner, sessionKeys) ?? pickString(raw, sessionKeys),
    raw,
    simulated: false,
  };
}

export const agentService = {
  /**
   * EXISTING ENDPOINT: POST /api/agent/chat with { message, sessionId, leadSource }.
   * The request body is sent exactly as the backend defines it.
   */
  async chat(request: AgentChatRequest): Promise<AgentChatResult> {
    if (isDemoMode()) return demoAgent.chat(request);
    const body: AgentChatRequest = {
      message: request.message,
      sessionId: request.sessionId,
      leadSource: request.leadSource,
    };
    return normaliseChat(await api.raw(e.agent.chat, { body, timeoutMs: 60_000 }));
  },

  // Everything below is an integration placeholder until the backend routes exist.
  getConfig: (): Promise<AgentConfig> =>
    isDemoMode() ? demoAgent.getConfig() : api.call<AgentConfig>(e.agent.getConfig),
  updateConfig: (config: AgentConfig): Promise<AgentConfig> =>
    isDemoMode() ? demoAgent.updateConfig(config) : api.call<AgentConfig>(e.agent.updateConfig, { body: config }),
  overview: (): Promise<AgentOverview> =>
    isDemoMode() ? demoAgent.overview() : api.call<AgentOverview>(e.agent.overview),
  liveCalls: (): Promise<LiveCall[]> =>
    isDemoMode() ? demoAgent.liveCalls() : api.call<LiveCall[]>(e.agent.liveCalls),
  listCampaigns: (): Promise<Campaign[]> =>
    isDemoMode() ? demoAgent.listCampaigns() : api.call<Campaign[]>(e.campaigns.list),
  createCampaign: (input: CampaignInput): Promise<Campaign> =>
    isDemoMode() ? demoAgent.createCampaign(input) : api.call<Campaign>(e.campaigns.create, { body: input }),
  campaignAction: (id: string, action: CampaignAction): Promise<Campaign> =>
    isDemoMode() ? demoAgent.campaignAction(id, action) : api.call<Campaign>(e.campaigns.action, { params: { id, action } }),
};
