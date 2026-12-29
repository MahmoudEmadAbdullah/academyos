import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { createHash, randomUUID } from 'crypto';
import { Model, Types } from 'mongoose';
import { MARKETING_AD_ID_MAX, MARKETING_CLICKS_PER_IP_DAY } from 'src/shared/constants';
import { CampaignLink, CampaignLinkDocument } from '../schemas/campaign-link.schema';
import { LinkClick, LinkClickDocument } from '../schemas/link-click.schema';
import { MarketingCampaign, MarketingCampaignDocument } from '../schemas/marketing-campaign.schema';
import { MarketingItem, MarketingItemDocument } from '../schemas/marketing-item.schema';
import { referrerHost } from '../utils/attribution.util';
import { allowedDestination, marketingLinkHosts } from '../utils/marketing-code.util';
import { readClickDevice } from '../utils/user-agent.util';
import { MARKETING_AD_ID_KEYS, MARKETING_SLUG_PATTERN } from '@academyos/constants';

export const CLICK_PARAM = 'eec';

const DAY_MS = 24 * 60 * 60 * 1000;
const VISITOR = /^[A-Za-z0-9-]{16,64}$/;

export interface FollowLinkInput {
  slug: string;
  visitor: string | null;
  ip: string | null;
  userAgent: string | null;
  referer: string | null;
  country: string | null;
  query: Record<string, unknown>;
}

export interface FollowLinkResult {
  location: string;
  clickId: string | null;
  visitor: string;
  newVisitor: boolean;
}

@Injectable()
export class FollowCampaignLinkService {
  private readonly logger = new Logger(FollowCampaignLinkService.name);

  constructor(
    @InjectModel(CampaignLink.name) private readonly linkModel: Model<CampaignLinkDocument>,
    @InjectModel(LinkClick.name) private readonly clickModel: Model<LinkClickDocument>,
    @InjectModel(MarketingCampaign.name) private readonly campaignModel: Model<MarketingCampaignDocument>,
    @InjectModel(MarketingItem.name) private readonly itemModel: Model<MarketingItemDocument>,
  ) {}

  async execute(input: FollowLinkInput): Promise<FollowLinkResult> {
    const known = input.visitor && VISITOR.test(input.visitor) ? input.visitor : null;
    const visitor = known ?? randomUUID();
    const fallback = { location: fallbackUrl(), clickId: null, visitor, newVisitor: !known };
    try {
      const slug = String(input.slug ?? '').trim().toLowerCase();
      if (!MARKETING_SLUG_PATTERN.test(slug)) return fallback;
      const link = await this.linkModel.findOne({ slug }).lean();
      if (!link) return fallback;

      const destination = allowedDestination(link.destination, marketingLinkHosts());
      if (!destination) return fallback;
      const live = link.status === 'active' && (!link.expiresAt || link.expiresAt.getTime() > Date.now());
      if (!live) return { ...fallback, location: destination.toString() };

      const [campaign, items] = await Promise.all([
        this.campaignModel.findById(link.campaign).select('code status').lean(),
        this.itemModel
          .find({ _id: { $in: [link.content, link.audience].filter(Boolean) } })
          .select('code')
          .lean(),
      ]);
      if (!campaign || campaign.status === 'archived') return { ...fallback, location: destination.toString() };
      const code = (id: Types.ObjectId | null) => (id ? (items.find((item) => item._id.equals(id))?.code ?? null) : null);

      const clickId = await this.recordClick(link, visitor, input);

      for (const [key, value] of Object.entries(input.query)) {
        if (typeof value !== 'string' || key.toLowerCase().startsWith('utm_') || key === CLICK_PARAM) continue;
        if (!destination.searchParams.has(key)) destination.searchParams.set(key, value.slice(0, 300));
      }
      const tag: [string, string | null][] = [
        ['utm_source', link.source],
        ['utm_medium', link.medium],
        ['utm_campaign', campaign.code],
        ['utm_content', code(link.content)],
        ['utm_term', code(link.audience)],
      ];
      for (const [key, value] of tag) if (value) destination.searchParams.set(key, value);
      if (clickId) destination.searchParams.set(CLICK_PARAM, clickId);

      return { location: destination.toString(), clickId, visitor, newVisitor: !known };
    } catch (error) {
      this.logger.warn(`رابط الحملة ${input.slug} وقع في التحويل: ${(error as Error).message}`);
      return fallback;
    }
  }

  private async recordClick(link: CampaignLink & { _id: Types.ObjectId }, visitor: string, input: FollowLinkInput): Promise<string | null> {
    const now = new Date();
    const device = readClickDevice(input.userAgent);
    const ipHash = input.ip ? createHash('sha256').update(`${process.env.MARKETING_IP_SALT ?? 'academyos'}:${input.ip}`).digest('hex').slice(0, 32) : null;

    let bot = device.bot;
    let botName = device.botName;
    if (!bot && ipHash && (await this.clickModel.countDocuments({ ipHash, at: { $gte: new Date(now.getTime() - DAY_MS) } })) >= MARKETING_CLICKS_PER_IP_DAY) {
      bot = true;
      botName = 'rate';
    }

    const adIds: Record<string, string> = {};
    for (const key of MARKETING_AD_ID_KEYS) {
      const value = input.query[key];
      if (typeof value === 'string' && /^[\w.\-~]{4,}$/.test(value)) adIds[key] = value.slice(0, MARKETING_AD_ID_MAX);
    }
    const country = input.country && /^[A-Za-z]{2}$/.test(input.country) ? input.country.toUpperCase() : null;

    const row = await this.clickModel.create({
      link: link._id,
      campaign: link.campaign,
      at: now,
      visitor,
      firstForVisitor: !bot && !(await this.clickModel.exists({ link: link._id, visitor, bot: false })),
      ipHash,
      country,
      device: device.device,
      os: device.os,
      inApp: device.inApp,
      referrerHost: referrerHost(input.referer),
      bot,
      botName,
      adIds,
    });
    return bot ? null : String(row._id);
  }
}

export const fallbackUrl = (): string => process.env.MARKETING_LINK_FALLBACK || process.env.LANDING_ORIGIN || 'https://academyos.example';
