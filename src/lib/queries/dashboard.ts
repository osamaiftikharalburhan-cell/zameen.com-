import "server-only";

import { lastPakistanDays, pakistanDay, pakistanDayStart } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

export type DailyPoint = { day: string; value: number };

export type AgentOverview = {
  listings: { total: number; live: number; pending: number; rejected: number; sold: number };
  totalViews: number;
  inquiries: { total: number; new: number; last30: number };
  views30: number;
  series: {
    inquiries: DailyPoint[];
    listings: DailyPoint[];
    views: DailyPoint[];
  };
};

const DAYS = 30;

function toSeries(days: string[], counts: Map<string, number>): DailyPoint[] {
  return days.map((day) => ({ day, value: counts.get(day) ?? 0 }));
}

function countByDay(dates: Date[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const date of dates) {
    const day = pakistanDay(date);
    counts.set(day, (counts.get(day) ?? 0) + 1);
  }
  return counts;
}

/** Numbers and 30-day charts for the signed-in agent's own listings only. */
export async function getAgentOverview(ownerId: string): Promise<AgentOverview> {
  const days = lastPakistanDays(DAYS);
  const firstDay = days[0] ?? pakistanDay(new Date());
  const since = pakistanDayStart(firstDay);
  const ownInquiries = { property: { ownerId } };

  const [byStatus, viewsSum, inquiryTotal, inquiryNew, recentInquiries, recentListings, dailyViews] =
    await Promise.all([
      prisma.property.groupBy({ by: ["status"], where: { ownerId }, _count: { _all: true } }),
      prisma.property.aggregate({ where: { ownerId }, _sum: { views: true } }),
      prisma.inquiry.count({ where: ownInquiries }),
      prisma.inquiry.count({ where: { ...ownInquiries, status: "NEW" } }),
      prisma.inquiry.findMany({ where: { ...ownInquiries, createdAt: { gte: since } }, select: { createdAt: true } }),
      prisma.property.findMany({ where: { ownerId, createdAt: { gte: since } }, select: { createdAt: true } }),
      prisma.propertyViewDaily.groupBy({
        by: ["day"],
        where: { property: { ownerId }, day: { gte: new Date(`${firstDay}T00:00:00Z`) } },
        _sum: { count: true },
      }),
    ]);

  const status = (s: string) => byStatus.find((row) => row.status === s)?._count._all ?? 0;
  const viewCounts = new Map(dailyViews.map((row) => [row.day.toISOString().slice(0, 10), row._sum.count ?? 0]));
  const views = toSeries(days, viewCounts);

  return {
    listings: {
      total: byStatus.reduce((sum, row) => sum + row._count._all, 0),
      live: status("APPROVED"),
      pending: status("PENDING"),
      rejected: status("REJECTED"),
      sold: status("SOLD"),
    },
    totalViews: viewsSum._sum.views ?? 0,
    inquiries: { total: inquiryTotal, new: inquiryNew, last30: recentInquiries.length },
    views30: views.reduce((sum, p) => sum + p.value, 0),
    series: {
      inquiries: toSeries(days, countByDay(recentInquiries.map((i) => i.createdAt))),
      listings: toSeries(days, countByDay(recentListings.map((l) => l.createdAt))),
      views,
    },
  };
}
