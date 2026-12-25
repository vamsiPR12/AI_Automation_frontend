import { format, formatDistanceToNowStrict, isValid, parseISO } from "date-fns";

/** Compact Indian currency: ₹45 L, ₹1.2 Cr. */
export function formatINR(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) return "Not specified";
  if (amount >= 1_00_00_000) return `₹${trim(amount / 1_00_00_000)} Cr`;
  if (amount >= 1_00_000) return `₹${trim(amount / 1_00_000)} Lakhs`;
  return `₹${amount.toLocaleString("en-IN")}`;
}

function trim(n: number): string {
  return n.toFixed(2).replace(/\.?0+$/, "");
}

/** Parses strings such as "₹90 Lakhs" or "1.2 Cr" back to rupees. */
export function parseINR(text: string): number | null {
  const match = /([\d.,]+)\s*(cr|crore|l|lakh|lakhs)?/i.exec(text.replace(/₹/g, ""));
  if (!match?.[1]) return null;
  const value = Number(match[1].replace(/,/g, ""));
  if (!Number.isFinite(value)) return null;
  const unit = match[2]?.toLowerCase() ?? "";
  if (unit.startsWith("cr")) return Math.round(value * 1_00_00_000);
  if (unit.startsWith("l")) return Math.round(value * 1_00_000);
  return Math.round(value);
}

function toDate(value: string | Date): Date | null {
  const d = typeof value === "string" ? parseISO(value) : value;
  return isValid(d) ? d : null;
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = toDate(value);
  return d ? format(d, "d MMM yyyy") : "—";
}

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = toDate(value);
  return d ? format(d, "d MMM yyyy, h:mm a") : "—";
}

export function formatTime(hhmm: string): string {
  const [h, m] = hhmm.split(":");
  const hour = Number(h);
  if (!Number.isFinite(hour)) return hhmm;
  const suffix = hour >= 12 ? "PM" : "AM";
  return `${((hour + 11) % 12) + 1}:${m ?? "00"} ${suffix}`;
}

export function relativeTime(value: string | null | undefined): string {
  if (!value) return "—";
  const d = toDate(value);
  return d ? `${formatDistanceToNowStrict(d)} ago` : "—";
}

export function formatDuration(totalSec: number): string {
  const sec = Math.max(0, Math.round(totalSec));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function formatNumber(n: number): string {
  return n.toLocaleString("en-IN");
}

export function formatPercent(n: number, digits = 0): string {
  return `${n.toFixed(digits)}%`;
}

export function formatFileSize(bytes: number): string {
  if (bytes >= 1_048_576) return `${(bytes / 1_048_576).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? (parts.at(-1)?.[0] ?? "") : "")).toUpperCase();
}

export function todayISO(): string {
  return format(new Date(), "yyyy-MM-dd");
}
