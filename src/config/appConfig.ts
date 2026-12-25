/**
 * Central runtime configuration.
 *
 * Data mode decides where every service reads from:
 *  - "demo": bundled sample data kept in the browser, always labelled as demo.
 *  - "api":  the REST backend at the configured base URL.
 *
 * The build-time default comes from VITE_APP_MODE / VITE_API_BASE_URL. Both can be
 * overridden at runtime from Settings > Developer (stored in the browser only).
 */
export type AppMode = "demo" | "api";

const MODE_KEY = "aap.mode";
const BASE_URL_KEY = "aap.apiBaseUrl";

const envMode: AppMode = import.meta.env.VITE_APP_MODE === "api" ? "api" : "demo";
const envBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? "").trim();
const envTimeout = Number(import.meta.env.VITE_API_TIMEOUT_MS ?? "15000");

function readStorage(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string | null) {
  if (typeof window === "undefined") return;
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Storage can be unavailable (private mode); the env default still applies.
  }
}

export const appConfig = {
  productName: "AI Automation Platform",
  tagline: "Intelligent Conversations. Smarter Leads. Faster Closures.",
  defaultMode: envMode,
  defaultApiBaseUrl: envBaseUrl,
  requestTimeoutMs: Number.isFinite(envTimeout) && envTimeout > 0 ? envTimeout : 15000,
} as const;

export function getAppMode(): AppMode {
  const stored = readStorage(MODE_KEY);
  return stored === "api" || stored === "demo" ? stored : appConfig.defaultMode;
}

export function setAppMode(mode: AppMode) {
  writeStorage(MODE_KEY, mode);
}

export function isDemoMode(): boolean {
  return getAppMode() === "demo";
}

export function getApiBaseUrl(): string {
  const stored = readStorage(BASE_URL_KEY)?.trim();
  return (stored && stored.length > 0 ? stored : appConfig.defaultApiBaseUrl).replace(/\/+$/, "");
}

export function setApiBaseUrl(url: string | null) {
  writeStorage(BASE_URL_KEY, url && url.trim().length > 0 ? url.trim() : null);
}
