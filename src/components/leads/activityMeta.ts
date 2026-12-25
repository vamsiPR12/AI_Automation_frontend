import { FileText, ListChecks, MapPinned, PhoneCall, PhoneOutgoing, Sparkles, Target, UserPlus, type LucideIcon } from "lucide-react";
import type { Tone } from "@/types/common";
import type { ActivityType } from "@/types/lead";

export const ACTIVITY_ICON: Record<ActivityType, { icon: LucideIcon; tone: Tone }> = {
  lead_created: { icon: UserPlus, tone: "info" },
  call_initiated: { icon: PhoneOutgoing, tone: "primary" },
  call_completed: { icon: PhoneCall, tone: "primary" },
  ai_analysis_completed: { icon: Sparkles, tone: "ai" },
  lead_updated: { icon: FileText, tone: "neutral" },
  lead_qualified: { icon: Target, tone: "success" },
  followup_created: { icon: ListChecks, tone: "warning" },
  site_visit_scheduled: { icon: MapPinned, tone: "success" },
  note_added: { icon: FileText, tone: "neutral" },
};

