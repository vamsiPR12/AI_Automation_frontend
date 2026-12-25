import { isDemoMode } from "@/config/appConfig";
import { demoAnalytics } from "@/data/demoData/handlers";
import type { AnalyticsData, NavCounts, OverviewData } from "@/types/analytics";
import type { DateRangeKey } from "@/types/common";
import { api } from "./api";
import { endpoints as e } from "./endpoints";

export const analyticsService = {
  overview: (range: DateRangeKey): Promise<OverviewData> =>
    isDemoMode() ? demoAnalytics.overview(range) : api.call<OverviewData>(e.analytics.overview, { query: { range } }),
  reports: (range: DateRangeKey): Promise<AnalyticsData> =>
    isDemoMode() ? demoAnalytics.reports(range) : api.call<AnalyticsData>(e.analytics.reports, { query: { range } }),
  navCounts: (): Promise<NavCounts> =>
    isDemoMode() ? demoAnalytics.navCounts() : api.call<NavCounts>(e.analytics.navCounts),
};
