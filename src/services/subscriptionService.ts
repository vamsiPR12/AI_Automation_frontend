import { isDemoMode } from "@/config/appConfig";
import { demoSubscription } from "@/data/demoData/handlers";
import type { PlanId, Subscription } from "@/types/subscription";
import { api } from "./api";
import { endpoints as e } from "./endpoints";

/**
 * Plan, feature flags and usage always come from the backend in API mode.
 * `changePlan` only sends the request: billing and payment live in the backend.
 */
export const subscriptionService = {
  current: (): Promise<Subscription> =>
    isDemoMode() ? demoSubscription.current() : api.call<Subscription>(e.subscription.current),
  changePlan: (planId: PlanId): Promise<Subscription> =>
    isDemoMode() ? demoSubscription.changePlan(planId) : api.call<Subscription>(e.subscription.changePlan, { body: { planId } }),
};
