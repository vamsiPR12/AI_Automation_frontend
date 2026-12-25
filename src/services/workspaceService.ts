import { isDemoMode } from "@/config/appConfig";
import { demoIntegrations, demoKnowledge, demoNotifications } from "@/data/demoData/handlers";
import type {
  AppNotification,
  Integration,
  IntegrationKey,
  KnowledgeDocument,
  KnowledgeSection,
  NotificationPreferences,
} from "@/types/workspace";
import { api } from "./api";
import { endpoints as e } from "./endpoints";

/** Upload, parsing, embeddings and retrieval are backend work; this only sends the file. */
export const knowledgeService = {
  list: (): Promise<KnowledgeDocument[]> =>
    isDemoMode() ? demoKnowledge.list() : api.call<KnowledgeDocument[]>(e.knowledge.list),
  upload(file: File, section: KnowledgeSection): Promise<KnowledgeDocument> {
    if (isDemoMode()) return demoKnowledge.upload(file, section);
    const body = new FormData();
    body.append("file", file);
    body.append("section", section);
    return api.call<KnowledgeDocument>(e.knowledge.upload, { body, timeoutMs: 120_000 });
  },
  setActive: (id: string, active: boolean): Promise<KnowledgeDocument> =>
    isDemoMode() ? demoKnowledge.setActive(id, active) : api.call<KnowledgeDocument>(e.knowledge.update, { params: { id }, body: { active } }),
  remove: (id: string): Promise<void> =>
    isDemoMode() ? demoKnowledge.remove(id) : api.call<void>(e.knowledge.remove, { params: { id } }),
};

/** Integration status is whatever the backend reports; the UI never marks one connected itself. */
export const integrationService = {
  list: (): Promise<Integration[]> =>
    isDemoMode() ? demoIntegrations.list() : api.call<Integration[]>(e.integrations.list),
  configure: (key: IntegrationKey, config: { provider: string; identifier: string }): Promise<Integration> =>
    isDemoMode() ? demoIntegrations.configure(key, config.provider) : api.call<Integration>(e.integrations.configure, { params: { key }, body: config }),
  disconnect: (key: IntegrationKey): Promise<Integration> =>
    isDemoMode() ? demoIntegrations.disconnect(key) : api.call<Integration>(e.integrations.disconnect, { params: { key } }),
};

export const notificationService = {
  list: (): Promise<AppNotification[]> =>
    isDemoMode() ? demoNotifications.list() : api.call<AppNotification[]>(e.notifications.list),
  markAllRead: (): Promise<void> =>
    isDemoMode() ? demoNotifications.markAllRead() : api.call<void>(e.notifications.markAllRead),
  getPreferences: (): Promise<NotificationPreferences> =>
    isDemoMode() ? demoNotifications.getPreferences() : api.call<NotificationPreferences>(e.notifications.getPreferences),
  updatePreferences: (prefs: NotificationPreferences): Promise<NotificationPreferences> =>
    isDemoMode() ? demoNotifications.updatePreferences(prefs) : api.call<NotificationPreferences>(e.notifications.updatePreferences, { body: prefs }),
};
