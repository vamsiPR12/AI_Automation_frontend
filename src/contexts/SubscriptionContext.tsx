import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useMemo, type ReactNode } from "react";
import { subscriptionService } from "@/services/subscriptionService";
import type { FeatureKey, PlanId, Subscription, SubscriptionFeatures } from "@/types/subscription";
import { EMPTY_FEATURES, hasFeature } from "@/utils/permissions";
import { useAuth } from "./AuthContext";

interface SubscriptionContextValue {
  subscription: Subscription | null;
  features: SubscriptionFeatures;
  isLoading: boolean;
  error: unknown;
  /** UI convenience only. The backend must authorize every request again. */
  can: (feature: FeatureKey) => boolean;
  changePlan: (planId: PlanId) => Promise<Subscription>;
  isChangingPlan: boolean;
}

const SubscriptionContext = createContext<SubscriptionContextValue | null>(null);

export const subscriptionKey = ["subscription"] as const;

export function SubscriptionProvider({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: subscriptionKey,
    queryFn: subscriptionService.current,
    enabled: status === "authenticated",
    retry: false,
  });
  const mutation = useMutation({
    mutationFn: subscriptionService.changePlan,
    onSuccess: async (data) => {
      queryClient.setQueryData(subscriptionKey, data);
      await queryClient.invalidateQueries();
    },
  });

  const value = useMemo<SubscriptionContextValue>(() => {
    const subscription = query.data ?? null;
    const features = subscription?.features ?? EMPTY_FEATURES;
    return {
      subscription,
      features,
      isLoading: query.isPending && status === "authenticated",
      error: query.error,
      can: (feature) => hasFeature(features, feature),
      changePlan: mutation.mutateAsync,
      isChangingPlan: mutation.isPending,
    };
  }, [query.data, query.isPending, query.error, status, mutation.mutateAsync, mutation.isPending]);

  return <SubscriptionContext.Provider value={value}>{children}</SubscriptionContext.Provider>;
}

export function useSubscriptionContext(): SubscriptionContextValue {
  const ctx = useContext(SubscriptionContext);
  if (!ctx) throw new Error("useSubscription must be used inside SubscriptionProvider");
  return ctx;
}
