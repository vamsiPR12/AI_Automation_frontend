import { appConfig, getApiBaseUrl } from "@/config/appConfig";
import type { ApiResponse } from "@/types/common";
import type { EndpointDef } from "./endpoints";

const TOKEN_KEY = "aap.token";

export const tokenStorage = {
  get(): string | null {
    if (typeof window === "undefined") return null;
    try {
      return window.localStorage.getItem(TOKEN_KEY) ?? window.sessionStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  /** `persist: false` keeps the token for this browser tab only ("Remember me" off). */
  set(token: string, persist = true) {
    if (typeof window === "undefined") return;
    try {
      this.clear();
      (persist ? window.localStorage : window.sessionStorage).setItem(TOKEN_KEY, token);
    } catch {
      // ignore: storage unavailable
    }
  },
  clear() {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.removeItem(TOKEN_KEY);
      window.sessionStorage.removeItem(TOKEN_KEY);
    } catch {
      // ignore
    }
  },
};

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: unknown;

  constructor(message: string, status: number, code: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/** Thrown in API mode when a service calls an endpoint that is still a placeholder. */
export class EndpointNotConnectedError extends ApiError {
  constructor(endpoint: EndpointDef) {
    super(
      `${endpoint.method} ${endpoint.path} is not connected yet. It is an integration placeholder in src/services/endpoints.ts.`,
      0,
      "ENDPOINT_NOT_CONNECTED",
    );
    this.name = "EndpointNotConnectedError";
  }
}

let unauthorizedHandler: (() => void) | null = null;

/** The auth context registers a handler that signs the user out on a 401. */
export function setUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler;
}

export interface RequestOptions {
  /** Values for `:param` segments in the endpoint path. */
  params?: Record<string, string>;
  query?: Record<string, string | number | boolean | null | undefined>;
  body?: unknown;
  signal?: AbortSignal;
  timeoutMs?: number;
  /** Skip the Authorization header (login, register...). */
  anonymous?: boolean;
}

function buildUrl(endpoint: EndpointDef, options: RequestOptions): string {
  const base = getApiBaseUrl();
  if (!base) {
    throw new ApiError(
      "API base URL is not configured. Set VITE_API_BASE_URL or add it in Settings > Developer.",
      0,
      "BASE_URL_MISSING",
    );
  }
  const path = endpoint.path.replace(/:([A-Za-z]+)/g, (_, key: string) => {
    const value = options.params?.[key];
    if (value === undefined) throw new ApiError(`Missing path parameter "${key}"`, 0, "BAD_REQUEST");
    return encodeURIComponent(value);
  });
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(options.query ?? {})) {
    if (value !== null && value !== undefined && value !== "") search.set(key, String(value));
  }
  const qs = search.toString();
  return `${base}${path}${qs ? `?${qs}` : ""}`;
}

function isEnvelope(value: unknown): value is ApiResponse<unknown> {
  return typeof value === "object" && value !== null && "success" in value;
}

function messageFrom(payload: unknown, fallback: string): string {
  if (typeof payload === "object" && payload !== null) {
    const record = payload as Record<string, unknown>;
    const error = record["error"];
    if (typeof error === "string") return error;
    if (typeof error === "object" && error !== null) {
      const inner = (error as Record<string, unknown>)["message"];
      if (typeof inner === "string") return inner;
    }
    const message = record["message"];
    if (typeof message === "string") return message;
  }
  return fallback;
}

async function parseBody(response: Response): Promise<unknown> {
  if (response.status === 204) return null;
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

/** Sends the request and returns the parsed body without unwrapping the envelope. */
async function send(endpoint: EndpointDef, options: RequestOptions = {}): Promise<unknown> {
  if (!endpoint.connected) throw new EndpointNotConnectedError(endpoint);

  const url = buildUrl(endpoint, options);
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? appConfig.requestTimeoutMs;
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  options.signal?.addEventListener("abort", () => controller.abort(), { once: true });

  const headers: Record<string, string> = { Accept: "application/json" };
  const isForm = typeof FormData !== "undefined" && options.body instanceof FormData;
  if (options.body !== undefined && !isForm) headers["Content-Type"] = "application/json";
  const token = tokenStorage.get();
  if (token && !options.anonymous) headers["Authorization"] = `Bearer ${token}`;

  const init: RequestInit = { method: endpoint.method, headers, signal: controller.signal };
  if (options.body !== undefined) {
    init.body = isForm ? (options.body as FormData) : JSON.stringify(options.body);
  }

  let response: Response;
  try {
    response = await fetch(url, init);
  } catch (cause) {
    if (timedOut) {
      throw new ApiError(`The request timed out after ${timeoutMs / 1000}s.`, 0, "TIMEOUT");
    }
    if (options.signal?.aborted) throw new ApiError("The request was cancelled.", 0, "ABORTED");
    throw new ApiError(
      "Could not reach the server. Check that the backend is running and allows requests from this origin (CORS).",
      0,
      "NETWORK_ERROR",
      cause,
    );
  } finally {
    clearTimeout(timer);
  }

  const payload = await parseBody(response);

  if (response.status === 401) {
    if (!options.anonymous) unauthorizedHandler?.();
    throw new ApiError(messageFrom(payload, "Your session has expired. Please sign in again."), 401, "UNAUTHORIZED", payload);
  }
  if (!response.ok) {
    const fallback =
      response.status === 403
        ? "You do not have permission to do this."
        : response.status === 404
          ? "The requested resource was not found."
          : response.status >= 500
            ? "The server ran into a problem. Please try again."
            : "The request could not be completed.";
    throw new ApiError(messageFrom(payload, fallback), response.status, "HTTP_ERROR", payload);
  }
  if (isEnvelope(payload) && payload.success === false) {
    throw new ApiError(messageFrom(payload, "The request failed."), response.status, "API_ERROR", payload);
  }
  return payload;
}

export const api = {
  /** Calls an endpoint and returns `data` from the standard `{ success, data }` envelope. */
  async call<T>(endpoint: EndpointDef, options?: RequestOptions): Promise<T> {
    const payload = await send(endpoint, options);
    return (isEnvelope(payload) && "data" in payload ? payload.data : payload) as T;
  },
  /** Calls an endpoint and returns the raw parsed body, for endpoints with their own shape. */
  raw(endpoint: EndpointDef, options?: RequestOptions): Promise<unknown> {
    return send(endpoint, options);
  },
};

export function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return "Something went wrong. Please try again.";
}
