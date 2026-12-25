import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { isDemoMode } from "@/config/appConfig";
import { errorMessage } from "@/services/api";

interface Options<TData, TVars> {
  /** Toast shown on success. */
  success?: string | ((data: TData, vars: TVars) => string);
  onSuccess?: (data: TData, vars: TVars) => void;
}

/**
 * Wraps a service call: refreshes cached data afterwards, shows the backend's error message
 * on failure, and marks the success toast as simulated while in demo mode.
 */
export function useAppMutation<TVars, TData>(
  mutationFn: (vars: TVars) => Promise<TData>,
  options: Options<TData, TVars> = {},
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: async (data, vars) => {
      await queryClient.invalidateQueries();
      const message = typeof options.success === "function" ? options.success(data, vars) : options.success;
      if (message) {
        if (isDemoMode()) toast.success(message, { description: "Demo mode: simulated, saved in this browser only." });
        else toast.success(message);
      }
      options.onSuccess?.(data, vars);
    },
    onError: (error) => {
      toast.error(errorMessage(error));
    },
  });
}
