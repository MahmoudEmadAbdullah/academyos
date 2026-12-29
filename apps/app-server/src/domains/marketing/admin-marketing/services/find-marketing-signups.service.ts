import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, PipelineStage, Types } from 'mongoose';
import { MARKETING_LOG_PAGE_MAX } from 'src/shared/constants';
import { CampaignLink, CampaignLinkDocument } from '../../marketing/schemas/campaign-link.schema';
import { MarketingCampaign, MarketingCampaignDocument } from '../../marketing/schemas/marketing-campaign.schema';
import { MarketingItem, MarketingItemDocument } from '../../marketing/schemas/marketing-item.schema';
import { SignupAttribution, SignupAttributionDocument } from '../../marketing/schemas/signup-attribution.schema';
import { objectId } from '../utils/marketing-input.util';
import { FindMarketingReportService, type ReportQuery } from './find-marketing-report.service';
import { MarketingFunnelService } from './marketing-funnel.service';

export interface SignupsQuery extends ReportQuery {
  campaign?: string | null;
  link?: string | null;
  source?: string | null;
  heardFrom?: string | null;
  segment?: string | null;
  tracked?: boolean | null;
  paid?: boolean | null;
  page?: number | null;
  limit?: number | null;
}

export interface MarketingRef {
  _id: Types.ObjectId;
  name: string;
  code: string;
}

export interface SignupRefs {
  campaign: MarketingRef | null;
  firstCampaign: MarketingRef | null;
  link: MarketingRef | null;
  content: MarketingRef | null;
  audience: MarketingRef | null;
}

export interface SignupRow {
  attribution: SignupAttribution & { _id: Types.ObjectId };
  refs: SignupRefs;
  user: { _id: Types.ObjectId; fullname?: string; email?: string | null; phone?: string | null } | null;
  platforms: number;
  firstPaidAt: Date | null;
  cashMinor: number;
}

@Injectable()
export class FindMarketingSignupsService {
  constructor(
    @InjectModel(SignupAttribution.name) private readonly model: Model<SignupAttributionDocument>,
    @InjectModel(MarketingCampaign.name) private readonly campaignModel: Model<MarketingCampaignDocument>,
    @InjectModel(CampaignLink.name) private readonly linkModel: Model<CampaignLinkDocument>,
    @InjectModel(MarketingItem.name) private readonly itemModel: Model<MarketingItemDocument>,
    private readonly report: FindMarketingReportService,
    private readonly funnel: MarketingFunnelService,
  ) {}

  async execute(query: SignupsQuery, now = new Date()) {
    const settings = this.report.settings(query, now);
    const excluded = await this.funnel.excluded(settings.includeInternal);
    const tag = settings.model === 'first' ? 'first' : 'last';
    const match: FilterQuery<SignupAttributionDocument> = { registeredAt: { $gte: settings.start, $lt: settings.end } };
    if (excluded.users) {
      match.internal = { $ne: true };
      if (excluded.users.length) match.user = { $nin: excluded.users };
    }
    if (query.campaign?.startsWith('tag:')) {
      match[settings.model === 'first' ? 'firstCampaign' : 'campaign'] = null;
      match[`${tag}.campaign`] = query.campaign.slice(4);
    } else if (query.campaign === 'none') {
      match[settings.model === 'first' ? 'firstCampaign' : 'campaign'] = null;
      match[`${tag}.campaign`] = null;
    } else if (objectId(query.campaign)) match[settings.model === 'first' ? 'firstCampaign' : 'campaign'] = objectId(query.campaign);
    if (objectId(query.link)) match.link = objectId(query.link);
    if (query.source) match[`${tag}.source`] = query.source === 'none' ? null : query.source;
    if (query.heardFrom) match.heardFrom = query.heardFrom === 'none' ? null : query.heardFrom;
    if (query.segment) match.segment = query.segment === 'none' ? null : query.segment;
    if (query.tracked != null && !query.source) match[`${tag}.source`] = query.tracked ? { $ne: null } : null;

    const limit = Math.min(Math.max(Number(query.limit) || 25, 1), MARKETING_LOG_PAGE_MAX);
    const page = Math.max(Number(query.page) || 1, 1);

    const pipeline: PipelineStage[] = [
      { $match: match },
      {
        $lookup: {
          from: 'marketing_conversions',
          let: { user: '$user' },
          pipeline: [{ $match: { $expr: { $eq: ['$user', '$$user'] }, reversedAt: null } }, { $project: { at: 1, cashMinor: 1 } }],
          as: 'conversions',
        },
      },
      ...(query.paid != null ? [{ $match: query.paid ? { 'conversions.0': { $exists: true } } : { conversions: { $size: 0 } } } as PipelineStage] : []),
      { $sort: { registeredAt: -1, _id: -1 } },
      {
        $facet: {
          total: [{ $count: 'n' }],
          rows: [
            { $skip: (page - 1) * limit },
            { $limit: limit },
            { $lookup: { from: 'users', localField: 'user', foreignField: '_id', as: 'account', pipeline: [{ $project: { fullname: 1, email: 1, phone: 1 } }] } },
            { $lookup: { from: 'platforms', localField: 'user', foreignField: 'owner', as: 'owned', pipeline: [{ $match: { deleted: { $ne: true } } }, { $project: { _id: 1 } }] } },
            {
              $addFields: {
                account: { $first: '$account' },
                platformsCount: { $size: '$owned' },
                firstPaidAt: { $min: '$conversions.at' },
                cashMinor: { $sum: '$conversions.cashMinor' },
              },
            },
            { $project: { owned: 0, conversions: 0 } },
          ],
        },
      },
    ];

    type Raw = SignupAttribution & {
      _id: Types.ObjectId;
      account?: SignupRow['user'];
      platformsCount: number;
      firstPaidAt: Date | null;
      cashMinor: number;
    };
    const [result] = await this.model.aggregate<{ total: { n: number }[]; rows: Raw[] }>(pipeline);
    const raw = result?.rows ?? [];
    const refs = await this.refs(raw);
    const rows: SignupRow[] = raw.map(({ account, platformsCount, firstPaidAt, cashMinor, ...attribution }) => ({
      attribution,
      refs: refs(attribution),
      user: account ?? null,
      platforms: platformsCount,
      firstPaidAt: firstPaidAt ?? null,
      cashMinor: cashMinor ?? 0,
    }));
    return { total: result?.total?.[0]?.n ?? 0, page, limit, rows, settings };
  }

