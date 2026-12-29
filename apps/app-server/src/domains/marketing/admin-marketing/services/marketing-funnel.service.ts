import { Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, FilterQuery, Model, PipelineStage, Types } from 'mongoose';
import { CAIRO_TIMEZONE } from 'src/shared/utils/cairo-day.util';
import { SignupAttribution, SignupAttributionDocument } from '../../marketing/schemas/signup-attribution.schema';
import { LinkClick, LinkClickDocument } from '../../marketing/schemas/link-click.schema';
import { EMPTY_FUNNEL, windowMs, type FunnelCounts } from '../../marketing/utils/marketing-metrics.util';
import { AttributionModel, MarketingDimension } from '@academyos/constants';

export type DimensionKey = string | null | Record<string, unknown>;

export interface FunnelRow {
  key: DimensionKey;
  counts: FunnelCounts;
}

export interface FunnelInput {
  start: Date;
  end: Date;
  windowDays: number;
  model: AttributionModel;
  dimensions: MarketingDimension[];
  match?: FilterQuery<SignupAttributionDocument>;
  excludeUsers: Types.ObjectId[] | null;
  daily?: boolean;
  journeys?: boolean;
  now: Date;
}

export interface FunnelResult {
  total: FunnelCounts;
  daily: { day: string; signups: number; attributed: number; customers: number }[];
  rows: Partial<Record<MarketingDimension, FunnelRow[]>>;
  journeys: { first: { source: string | null; campaign: string | null }; last: { source: string | null; campaign: string | null }; signups: number; customers: number }[];
}

export const LAST_ONLY_DIMENSIONS: MarketingDimension[] = ['link', 'content', 'audience'];

@Injectable()
export class MarketingFunnelService {
  constructor(
    @InjectModel(SignupAttribution.name) private readonly model: Model<SignupAttributionDocument>,
    @InjectModel(LinkClick.name) private readonly clickModel: Model<LinkClickDocument>,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  async execute(input: FunnelInput): Promise<FunnelResult> {
    const span = windowMs(input.windowDays);
    const match: FilterQuery<SignupAttributionDocument> = {
      ...(input.match ?? {}),
      registeredAt: { $gte: input.start, $lt: input.end },
    };
    if (input.excludeUsers) {
      match.internal = { $ne: true };
      if (input.excludeUsers.length) match.user = { $nin: input.excludeUsers };
    }

    const tag = input.model === 'first' ? '$first' : '$last';
    const campaignField = input.model === 'first' ? '$firstCampaign' : '$campaign';
    const keyOf: Record<MarketingDimension, unknown> = {
      source: `${tag}.source`,
      medium: `${tag}.medium`,
      campaign: { id: campaignField, code: `${tag}.campaign` },
      content: '$content',
      audience: '$audience',
      link: '$link',
      heard_from: '$heardFrom',
      segment: '$segment',
      students: '$students',
      page: { kind: '$page.kind', slug: '$page.slug', cta: '$page.cta' },
      client: '$client',
    };

    const counts = {
      signups: { $sum: 1 },
      attributed: { $sum: { $cond: [{ $ifNull: [`${tag}.source`, false] }, 1, 0] } },
      platforms: { $sum: '$f.platform' },
      activated: { $sum: '$f.activated' },
      customers: { $sum: '$f.customer' },
      firstRevenueMinor: { $sum: '$f.firstRevenue' },
      laterRevenueMinor: { $sum: '$f.laterRevenue' },
      matured: { $sum: '$f.matured' },
    };

    const facet: Record<string, PipelineStage.FacetPipelineStage[]> = {
      total: [{ $group: { _id: null, ...counts } }],
    };
    for (const dimension of input.dimensions) {
      facet[dimension] = [{ $group: { _id: keyOf[dimension], ...counts } }, { $sort: { signups: -1, customers: -1 } }];
    }
    if (input.daily) {
      facet.daily = [
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$registeredAt', timezone: CAIRO_TIMEZONE } },
            signups: { $sum: 1 },
            attributed: counts.attributed,
            customers: counts.customers,
          },
        },
        { $sort: { _id: 1 } },
      ];
    }
    if (input.journeys) {
      facet.journeys = [
        { $match: { first: { $ne: null }, last: { $ne: null } } },
        { $match: { $expr: { $or: [{ $ne: ['$first.source', '$last.source'] }, { $ne: ['$first.campaign', '$last.campaign'] }] } } },
        {
          $group: {
            _id: { fs: '$first.source', fc: '$first.campaign', ls: '$last.source', lc: '$last.campaign' },
            signups: { $sum: 1 },
            customers: counts.customers,
          },
        },
        { $sort: { signups: -1 } },
        { $limit: 30 },
      ];
    }

