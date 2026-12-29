import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformDailyStats, PlatformDailyStatsDocument } from '../schemas/platform-daily-stats.schema';
import { pastDayKeys } from '../utils/day-key.util';
import { periodLength } from '../utils/period-range.util';
import { decodeSourceKey } from '../utils/source-key.util';
import { VISIT_DIMENSIONS } from '@academyos/constants';
import { AnalyticsPeriod } from '@academyos/enums';

export interface AnalyticsDay {
  day: string;
  counts: Record<string, number>;
  revenueMinor: number;
}

export interface AnalyticsTotals {
  counts: Record<string, number>;
  revenueMinor: number;
}

export interface PlatformAnalytics {
  period: AnalyticsPeriod;
  from: string;
  to: string;
  currency: string | null;
  totals: AnalyticsTotals;
  previous: AnalyticsTotals;
  days: AnalyticsDay[];
  sources: Array<{ source: string; count: number }>;
  breakdowns: Array<{ dimension: string; rows: Array<{ key: string; count: number }> }>;
}

@Injectable()
export class GetPlatformAnalyticsPeriodService {
  constructor(
    @InjectModel(PlatformDailyStats.name) private readonly model: Model<PlatformDailyStatsDocument>,
  ) {}

  async execute(platformId: string, period: AnalyticsPeriod, now: Date = new Date()): Promise<PlatformAnalytics> {
    const length = periodLength(period, now);
    const keys = pastDayKeys(length * 2, now);
    const current = keys.slice(0, length);
    const before = new Set(keys.slice(length));

    const rows = await this.model
      .find({ platform: new Types.ObjectId(platformId), day: { $in: keys } })
      .select('day counts revenueMinor currency sources breakdowns')
      .lean();

    const byDay = new Map(rows.map((row) => [row.day, row]));
    const days: AnalyticsDay[] = current
      .map((day) => ({
        day,
        counts: byDay.get(day)?.counts ?? {},
        revenueMinor: byDay.get(day)?.revenueMinor ?? 0,
      }))
      .reverse();

    return {
      period,
      from: current[current.length - 1],
      to: current[0],
      currency: rows.sort((a, b) => b.day.localeCompare(a.day)).find((row) => row.currency)?.currency ?? null,
      totals: sum(days),
      previous: sum(rows.filter((row) => before.has(row.day))),
      days,
      sources: sumSources(rows.filter((row) => !before.has(row.day))),
      breakdowns: VISIT_DIMENSIONS.map((dimension) => ({
        dimension,
        rows: sumSources(
          rows.filter((row) => !before.has(row.day)).map((row) => ({ sources: row.breakdowns?.[dimension] })),
        )
          .slice(0, 10)
          .map(({ source, count }) => ({ key: source, count })),
      })),
    };
  }
}

const sumSources = (rows: Array<{ sources?: Record<string, number> }>) => {
  const totals = new Map<string, number>();
  for (const row of rows) {
    for (const [key, count] of Object.entries(row.sources ?? {})) {
      totals.set(key, (totals.get(key) ?? 0) + count);
    }
  }
  return [...totals]
    .map(([key, count]) => ({ source: decodeSourceKey(key), count }))
    .sort((a, b) => b.count - a.count);
};

const sum = (rows: Array<{ counts?: Record<string, number>; revenueMinor?: number }>): AnalyticsTotals => {
  const totals: AnalyticsTotals = { counts: {}, revenueMinor: 0 };
  for (const row of rows) {
    totals.revenueMinor += row.revenueMinor ?? 0;
    for (const [type, count] of Object.entries(row.counts ?? {})) {
      totals.counts[type] = (totals.counts[type] ?? 0) + count;
    }
  }
  return totals;
};