  async ofUser(userId: string): Promise<SignupRow | null> {
    const user = objectId(userId);
    if (!user) return null;
    const [row] = await this.model.aggregate<SignupAttribution & { _id: Types.ObjectId; account?: SignupRow['user']; platformsCount: number; firstPaidAt: Date | null; cashMinor: number }>([
      { $match: { user } },
      { $limit: 1 },
      { $lookup: { from: 'users', localField: 'user', foreignField: '_id', as: 'account', pipeline: [{ $project: { fullname: 1, email: 1, phone: 1 } }] } },
      { $lookup: { from: 'platforms', localField: 'user', foreignField: 'owner', as: 'owned', pipeline: [{ $match: { deleted: { $ne: true } } }, { $project: { _id: 1 } }] } },
      {
        $lookup: {
          from: 'marketing_conversions',
          localField: 'user',
          foreignField: 'user',
          as: 'conversions',
          pipeline: [{ $match: { reversedAt: null } }, { $project: { at: 1, cashMinor: 1 } }],
        },
      },
      {
        $addFields: {
          account: { $first: '$account' },
          platformsCount: { $size: '$owned' },
          firstPaidAt: { $min: '$conversions.at' },
          cashMinor: { $sum: '$conversions.cashMinor' },
        },
      },
      { $project: { owned: 0, conversions: 0 } },
    ]);
    if (!row) return null;
    const { account, platformsCount, firstPaidAt, cashMinor, ...attribution } = row;
    const refs = await this.refs([attribution]);
    return {
      attribution,
      refs: refs(attribution),
      user: account ?? null,
      platforms: platformsCount,
      firstPaidAt: firstPaidAt ?? null,
      cashMinor: cashMinor ?? 0,
    };
  }

  private async refs(rows: Pick<SignupAttribution, 'campaign' | 'firstCampaign' | 'link' | 'content' | 'audience'>[]) {
    const ids = (pick: (row: (typeof rows)[number]) => Types.ObjectId | null) => [...new Set(rows.map(pick).filter(Boolean).map(String))].map((id) => new Types.ObjectId(id));
    const campaignIds = [...ids((row) => row.campaign), ...ids((row) => row.firstCampaign)];
    const [campaigns, links, items] = await Promise.all([
      campaignIds.length ? this.campaignModel.find({ _id: { $in: campaignIds } }).select('name code').lean() : [],
      this.linkModel.find({ _id: { $in: ids((row) => row.link) } }).select('slug title').lean(),
      this.itemModel.find({ _id: { $in: [...ids((row) => row.content), ...ids((row) => row.audience)] } }).select('name code').lean(),
    ]);
    const byId = new Map<string, MarketingRef>();
    for (const row of campaigns) byId.set(String(row._id), { _id: row._id, name: row.name, code: row.code });
    for (const row of items) byId.set(String(row._id), { _id: row._id, name: row.name, code: row.code });
    for (const row of links) byId.set(String(row._id), { _id: row._id, name: row.title || row.slug, code: row.slug });
    const ref = (id: Types.ObjectId | null) => (id ? (byId.get(String(id)) ?? null) : null);
    return (row: (typeof rows)[number]): SignupRefs => ({
      campaign: ref(row.campaign),
      firstCampaign: ref(row.firstCampaign),
      link: ref(row.link),
      content: ref(row.content),
      audience: ref(row.audience),
    });
  }
}
