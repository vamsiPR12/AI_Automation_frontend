import { format, startOfDay, subDays } from "date-fns";
import type { AnalyticsData, Kpi, NavCounts, OverviewData } from "@/types/analytics";
import type { DateRangeKey } from "@/types/common";
import { LEAD_SOURCE, LEAD_STATUS } from "@/utils/labels";
import { todayISO } from "@/utils/formatters";
import { delay, type DemoDb } from "../db";
import { syncLiveCalls } from "./shared";

const DAYS: Record<DateRangeKey, number> = { "7d": 7, "30d": 30, "90d": 90 };
const QUALIFIED = ["qualified", "site_visit_scheduled", "negotiation", "converted"];

interface Bucket {
  label: string;
  from: number;
  to: number;
}

function buckets(range: DateRangeKey): Bucket[] {
  const days = DAYS[range];
  const size = range === "90d" ? 7 : 1;
  const end = startOfDay(new Date()).getTime() + 86_400_000;
  const result: Bucket[] = [];
  for (let to = end; to > end - days * 86_400_000; to -= size * 86_400_000) {
    const from = to - size * 86_400_000;
    result.unshift({ label: format(new Date(from), "d MMM"), from, to });
  }
  return result;
}

function inWindow(iso: string, from: number, to: number): boolean {
  const t = new Date(iso).getTime();
  return t >= from && t < to;
}

function kpi(current: number, previous: number): Kpi {
  return { value: current, change: previous === 0 ? null : Math.round(((current - previous) / previous) * 100) };
}

function windows(range: DateRangeKey) {
  const to = Date.now();
  const from = subDays(new Date(), DAYS[range]).getTime();
  const prevFrom = subDays(new Date(), DAYS[range] * 2).getTime();
  return { from, to, prevFrom };
}

function leadSeries(db: DemoDb, range: DateRangeKey) {
  return buckets(range).map((b) => {
    const leads = db.leads.filter((l) => inWindow(l.createdAt, b.from, b.to));
    return {
      date: b.label,
      leads: leads.length,
      qualified: leads.filter((l) => QUALIFIED.includes(l.status)).length,
      converted: leads.filter((l) => l.status === "converted").length,
    };
  });
}

