export interface Kpi {
  value: number;
  /** Percentage change against the previous period, when available. */
  change: number | null;
}

export interface OverviewData {
  kpis: {
    totalLeads: Kpi;
    newLeads: Kpi;
    qualifiedLeads: Kpi;
    callsCompleted: Kpi;
    followUpsPending: Kpi;
    siteVisitsScheduled: Kpi;
  };
  leadSeries: { date: string; leads: number; qualified: number; converted: number }[];
  sourceDistribution: { source: string; value: number }[];
  funnel: { stage: string; value: number }[];
  human: {
    humanCalls: number;
    aiAnalysedCalls: number;
    aiSummaries: number;
    fieldsExtracted: number;
    activeExecutives: number;
  };
  ai: {
    aiCalls: number;
    aiConnected: number;
    aiQualified: number;
    aiConversionRate: number;
    series: { date: string; calls: number; connected: number }[];
  } | null;
}

export interface AnalyticsData {
  sales: {
    totalLeads: number;
    qualifiedLeads: number;
    convertedLeads: number;
    conversionRate: number;
    revenuePipeline: number;
    series: { date: string; leads: number; qualified: number; converted: number }[];
    byStatus: { status: string; value: number }[];
  };
  humanCalling: {
    totalCalls: number;
    answerRate: number;
    avgDurationSec: number;
    followUpCompletion: number;
    perExecutive: { name: string; calls: number; qualified: number }[];
    series: { date: string; calls: number; answered: number }[];
  };
  analysis: {
    callsAnalysed: number;
    transcriptionMinutes: number;
    fieldsExtracted: number;
    avgProcessingSec: number;
    successRate: number;
    series: { date: string; analysed: number; failed: number }[];
  };
  autonomous: {
    initiated: number;
    connected: number;
    completed: number;
    qualified: number;
    campaigns: { name: string; calls: number; connected: number; qualified: number }[];
    series: { date: string; initiated: number; connected: number; qualified: number }[];
  } | null;
}

export interface NavCounts {
  overdueFollowUps: number;
  pendingApprovals: number;
  unreadNotifications: number;
}
