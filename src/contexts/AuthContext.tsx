import { useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { getAppMode, setApiBaseUrl, setAppMode, type AppMode } from "@/config/appConfig";
import { setUnauthorizedHandler, tokenStorage } from "@/services/api";
import { authService } from "@/services/authService";
import type {
  AuthSession,
  Business,
  LoginPayload,
  OnboardingPayload,
  RegisterPayload,
  User,
} from "@/types/auth";

type Status = "loading" | "authenticated" | "unauthenticated";

interface AuthContextValue {
  status: Status;
  mode: AppMode;
  user: User | null;
  /** Tenant context. Always whatever the backend (or demo store) returned. */
  business: Business | null;
  login: (payload: LoginPayload) => Promise<AuthSession>;
  register: (payload: RegisterPayload) => Promise<AuthSession>;
  logout: () => Promise<void>;
  verifyEmail: (code: string) => Promise<void>;
  completeOnboarding: (payload: OnboardingPayload) => Promise<void>;
  setUser: (user: User) => void;
  setBusiness: (business: Business) => void;
  /** Switches between Demo and API mode. Signs out, since sessions are per mode. */
  switchMode: (mode: AppMode, apiBaseUrl?: string) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<Status>("loading");
  const [mode, setMode] = useState<AppMode>("demo");
  const [session, setSession] = useState<Omit<AuthSession, "token"> | null>(null);

  const apply = useCallback((next: AuthSession | null) => {
    setSession(next ? { user: next.user, business: next.business } : null);
    setStatus(next ? "authenticated" : "unauthenticated");
  }, []);

  useEffect(() => {
    let cancelled = false;
    setMode(getAppMode());
    authService
      .getSession()
      .then((s) => !cancelled && apply(s))
      .catch(() => {
        tokenStorage.clear();
        if (!cancelled) apply(null);
      });
    setUnauthorizedHandler(() => {
      tokenStorage.clear();
      queryClient.clear();
      apply(null);
    });
    return () => {
      cancelled = true;
      setUnauthorizedHandler(null);
    };
  }, [apply, queryClient]);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      mode,
      user: session?.user ?? null,
      business: session?.business ?? null,
      async login(payload) {
        const next = await authService.login(payload);
        queryClient.clear();
        apply(next);
        return next;
      },
      async register(payload) {
        const next = await authService.register(payload);
        queryClient.clear();
        apply(next);
        return next;
      },
      async logout() {
        try {
          await authService.logout();
        } catch {
          // The token is cleared locally even when the server call fails.
        }
        queryClient.clear();
        apply(null);
      },
      async verifyEmail(code) {
        const next = await authService.verifyEmail(code);
        if (next) apply(next);
      },
      async completeOnboarding(payload) {
        const next = await authService.completeOnboarding(payload);
        await queryClient.invalidateQueries();
        apply(next);
      },
      setUser: (user) => setSession((s) => (s ? { ...s, user } : s)),
      setBusiness: (business) => setSession((s) => (s ? { ...s, business } : s)),
      switchMode(next, apiBaseUrl) {
        setAppMode(next);
        if (apiBaseUrl !== undefined) setApiBaseUrl(apiBaseUrl);
        tokenStorage.clear();
        queryClient.clear();
        setMode(next);
        apply(null);
      },
    }),
    [status, mode, session, apply, queryClient],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
