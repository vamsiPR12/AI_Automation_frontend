/**
 * Single registry of every backend endpoint the frontend knows about.
 *
 * `connected: true`  -> the endpoint exists in the backend today.
 * `connected: false` -> INTEGRATION PLACEHOLDER. The path is only a proposal. In API mode a
 *                       call to it fails fast with a clear "not connected" error instead of
 *                       pretending the endpoint exists. Once you build the endpoint, fix the
 *                       method/path here and flip `connected` to true; no component changes.
 *
 * Paths are relative to VITE_API_BASE_URL (e.g. http://localhost:3000/api).
 */
export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface EndpointDef {
  method: HttpMethod;
  path: string;
  connected: boolean;
  description: string;
}

const existing = (method: HttpMethod, path: string, description: string): EndpointDef => ({
  method,
  path,
  connected: true,
  description,
});

const placeholder = (method: HttpMethod, path: string, description: string): EndpointDef => ({
  method,
  path,
  connected: false,
  description,
});

export const endpoints = {
  agent: {
    /** Existing endpoint. Body: { message, sessionId, leadSource }. Do not change. */
    chat: existing("POST", "/agent/chat", "AI agent chat (existing backend endpoint)"),
    getConfig: placeholder("GET", "/agent/config", "Read AI agent configuration"),
    updateConfig: placeholder("PUT", "/agent/config", "Save AI agent configuration"),
    overview: placeholder("GET", "/agent/overview", "AI agent status and today's totals"),
    liveCalls: placeholder("GET", "/agent/live-calls", "Calls the AI agent is on right now"),
  },
  auth: {
    login: existing("POST", "/auth/login", "Sign in, returns token + user + business"),
    register: existing("POST", "/auth/register", "Create account and business; sends verification code"),
    session: existing("GET", "/auth/me", "Current user and tenant (business) context"),
    logout: placeholder("POST", "/auth/logout", "Invalidate the session"),
    forgotPassword: placeholder("POST", "/auth/forgot-password", "Send reset email"),
    resetPassword: placeholder("POST", "/auth/reset-password", "Set a new password"),
    verifyEmail: existing("POST", "/auth/verify-email", "Verify email with a six-digit code"),
    resendVerification: existing("POST", "/auth/resend-verification", "Resend the email verification code"),
    onboarding: existing("POST", "/auth/business/onboarding", "Save business onboarding answers"),
    updateBusiness: placeholder("PUT", "/business", "Update business profile"),
    updateProfile: placeholder("PUT", "/auth/profile", "Update user profile"),
    changePassword: placeholder("POST", "/auth/change-password", "Change password"),
  },
  leads: {
    list: placeholder("GET", "/leads", "List leads for the tenant"),
    get: placeholder("GET", "/leads/:id", "Lead details"),
    create: placeholder("POST", "/leads", "Create lead"),
    update: placeholder("PATCH", "/leads/:id", "Update lead"),
    remove: placeholder("DELETE", "/leads/:id", "Delete lead"),
    import: placeholder("POST", "/leads/import", "Bulk import leads"),
    addNote: placeholder("POST", "/leads/:id/notes", "Add a note to a lead"),
    activities: placeholder("GET", "/leads/:id/activities", "Lead activity timeline"),
    recentActivities: placeholder("GET", "/activities", "Recent activity across leads"),
  },
  calls: {
    list: placeholder("GET", "/calls", "Call history (human and AI)"),
    get: placeholder("GET", "/calls/:id", "Call details incl. recording, transcript, analysis"),
    initiate: placeholder("POST", "/calls", "Start a call through the telephony provider"),
    end: placeholder("POST", "/calls/:id/end", "End an active call"),
    control: placeholder("POST", "/calls/:id/control", "Mute / hold an active call"),
    updateNotes: placeholder("PATCH", "/calls/:id/notes", "Save call notes"),
  },
  callAnalysis: {
    stats: placeholder("GET", "/call-analysis/stats", "AI analysis statistics"),
    reviewField: placeholder("POST", "/calls/:id/extraction/:fieldId/review", "Approve or reject an AI-extracted field"),
    retry: placeholder("POST", "/calls/:id/analysis/retry", "Re-run a failed analysis"),
    getSettings: placeholder("GET", "/call-analysis/settings", "AI analysis settings"),
    updateSettings: placeholder("PUT", "/call-analysis/settings", "Save AI analysis settings"),
  },
  campaigns: {
    list: placeholder("GET", "/campaigns", "List AI calling campaigns"),
    create: placeholder("POST", "/campaigns", "Create campaign"),
    action: placeholder("POST", "/campaigns/:id/:action", "Start, pause or stop a campaign"),
  },
  properties: {
    list: placeholder("GET", "/properties", "List properties"),
    get: placeholder("GET", "/properties/:id", "Property details"),
    create: placeholder("POST", "/properties", "Create property"),
    update: placeholder("PUT", "/properties/:id", "Update property"),
    remove: placeholder("DELETE", "/properties/:id", "Delete property"),
  },
  followUps: {
    list: placeholder("GET", "/follow-ups", "List follow-ups"),
    create: placeholder("POST", "/follow-ups", "Create follow-up"),
    update: placeholder("PATCH", "/follow-ups/:id", "Edit, reschedule, complete or cancel"),
  },
  siteVisits: {
    list: placeholder("GET", "/site-visits", "List site visits"),
    create: placeholder("POST", "/site-visits", "Create site visit"),
    update: placeholder("PATCH", "/site-visits/:id", "Edit, reschedule, complete or cancel"),
  },
  team: {
    list: existing("GET", "/employees", "List employees for the authenticated company Master Admin"),
    create: existing("POST", "/employees", "Create an employee login under the authenticated company"),
    update: existing("PATCH", "/employees/:id", "Update employee details, role or password"),
    status: existing("PATCH", "/employees/:id/status", "Activate or deactivate an employee account"),
  },
  analytics: {
    overview: placeholder("GET", "/analytics/overview", "Dashboard KPIs and charts"),
    reports: placeholder("GET", "/analytics/reports", "Analytics and reports"),
    navCounts: placeholder("GET", "/analytics/nav-counts", "Sidebar indicator counts"),
  },
  subscription: {
    current: placeholder("GET", "/subscription", "Current plan, features and usage"),
    changePlan: placeholder("POST", "/subscription/change-plan", "Upgrade or downgrade"),
  },
  knowledge: {
    list: placeholder("GET", "/knowledge/documents", "List knowledge documents"),
    upload: placeholder("POST", "/knowledge/documents", "Upload a document (multipart)"),
    update: placeholder("PATCH", "/knowledge/documents/:id", "Activate / deactivate"),
    remove: placeholder("DELETE", "/knowledge/documents/:id", "Delete document"),
  },
  integrations: {
    list: placeholder("GET", "/integrations", "Integration statuses"),
    configure: placeholder("PUT", "/integrations/:key", "Save integration configuration"),
    disconnect: placeholder("DELETE", "/integrations/:key", "Disconnect integration"),
  },
  notifications: {
    list: placeholder("GET", "/notifications", "List notifications"),
    markAllRead: placeholder("POST", "/notifications/read-all", "Mark all as read"),
    getPreferences: placeholder("GET", "/notifications/preferences", "Notification preferences"),
    updatePreferences: placeholder("PUT", "/notifications/preferences", "Save preferences"),
  },
} as const satisfies Record<string, Record<string, EndpointDef>>;