    const deadline = { $add: ['$$registered', span] };
    const pipeline: PipelineStage[] = [
      { $match: match },
      {
        $lookup: {
          from: 'platforms',
          let: { user: '$user', registered: '$registeredAt' },
          pipeline: [
            { $match: { $expr: { $and: [{ $eq: ['$owner', '$$user'] }, { $lte: ['$createdAt', deadline] }] } } },
            { $project: { _id: 1 } },
          ],
          as: 'platformRows',
        },
      },
      {
        $lookup: {
          from: 'courses',
          let: { platforms: '$platformRows._id', registered: '$registeredAt' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [{ $in: ['$platform', '$$platforms'] }, { $ne: [{ $ifNull: ['$publishedAt', null] }, null] }, { $lte: ['$publishedAt', deadline] }],
                },
              },
            },
            { $limit: 1 },
            { $project: { _id: 1 } },
          ],
          as: 'activeRows',
        },
      },
      {
        $lookup: {
          from: 'marketing_conversions',
          let: { user: '$user' },
          pipeline: [{ $match: { $expr: { $eq: ['$user', '$$user'] }, reversedAt: null } }, { $project: { kind: 1, cashMinor: 1, at: 1 } }],
          as: 'conversionRows',
        },
      },
      {
        $addFields: {
          firstIn: {
            $filter: {
              input: '$conversionRows',
              as: 'row',
              cond: { $and: [{ $eq: ['$$row.kind', 'first'] }, { $lte: ['$$row.at', { $add: ['$registeredAt', span] }] }] },
            },
          },
        },
      },
      {
        $addFields: {
          f: {
            platform: { $cond: [{ $gt: [{ $size: '$platformRows' }, 0] }, 1, 0] },
            activated: { $cond: [{ $gt: [{ $size: '$activeRows' }, 0] }, 1, 0] },
            customer: { $cond: [{ $gt: [{ $size: '$firstIn' }, 0] }, 1, 0] },
            firstRevenue: { $sum: '$firstIn.cashMinor' },
            laterRevenue: { $subtract: [{ $sum: '$conversionRows.cashMinor' }, { $sum: '$firstIn.cashMinor' }] },
            matured: { $cond: [{ $lte: [{ $add: ['$registeredAt', span] }, input.now] }, 1, 0] },
          },
        },
      },
      { $project: { platformRows: 0, activeRows: 0, conversionRows: 0, firstIn: 0 } },
      { $facet: facet },
    ];

    type Grouped = { _id: DimensionKey } & Omit<FunnelCounts, 'clicks' | 'visitors'> & { attributed?: number };
    const [result] = await this.model.aggregate<Record<string, Grouped[]>>(pipeline);

    const toCounts = (row?: Grouped): FunnelCounts => ({
      ...EMPTY_FUNNEL,
      signups: row?.signups ?? 0,
      platforms: row?.platforms ?? 0,
      activated: row?.activated ?? 0,
      customers: row?.customers ?? 0,
      firstRevenueMinor: row?.firstRevenueMinor ?? 0,
      laterRevenueMinor: row?.laterRevenueMinor ?? 0,
      matured: row?.matured ?? 0,
    });

    const rows: FunnelResult['rows'] = {};
    for (const dimension of input.dimensions) {
      rows[dimension] = (result?.[dimension] ?? []).map((row) => ({ key: row._id, counts: toCounts(row) }));
    }

    type Day = { _id: string; signups: number; attributed: number; customers: number };
    type Journey = { _id: { fs: string | null; fc: string | null; ls: string | null; lc: string | null }; signups: number; customers: number };
    return {
      total: toCounts(result?.total?.[0]),
      daily: ((result?.daily ?? []) as unknown as Day[]).map((row) => ({ day: row._id, signups: row.signups, attributed: row.attributed, customers: row.customers })),
      rows,
      journeys: ((result?.journeys ?? []) as unknown as Journey[]).map((row) => ({
        first: { source: row._id.fs ?? null, campaign: row._id.fc ?? null },
        last: { source: row._id.ls ?? null, campaign: row._id.lc ?? null },
        signups: row.signups,
        customers: row.customers,
      })),
    };
  }

  async clicks(input: { start: Date; end: Date; match?: FilterQuery<LinkClickDocument>; dimensions: MarketingDimension[] }) {
    const keyOf: Partial<Record<MarketingDimension, string>> = {
      link: '$link',
      campaign: '$campaign',
      source: '$meta.source',
      medium: '$meta.medium',
      content: '$meta.content',
      audience: '$meta.audience',
    };
    const wanted = input.dimensions.filter((dimension) => keyOf[dimension]);
    const facet: Record<string, PipelineStage.FacetPipelineStage[]> = {
      total: [{ $group: { _id: null, clicks: { $sum: 1 }, visitors: { $addToSet: '$visitor' } } }, { $project: { clicks: 1, visitors: { $size: '$visitors' } } }],
    };
    for (const dimension of wanted) {
      facet[dimension] = [
        { $group: { _id: keyOf[dimension], clicks: { $sum: 1 }, visitors: { $addToSet: '$visitor' } } },
        { $project: { clicks: 1, visitors: { $size: '$visitors' } } },
      ];
    }
    const needsMeta = wanted.some((dimension) => !['link', 'campaign'].includes(dimension));
    const pipeline: PipelineStage[] = [
      { $match: { ...(input.match ?? {}), at: { $gte: input.start, $lt: input.end }, bot: false } },
      ...(needsMeta
        ? ([
            { $lookup: { from: 'marketing_links', localField: 'link', foreignField: '_id', as: 'meta', pipeline: [{ $project: { source: 1, medium: 1, content: 1, audience: 1 } }] } },
            { $set: { meta: { $first: '$meta' } } },
          ] as PipelineStage[])
        : []),
      { $facet: facet },
    ];
    type Row = { _id: DimensionKey; clicks: number; visitors: number };
    const [result] = await this.clickModel.aggregate<Record<string, Row[]>>(pipeline);
    const byKey: Partial<Record<MarketingDimension, Map<string, { clicks: number; visitors: number }>>> = {};
    for (const dimension of wanted) {
      byKey[dimension] = new Map((result?.[dimension] ?? []).map((row) => [String(row._id), { clicks: row.clicks, visitors: row.visitors }]));
    }
    return { total: { clicks: result?.total?.[0]?.clicks ?? 0, visitors: result?.total?.[0]?.visitors ?? 0 }, byKey };
  }

  async excluded(includeInternal: boolean): Promise<{ users: Types.ObjectId[] | null; internalUsers: number }> {
    const users = (await this.connection.collection('users').find({ internal: true }, { projection: { _id: 1 } }).toArray()).map(
      (row) => row._id,
    );
    return { users: includeInternal ? null : users, internalUsers: users.length };
  }
}
