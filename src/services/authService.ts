import { isDemoMode } from "@/config/appConfig";
import { DEMO_TOKEN, demoAuth } from "@/data/demoData/handlers";
import type {
  AuthSession,
  Business,
  LoginPayload,
  OnboardingPayload,
  RegisterPayload,
  User,
} from "@/types/auth";
import { api, tokenStorage } from "./api";
import { endpoints as e } from "./endpoints";

/**
 * Authentication service. The backend owns credentials, tokens and tenant resolution:
 * every endpoint below is a placeholder until the Node.js auth routes exist.
 * Expected login/register response: { token, user, business }.
 */
export const authService = {
  async login(payload: LoginPayload): Promise<AuthSession> {
    const session = isDemoMode()
      ? await demoAuth.login(payload)
      : await api.call<AuthSession>(e.auth.login, { body: payload, anonymous: true });
    tokenStorage.set(session.token, payload.rememberMe);
    return session;
  },
  async register(payload: RegisterPayload): Promise<AuthSession> {
    const session = isDemoMode()
      ? await demoAuth.register(payload)
      : await api.call<AuthSession>(e.auth.register, { body: payload, anonymous: true });
    tokenStorage.set(session.token);
    return session;
  },
  /** Restores the signed-in user and tenant from the stored token. */
  async getSession(): Promise<AuthSession | null> {
    const token = tokenStorage.get();
    if (!token) return null;
    if (isDemoMode()) return token === DEMO_TOKEN ? demoAuth.getSession() : null;
    if (token === DEMO_TOKEN) return null;
    const data = await api.call<Omit<AuthSession, "token">>(e.auth.session);
    return { token, ...data };
  },
  async logout(): Promise<void> {
    try {
      if (isDemoMode()) await demoAuth.logout();
      else await api.call<void>(e.auth.logout);
    } finally {
      tokenStorage.clear();
    }
  },
  forgotPassword(email: string): Promise<void> {
    return isDemoMode()
      ? demoAuth.forgotPassword()
      : api.call<void>(e.auth.forgotPassword, { body: { email }, anonymous: true });
  },
  resetPassword(token: string, password: string): Promise<void> {
    return isDemoMode()
      ? demoAuth.resetPassword()
      : api.call<void>(e.auth.resetPassword, { body: { token, password }, anonymous: true });
  },
  verifyEmail(code: string): Promise<AuthSession | null> {
    return isDemoMode() ? demoAuth.verifyEmail() : api.call<AuthSession | null>(e.auth.verifyEmail, { body: { code } });
  },
  resendVerification(): Promise<void> {
    return isDemoMode() ? demoAuth.resendVerification() : api.call<void>(e.auth.resendVerification);
  },
  completeOnboarding(payload: OnboardingPayload): Promise<AuthSession> {
    return isDemoMode() ? demoAuth.completeOnboarding(payload) : api.call<AuthSession>(e.auth.onboarding, { body: payload });
  },
  updateBusiness(patch: Partial<Business>): Promise<Business> {
    return isDemoMode() ? demoAuth.updateBusiness(patch) : api.call<Business>(e.auth.updateBusiness, { body: patch });
  },
  updateProfile(patch: Pick<User, "fullName" | "phone">): Promise<User> {
    return isDemoMode() ? demoAuth.updateProfile(patch) : api.call<User>(e.auth.updateProfile, { body: patch });
  },
  changePassword(currentPassword: string, newPassword: string): Promise<void> {
    return isDemoMode()
      ? demoAuth.changePassword()
      : api.call<void>(e.auth.changePassword, { body: { currentPassword, newPassword } });
  },
};
