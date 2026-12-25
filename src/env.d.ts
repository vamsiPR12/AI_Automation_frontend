/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the Node.js REST API, e.g. http://localhost:3000/api */
  readonly VITE_API_BASE_URL?: string;
  /** "demo" (default) serves local sample data, "api" calls the backend. */
  readonly VITE_APP_MODE?: string;
  /** Request timeout in milliseconds. */
  readonly VITE_API_TIMEOUT_MS?: string;
}
