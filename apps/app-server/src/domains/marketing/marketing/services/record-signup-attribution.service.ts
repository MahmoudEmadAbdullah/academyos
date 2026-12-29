import { Injectable, Logger } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { MARKETING_CLICK_MAX_AGE_MS } from 'src/shared/constants';
import { CampaignLink, CampaignLinkDocument } from '../schemas/campaign-link.schema';
import { LinkClick, LinkClickDocument } from '../schemas/link-click.schema';
import { MarketingCampaign, MarketingCampaignDocument } from '../schemas/marketing-campaign.schema';
import { MarketingItem, MarketingItemDocument } from '../schemas/marketing-item.schema';
import { SignupAttribution, SignupAttributionDocument } from '../schemas/signup-attribution.schema';
import { normalizeAttribution, normalizeTag, type CampaignTag, type RawAttribution } from '../utils/attribution.util';

export interface RecordSignupAttributionInput {
  userId: string;
  method: string;
  client: string | null;
  attribution: RawAttribution | null | undefined;
  legacyUtm?: Record<string, unknown> | null;
  referral?: string | null;
}

@Injectable()
export class RecordSignupAttributionService {
  private readonly logger = new Logger(RecordSignupAttributionService.name);

  constructor(
    @InjectModel(SignupAttribution.name) private readonly model: Model<SignupAttributionDocument>,
    @InjectModel(LinkClick.name) private readonly clickModel: Model<LinkClickDocument>,
    @InjectModel(CampaignLink.name) private readonly linkModel: Model<CampaignLinkDocument>,
    @InjectModel(MarketingCampaign.name) private readonly campaignModel: Model<MarketingCampaignDocument>,
    @InjectModel(MarketingItem.name) private readonly itemModel: Model<MarketingItemDocument>,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  async execute(input: RecordSignupAttributionInput): Promise<void> {
    try {
      await this.record(input);
    } catch (error) {
      if ((error as { code?: number }).code === 11000) return;
      this.logger.warn(`إسناد التسجيل ماتسجّلش (${input.userId}): ${(error as Error).message}`);
    }
  }

  private async record(input: RecordSignupAttributionInput): Promise<void> {
    if (!Types.ObjectId.isValid(input.userId)) return;
    const user = new Types.ObjectId(input.userId);
    const data = normalizeAttribution(input.attribution);
    const now = new Date();

    let last = data.last ?? normalizeTag(input.legacyUtm);
    let link: (CampaignLink & { _id: Types.ObjectId }) | null = null;
    let click: Types.ObjectId | null = null;

    if (data.click) {
      const row = await this.clickModel.findById(data.click).select('link at bot').lean();
      const fresh = row && !row.bot && now.getTime() - row.at.getTime() <= MARKETING_CLICK_MAX_AGE_MS;
      const newer = fresh && (!data.lastAt || !last || row.at.getTime() >= data.lastAt.getTime() - 60_000);
      if (newer && !(await this.model.exists({ click: row._id }))) {
        link = await this.linkModel.findById(row.link).lean();
        if (link) click = row._id;
      }
    }

    let campaign: Types.ObjectId | null = null;
    let content: Types.ObjectId | null = null;
    let audience: Types.ObjectId | null = null;
    if (link) {
      const tag = await this.linkTag(link);
      last = tag;
      campaign = link.campaign;
      content = link.content;
      audience = link.audience;
    } else if (last) {
      campaign = await this.campaignByCode(last.campaign);
      [content, audience] = await Promise.all([this.itemByCode('content', last.content), this.itemByCode('audience', last.term)]);
    }

    const first = data.first;
    const firstCampaign = first ? await this.campaignByCode(first.campaign) : null;

    const account = await this.connection
      .collection('users')
      .findOne({ _id: user }, { projection: { internal: 1, createdAt: 1 } });

    await this.model.create({
      user,
      registeredAt: (account?.createdAt as Date | undefined) ?? now,
      method: input.method,
      client: input.client === 'web' || input.client === 'mobile' ? input.client : 'unknown',
      last,
      first,
      raw: data.raw,
      campaign,
      firstCampaign,
      link: link?._id ?? null,
      click,
      content,
      audience,
      landing: data.landing,
      page: data.page,
      referrerHost: data.referrerHost,
      adIds: data.adIds,
      heardFrom: data.heardFrom,
      segment: data.segment,
      students: data.students,
      subject: data.subject,
      referral: typeof input.referral === 'string' ? input.referral.slice(0, 40) : null,
      internal: account?.internal === true,
    });
  }

  private async linkTag(link: CampaignLink): Promise<CampaignTag> {
    const [campaign, items] = await Promise.all([
      this.campaignModel.findById(link.campaign).select('code').lean(),
      this.itemModel
        .find({ _id: { $in: [link.content, link.audience].filter(Boolean) } })
        .select('code')
        .lean(),
    ]);
    const code = (id: Types.ObjectId | null) => (id ? (items.find((item) => item._id.equals(id))?.code ?? null) : null);
    return { source: link.source, medium: link.medium, campaign: campaign?.code ?? null, content: code(link.content), term: code(link.audience) };
  }

  private async campaignByCode(code: string | null): Promise<Types.ObjectId | null> {
    if (!code) return null;
    return (await this.campaignModel.findOne({ code }).select('_id').lean())?._id ?? null;
  }

  private async itemByCode(shelf: 'content' | 'audience', code: string | null): Promise<Types.ObjectId | null> {
    if (!code) return null;
    return (await this.itemModel.findOne({ shelf, code }).select('_id').lean())?._id ?? null;
  }
}
