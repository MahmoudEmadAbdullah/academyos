import { Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { EMPTY_INTERNAL_SCOPE, loadInternalScope, notIn } from 'src/shared/utils/internal-scope.util';
import {
  OVERVIEW_TIMEZONE,
  fillSeries,
  resolveOverviewRange,
  startOfCairoDay,
  sum,
} from '../utils/overview-range.util';
import { AdminScope, SubscriptionStatus, TopUpStatus } from '@academyos/enums';

export type OverviewUnit = 'count' | 'money';

export interface OverviewMetric {
  key: string;
  unit: OverviewUnit;
  total: number;
  previous: number;
  series: number[];
}

export interface OverviewPlanShare {
  key: string;
  name: { ar: string; en: string };
  count: number;
}

export interface AdminOverview {
  days: string[];
  metrics: OverviewMetric[];
  plans: OverviewPlanShare[] | null;
  internalPlatforms: number;
  internalUsers: number;
}

interface MetricSource {
  key: string;
  unit: OverviewUnit;
  scope: AdminScope;
  collection: string;
  dateField: string;
  match?: Record<string, unknown>;
  sumField?: string;
  platformField?: string;
  userField?: string;
}

const METRICS: MetricSource[] = [
  { key: 'users', unit: 'count', scope: AdminScope.USERS_READ, collection: 'users', dateField: 'createdAt', match: { deleted: { $ne: true } }, userField: '_id' },
  { key: 'platforms', unit: 'count', scope: AdminScope.PLATFORMS_READ, collection: 'platforms', dateField: 'createdAt', match: { deleted: { $ne: true } }, platformField: '_id' },
  { key: 'students', unit: 'count', scope: AdminScope.PLATFORMS_READ, collection: 'platformaccounts', dateField: 'createdAt', match: { deleted: { $ne: true } }, platformField: 'platform' },
  {
    key: 'subscriptions',
    unit: 'count',
    scope: AdminScope.BILLING_READ,
    collection: 'subscriptions',
    dateField: 'createdAt',
    match: { period: { $ne: null } },
    platformField: 'platform',
  },
  {
    key: 'topUps',
    unit: 'money',
    scope: AdminScope.BILLING_READ,
    collection: 'topuprequests',
    dateField: 'reviewedAt',
    match: { status: TopUpStatus.APPROVED },
    sumField: 'approvedMinor',
    platformField: 'intent.platform',
    userField: 'user',
  },
];

@Injectable()
export class GetAdminOverviewService {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  async execute(input: {
    from?: string | null;
    to?: string | null;
    includeInternal?: boolean | null;
    scopes: AdminScope[];
    isSuperAdmin: boolean;
  }): Promise<AdminOverview> {
    const { days, previousDays } = resolveOverviewRange(input.from, input.to, new Date());
    const held = new Set(input.scopes);
    const allowed = (scope: AdminScope) => input.isSuperAdmin || held.has(scope);

    const internal = await loadInternalScope(this.connection);
    const excluded = input.includeInternal ? EMPTY_INTERNAL_SCOPE : internal;
    const withoutInternal = (metric: Pick<MetricSource, 'platformField' | 'userField'>) => ({
      ...notIn(metric.platformField, excluded.platforms),
      ...notIn(metric.userField, excluded.users),
    });

    const start = startOfCairoDay(previousDays[0]);
    const end = new Date(startOfCairoDay(days[days.length - 1]).getTime() + 24 * 60 * 60 * 1000 + 60 * 60 * 1000);

    const metrics = await Promise.all(
      METRICS.filter((metric) => allowed(metric.scope)).map(async (metric): Promise<OverviewMetric> => {
        const rows = await this.connection
          .collection(metric.collection)
          .aggregate<{ _id: string; value: number }>([
            { $match: { ...metric.match, ...withoutInternal(metric), [metric.dateField]: { $gte: start, $lt: end } } },
            {
              $group: {
                _id: { $dateToString: { format: '%Y-%m-%d', date: `$${metric.dateField}`, timezone: OVERVIEW_TIMEZONE } },
                value: metric.sumField ? { $sum: { $ifNull: [`$${metric.sumField}`, 0] } } : { $sum: 1 },
              },
            },
          ])
          .toArray();

        const series = fillSeries(days, rows);
        return { key: metric.key, unit: metric.unit, total: sum(series), previous: sum(fillSeries(previousDays, rows)), series };
      }),
    );

    return {
      days,
      metrics,
      plans: allowed(AdminScope.BILLING_READ) ? await this.planShares(withoutInternal({ platformField: 'platform' })) : null,
      internalPlatforms: internal.platforms.length,
      internalUsers: internal.users.length,
    };
  }

  private async planShares(scope: Record<string, unknown>): Promise<OverviewPlanShare[]> {
    const rows = await this.connection
      .collection('subscriptions')
      .aggregate<{ _id: string; name: { ar: string; en: string }; count: number }>([
        { $match: { ...scope, status: { $in: [SubscriptionStatus.TRIALING, SubscriptionStatus.ACTIVE] }, endsAt: { $gt: new Date() } } },
        { $group: { _id: '$planSnapshot.key', name: { $last: '$planSnapshot.name' }, count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ])
      .toArray();

    return rows.map((row) => ({ key: String(row._id), name: row.name ?? { ar: String(row._id), en: String(row._id) }, count: row.count }));
  }
}
