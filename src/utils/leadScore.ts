import type { LeadPriority, LeadTemperature } from "@/types/lead";

/** Hot: 80-100, Warm: 50-79, Cold: 0-49. */
export function scoreCategory(score: number): LeadTemperature {
  if (score >= 80) return "hot";
  if (score >= 50) return "warm";
  return "cold";
}

export function priorityFromScore(score: number): LeadPriority {
  const category = scoreCategory(score);
  return category === "hot" ? "high" : category === "warm" ? "medium" : "low";
}