export const demoAnalytics = {
  async overview(range: DateRangeKey): Promise<OverviewData> {
    await delay();
    const db = syncLiveCalls();
    const { from, to, prevFrom } = windows(range);
    const cur = db.leads.filter((l) => inWindow(l.createdAt, from, to));
    const prev = db.leads.filter((l) => inWindow(l.createdAt, prevFrom, from));
    const calls = db.calls.filter((c) => c.status === "completed" && inWindow(c.startedAt, from, to));
    const prevCalls = db.calls.filter((c) => c.status === "completed" && inWindow(c.startedAt, prevFrom, from));
    const human = calls.filter((c) => c.type === "human");
    const ai = db.calls.filter((c) => c.type === "ai" && inWindow(c.startedAt, from, to));
    const aiDone = ai.filter((c) => c.status === "completed");
    const analysed = calls.filter((c) => c.analysisStatus === "analysis_completed");
    const today = todayISO();
    const stages: [string, string[]][] = [
      ["New Enquiries", Object.keys(LEAD_STATUS).filter((s) => s !== "lost")],
      ["Contacted", ["contacted", "interested", ...QUALIFIED]],
      ["Qualified", QUALIFIED],
      ["Site Visit Scheduled", ["site_visit_scheduled", "negotiation", "converted"]],
      ["Negotiation", ["negotiation", "converted"]],
      ["Converted", ["converted"]],
    ];
    const aiQualified = ai.filter((c) => c.outcome === "qualified" || c.outcome === "site_visit_booked").length;
    return {
      kpis: {
        totalLeads: kpi(cur.length, prev.length),
        newLeads: kpi(cur.filter((l) => l.status === "new").length, prev.filter((l) => l.status === "new").length),
        qualifiedLeads: kpi(cur.filter((l) => QUALIFIED.includes(l.status)).length, prev.filter((l) => QUALIFIED.includes(l.status)).length),
        callsCompleted: kpi(calls.length, prevCalls.length),
        followUpsPending: { value: db.followUps.filter((f) => f.status === "pending").length, change: null },
        siteVisitsScheduled: { value: db.siteVisits.filter((v) => v.status === "scheduled" && v.date >= today).length, change: null },
      },
      leadSeries: leadSeries(db, range),
      sourceDistribution: (Object.keys(LEAD_SOURCE) as (keyof typeof LEAD_SOURCE)[])
        .map((s) => ({ source: LEAD_SOURCE[s].label, value: cur.filter((l) => l.source === s).length }))
        .filter((s) => s.value > 0),
      funnel: stages.map(([stage, statuses]) => ({ stage, value: cur.filter((l) => statuses.includes(l.status)).length })),
      human: {
        humanCalls: human.length,
        aiAnalysedCalls: analysed.length,
        aiSummaries: calls.filter((c) => c.summary !== null).length,
        fieldsExtracted: calls.reduce((s, c) => s + (c.extraction?.length ?? 0), 0),
        activeExecutives: new Set(human.map((c) => c.agentId)).size,
      },
      ai: db.subscription.features.aiTelecallingEnabled
        ? {
            aiCalls: ai.length,
            aiConnected: aiDone.length,
            aiQualified,
            aiConversionRate: aiDone.length ? Math.round((aiQualified / aiDone.length) * 100) : 0,
            series: buckets(range).map((b) => {
              const inB = ai.filter((c) => inWindow(c.startedAt, b.from, b.to));
              return { date: b.label, calls: inB.length, connected: inB.filter((c) => c.status === "completed").length };
            }),
          }
        : null,
    };
  },

  async reports(range: DateRangeKey): Promise<AnalyticsData> {
    await delay();
    const db = syncLiveCalls();
    const { from, to } = windows(range);
    const leads = db.leads.filter((l) => inWindow(l.createdAt, from, to));
    const calls = db.calls.filter((c) => inWindow(c.startedAt, from, to));
    const human = calls.filter((c) => c.type === "human");
    const humanDone = human.filter((c) => c.status === "completed");
    const ai = calls.filter((c) => c.type === "ai");
    const aiDone = ai.filter((c) => c.status === "completed");
    const qualified = leads.filter((l) => QUALIFIED.includes(l.status));
    const converted = leads.filter((l) => l.status === "converted");
    const analysed = calls.filter((c) => c.analysisStatus === "analysis_completed");
    const failed = calls.filter((c) => c.analysisStatus === "analysis_failed");
    const times = analysed.map((c) => c.processingTimeSec).filter((t): t is number => t !== null);
    const followUps = db.followUps.filter((f) => f.status !== "cancelled");
    const bs = buckets(range);
    return {
      sales: {
        totalLeads: leads.length,
        qualifiedLeads: qualified.length,
        convertedLeads: converted.length,
        conversionRate: leads.length ? (converted.length / leads.length) * 100 : 0,
        revenuePipeline: leads
          .filter((l) => ["qualified", "site_visit_scheduled", "negotiation"].includes(l.status))
          .reduce((s, l) => s + (l.budget ?? 0), 0),
        series: leadSeries(db, range),
        byStatus: (Object.keys(LEAD_STATUS) as (keyof typeof LEAD_STATUS)[]).map((s) => ({
          status: LEAD_STATUS[s].label,
          value: leads.filter((l) => l.status === s).length,
        })),
      },
      humanCalling: {
        totalCalls: human.length,
        answerRate: human.length ? (humanDone.length / human.length) * 100 : 0,
        avgDurationSec: humanDone.length ? Math.round(humanDone.reduce((s, c) => s + c.durationSec, 0) / humanDone.length) : 0,
        followUpCompletion: followUps.length ? (followUps.filter((f) => f.status === "completed").length / followUps.length) * 100 : 0,
        perExecutive: db.team
          .filter((t) => t.role === "sales_executive")
          .map((t) => ({
            name: t.name.split(" ")[0] ?? t.name,
            calls: humanDone.filter((c) => c.agentId === t.id).length,
            qualified: db.leads.filter((l) => l.assignedToId === t.id && QUALIFIED.includes(l.status)).length,
          })),
        series: bs.map((b) => {
          const inB = human.filter((c) => inWindow(c.startedAt, b.from, b.to));
          return { date: b.label, calls: inB.length, answered: inB.filter((c) => c.status === "completed").length };
        }),
      },
      analysis: {
        callsAnalysed: analysed.length,
        transcriptionMinutes: Math.round(calls.filter((c) => c.transcript !== null).reduce((s, c) => s + c.durationSec, 0) / 60),
        fieldsExtracted: calls.reduce((s, c) => s + (c.extraction?.length ?? 0), 0),
        avgProcessingSec: times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : 0,
        successRate: analysed.length + failed.length ? (analysed.length / (analysed.length + failed.length)) * 100 : 0,
        series: bs.map((b) => ({
          date: b.label,
          analysed: analysed.filter((c) => inWindow(c.startedAt, b.from, b.to)).length,
          failed: failed.filter((c) => inWindow(c.startedAt, b.from, b.to)).length,
        })),
      },
      autonomous: db.subscription.features.aiTelecallingEnabled
        ? {
            initiated: ai.length,
            connected: aiDone.length,
            completed: aiDone.length,
            qualified: ai.filter((c) => c.outcome === "qualified" || c.outcome === "site_visit_booked").length,
            campaigns: db.campaigns
              .filter((c) => c.callsMade > 0)
              .map((c) => ({ name: c.name, calls: c.callsMade, connected: c.connected, qualified: c.qualified })),
            series: bs.map((b) => {
              const inB = ai.filter((c) => inWindow(c.startedAt, b.from, b.to));
              return {
                date: b.label,
                initiated: inB.length,
                connected: inB.filter((c) => c.status === "completed").length,
                qualified: inB.filter((c) => c.outcome === "qualified" || c.outcome === "site_visit_booked").length,
              };
            }),
          }
        : null,
    };
  },

  async navCounts(): Promise<NavCounts> {
    await delay(100);
    const db = syncLiveCalls();
    const today = todayISO();
    return {
      overdueFollowUps: db.followUps.filter((f) => f.status === "pending" && f.date < today).length,
      pendingApprovals: db.calls.reduce((s, c) => s + (c.extraction?.filter((f) => f.status === "pending").length ?? 0), 0),
      unreadNotifications: db.notifications.filter((n) => !n.read).length,
    };
  },
};
