import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { cairoRangeFilter } from 'src/shared/utils/cairo-day.util';
import { loadInternalScope } from 'src/shared/utils/internal-scope.util';
import { User, UserDocument } from '../../users/schemas/user.schema';

export const ATTRIBUTION_PARAMS = ['source', 'medium', 'campaign'] as const;
export type AttributionParam = (typeof ATTRIBUTION_PARAMS)[number];

const TOP_VALUES = 20;
const TOP_FLOWS = 40;

export interface AttributionValue {
  value: string;
  count: number;
}

export interface UserAttribution {
  total: number;
  attributed: number;
  registerSources: AttributionValue[];
  params: { key: AttributionParam; tagged: number; distinct: number; values: AttributionValue[] }[];
  flows: { source: string | null; medium: string | null; campaign: string | null; count: number }[];
  internalPlatforms: number;
  internalUsers: number;
}

@Injectable()
export class SummarizeUserAttributionService {
  constructor(@InjectModel(User.name) private readonly model: Model<UserDocument>) {}

  async execute(input: { from?: string | null; to?: string | null; includeInternal?: boolean | null }): Promise<UserAttribution> {
    const internal = await loadInternalScope(this.model.db);
    const match: FilterQuery<UserDocument> = { deleted: { $ne: true } };
    if (!input.includeInternal) match.internal = { $ne: true };
    const created = cairoRangeFilter(input.from, input.to);
    if (created) match.createdAt = created;

    const tagged = (field: string) => ({ [field]: { $type: 'string', $ne: '' } });
    const byValue = (field: string, limit: number) => [
      { $match: tagged(field) },
      { $group: { _id: `$${field}`, count: { $sum: 1 } } },
      { $sort: { count: -1 as const, _id: 1 as const } },
      { $limit: limit },
    ];
    const summary = (field: string) => [
      { $match: tagged(field) },
      { $group: { _id: `$${field}`, count: { $sum: 1 } } },
      { $group: { _id: null, tagged: { $sum: '$count' }, distinct: { $sum: 1 } } },
    ];

    type Grouped = { _id: string; count: number };
    type Summary = { tagged: number; distinct: number };
    const [result] = await this.model.aggregate<
      { total: { n: number }[]; registerSources: Grouped[]; flows: { _id: { s?: string; m?: string; c?: string }; count: number }[] } & Record<
        string,
        Grouped[] | Summary[]
      >
    >([
      { $match: match },
      {
        $facet: {
          total: [{ $count: 'n' }],
          registerSources: byValue('register_source', 10),
          ...Object.fromEntries(
            ATTRIBUTION_PARAMS.flatMap((key) => [
              [`${key}Values`, byValue(`utm.utm_${key}`, TOP_VALUES)],
              [`${key}Summary`, summary(`utm.utm_${key}`)],
            ]),
          ),
          flows: [
            { $match: { $or: ATTRIBUTION_PARAMS.map((key) => tagged(`utm.utm_${key}`)) } },
            { $group: { _id: { s: '$utm.utm_source', m: '$utm.utm_medium', c: '$utm.utm_campaign' }, count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: TOP_FLOWS },
          ],
        },
      },
    ]);

    const values = (rows: unknown): AttributionValue[] => ((rows as Grouped[]) ?? []).map((row) => ({ value: String(row._id), count: row.count }));
    const params = ATTRIBUTION_PARAMS.map((key) => {
      const [stats] = (result?.[`${key}Summary`] as Summary[]) ?? [];
      return { key, tagged: stats?.tagged ?? 0, distinct: stats?.distinct ?? 0, values: values(result?.[`${key}Values`]) };
    });

    return {
      total: result?.total[0]?.n ?? 0,
      attributed: params[0].tagged,
      registerSources: values(result?.registerSources),
      params,
      flows: (result?.flows ?? []).map((row) => ({
        source: row._id.s || null,
        medium: row._id.m || null,
        campaign: row._id.c || null,
        count: row.count,
      })),
      internalPlatforms: internal.platforms.length,
      internalUsers: internal.users.length,
    };
  }
}
