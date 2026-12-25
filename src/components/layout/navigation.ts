import {
  BarChart3,
  BookOpen,
  Bot,
  Building2,
  CalendarDays,
  CreditCard,
  History,
  LayoutDashboard,
  ListChecks,
  MapPinned,
  Phone,
  Plug,
  Settings,
  Sparkles,
  TrendingUp,
  Users,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import type { NavCounts } from "@/types/analytics";
import type { FeatureKey } from "@/types/subscription";

export interface NavItem {
  title: string;
  to:
    | "/dashboard" | "/leads" | "/calling" | "/call-history" | "/follow-ups" | "/calendar" | "/analytics"
    | "/properties" | "/site-visits" | "/team" | "/performance" | "/ai-telecalling" | "/ai-insights"
    | "/knowledge-base" | "/integrations" | "/billing" | "/settings";
  icon: LucideIcon;
  /** Only shown when the subscription includes this feature. */
  feature?: FeatureKey;
  count?: keyof NavCounts;
  ai?: boolean;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Main",
    items: [
      { title: "Overview", to: "/dashboard", icon: LayoutDashboard },
      { title: "Leads", to: "/leads", icon: Users },
      { title: "Calling", to: "/calling", icon: Phone },
      { title: "Call History", to: "/call-history", icon: History },
      { title: "Follow-ups", to: "/follow-ups", icon: ListChecks, count: "overdueFollowUps" },
      { title: "Calendar", to: "/calendar", icon: CalendarDays },
      { title: "Analytics", to: "/analytics", icon: BarChart3 },
    ],
  },
  {
    label: "Property Management",
    items: [
      { title: "Properties", to: "/properties", icon: Building2 },
      { title: "Site Visits", to: "/site-visits", icon: MapPinned },
    ],
  },
  {
    label: "Team",
    items: [
      { title: "Team Members", to: "/team", icon: UsersRound },
      { title: "Performance", to: "/performance", icon: TrendingUp },
    ],
  },
  {
    label: "AI and Automation",
    items: [
      { title: "AI Telecalling", to: "/ai-telecalling", icon: Bot, feature: "aiTelecallingEnabled", ai: true },
      { title: "AI Insights", to: "/ai-insights", icon: Sparkles, count: "pendingApprovals", ai: true },
      { title: "Knowledge Base", to: "/knowledge-base", icon: BookOpen },
      { title: "Integrations", to: "/integrations", icon: Plug },
    ],
  },
  {
    label: "System",
    items: [
      { title: "Billing and Subscription", to: "/billing", icon: CreditCard },
      { title: "Settings", to: "/settings", icon: Settings },
    ],
  },
];

export const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

export function navItemForPath(pathname: string): NavItem | undefined {
  return ALL_NAV_ITEMS.find((item) => pathname === item.to || pathname.startsWith(`${item.to}/`));
}
