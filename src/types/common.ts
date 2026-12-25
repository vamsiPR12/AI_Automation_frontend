export type ID = string;

/** Standard envelope every backend endpoint is expected to return. */
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  error?: { code?: string; message: string; details?: unknown };
  meta?: PaginationMeta;
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
}

export type DateRangeKey = "7d" | "30d" | "90d";

export type Tone = "neutral" | "primary" | "success" | "warning" | "danger" | "info" | "ai";

export interface Option<T extends string = string> {
  value: T;
  label: string;
}
