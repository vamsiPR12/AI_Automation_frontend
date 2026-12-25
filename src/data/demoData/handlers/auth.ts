import type {
  AuthSession,
  Business,
  LoginPayload,
  OnboardingPayload,
  RegisterPayload,
  User,
} from "@/types/auth";
import { demoFeaturesForPlan } from "@/utils/permissions";
import { delay, getDb, persist, clone } from "../db";
import { DEMO_BUSINESS_NAME, DEMO_PRICES } from "../seed";

/** Token used only in demo mode. It is never sent to a server. */
export const DEMO_TOKEN = "demo-mode-token";

function nameFromEmail(email: string): string {
  const local = email.split("@")[0] ?? "admin";
  return local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(" ");
}

function demoBusiness(name: string, email: string, phone: string, onboarded: boolean): Business {
  return {
    id: "demo-business",
    name,
    type: "Real estate agency",
    email,
    phone,
    website: onboarded ? "https://skylinerealty.example" : "",
    address: onboarded ? "4th Floor, Cyber Towers, Hitec City" : "",
    city: onboarded ? "Hyderabad" : "",
    state: onboarded ? "Telangana" : "",
    employees: onboarded ? "11-50" : "",
    salesExecutives: onboarded ? "6-15" : "",
    propertyCategories: onboarded ? ["Apartment", "Villa", "Plot"] : [],
    onboardingCompleted: onboarded,
  };
}

function session(): AuthSession | null {
  const db = getDb();
  return db.session ? { token: DEMO_TOKEN, ...clone(db.session) } : null;
}

export const demoAuth = {
  async login(payload: LoginPayload): Promise<AuthSession> {
    await delay(450);
    const db = getDb();
    const existing = db.session;
    if (!existing || existing.user.email !== payload.email) {
      const user: User = {
        id: "demo-user",
        fullName: nameFromEmail(payload.email),
        email: payload.email,
        phone: "+91 98480 11001",
        role: "business_owner",
        emailVerified: true,
      };
      db.session = {
        user,
        business: demoBusiness(DEMO_BUSINESS_NAME, "hello@skylinerealty.example", "+91 40 4000 1100", true),
      };
      persist();
    }
    return session() as AuthSession;
  },
  async register(payload: RegisterPayload): Promise<AuthSession> {
    await delay(500);
    const db = getDb();
    db.session = {
      user: {
        id: "demo-user",
        fullName: payload.fullName,
        email: payload.email,
        phone: payload.phone,
        role: "business_owner",
        emailVerified: false,
      },
      business: demoBusiness(payload.businessName, payload.email, payload.phone, false),
    };
    persist();
    return session() as AuthSession;
  },
  async getSession(): Promise<AuthSession | null> {
    await delay(80);
    return session();
  },
  async logout(): Promise<void> {
    await delay(100);
    getDb().session = null;
    persist();
  },
  async forgotPassword(): Promise<void> {
    await delay(500);
  },
  async resetPassword(): Promise<void> {
    await delay(500);
  },
  async verifyEmail(): Promise<AuthSession | null> {
    await delay(500);
    const db = getDb();
    if (db.session) {
      db.session.user.emailVerified = true;
      persist();
    }
    return session();
  },
  async resendVerification(): Promise<void> {
    await delay(400);
  },
  async completeOnboarding(payload: OnboardingPayload): Promise<AuthSession> {
    await delay(600);
    const db = getDb();
    if (!db.session) throw new Error("Not signed in");
    db.session.business = {
      ...db.session.business,
      ...payload.business,
      employees: payload.employees,
      salesExecutives: payload.salesExecutives,
      city: payload.business.city || payload.operatingCity,
      propertyCategories: payload.propertyCategories,
      onboardingCompleted: true,
    };
    db.subscription.planId = payload.planId;
    db.subscription.features = demoFeaturesForPlan(payload.planId);
    db.subscription.priceMonthly = DEMO_PRICES[payload.planId];
    db.agentConfig.businessName = payload.business.name;
    persist();
    return session() as AuthSession;
  },
  async updateBusiness(patch: Partial<Business>): Promise<Business> {
    await delay();
    const db = getDb();
    if (!db.session) throw new Error("Not signed in");
    db.session.business = { ...db.session.business, ...patch };
    persist();
    return clone(db.session.business);
  },
  async updateProfile(patch: Pick<User, "fullName" | "phone">): Promise<User> {
    await delay();
    const db = getDb();
    if (!db.session) throw new Error("Not signed in");
    db.session.user = { ...db.session.user, ...patch };
    persist();
    return clone(db.session.user);
  },
  async changePassword(): Promise<void> {
    await delay(400);
  },
};
