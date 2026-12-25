import type { PlanId, Subscription } from "@/types/subscription";
import type {
  AppNotification,
  Integration,
  IntegrationKey,
  KnowledgeDocument,
  KnowledgeSection,
  NotificationPreferences,
} from "@/types/workspace";
import { demoFeaturesForPlan } from "@/utils/permissions";
import { clone, delay, getDb, nextId, persist } from "../db";
import { DEMO_PRICES } from "../seed";
import { notFound } from "./shared";

export const demoSubscription = {
  async current(): Promise<Subscription> {
    await delay(120);
    return clone(getDb().subscription);
  },
  /** DEMO: switches the edition locally. No payment is taken. */
  async changePlan(planId: PlanId): Promise<Subscription> {
    await delay(400);
    const db = getDb();
    db.subscription.planId = planId;
    db.subscription.features = demoFeaturesForPlan(planId);
    db.subscription.priceMonthly = DEMO_PRICES[planId];
    persist();
    return clone(db.subscription);
  },
};

export const demoKnowledge = {
  async list(): Promise<KnowledgeDocument[]> {
    await delay();
    return clone(getDb().documents);
  },
  /** DEMO: records the file's name and size only. Nothing is uploaded or parsed. */
  async upload(file: File, section: KnowledgeSection): Promise<KnowledgeDocument> {
    await delay(500);
    const ext = file.name.split(".").pop()?.toUpperCase();
    const doc: KnowledgeDocument = {
      id: nextId("DOC"),
      name: file.name,
      fileType: ext === "DOCX" ? "DOCX" : ext === "TXT" ? "TXT" : "PDF",
      section,
      uploadedAt: new Date().toISOString(),
      sizeBytes: file.size,
      status: "uploaded",
      active: true,
    };
    getDb().documents.unshift(doc);
    persist();
    return clone(doc);
  },
  async setActive(id: string, active: boolean): Promise<KnowledgeDocument> {
    await delay(200);
    const doc = getDb().documents.find((d) => d.id === id) ?? notFound("Document");
    doc.active = active;
    persist();
    return clone(doc);
  },
  async remove(id: string): Promise<void> {
    await delay(250);
    const db = getDb();
    db.documents = db.documents.filter((d) => d.id !== id);
    persist();
  },
};

export const demoIntegrations = {
  async list(): Promise<Integration[]> {
    await delay();
    return clone(getDb().integrations);
  },
  /**
   * DEMO: stores that configuration was submitted. The status becomes
   * "configuration_required", never "connected": only the backend can confirm a connection.
   */
  async configure(key: IntegrationKey, provider: string): Promise<Integration> {
    await delay(400);
    const item = getDb().integrations.find((i) => i.key === key) ?? notFound("Integration");
    item.provider = provider;
    item.status = "configuration_required";
    persist();
    return clone(item);
  },
  async disconnect(key: IntegrationKey): Promise<Integration> {
    await delay(300);
    const item = getDb().integrations.find((i) => i.key === key) ?? notFound("Integration");
    item.status = "disconnected";
    item.provider = null;
    item.lastSyncedAt = null;
    persist();
    return clone(item);
  },
};

export const demoNotifications = {
  async list(): Promise<AppNotification[]> {
    await delay(120);
    return clone(getDb().notifications);
  },
  async markAllRead(): Promise<void> {
    await delay(150);
    for (const n of getDb().notifications) n.read = true;
    persist();
  },
  async getPreferences(): Promise<NotificationPreferences> {
    await delay(120);
    return clone(getDb().notificationPrefs);
  },
  async updatePreferences(prefs: NotificationPreferences): Promise<NotificationPreferences> {
    await delay(250);
    getDb().notificationPrefs = clone(prefs);
    persist();
    return clone(prefs);
  },
};
