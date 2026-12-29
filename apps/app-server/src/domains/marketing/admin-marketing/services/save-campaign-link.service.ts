import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { randomInt } from 'crypto';
import { Model, Types } from 'mongoose';
import { MARKETING_CODE_ALPHABET, MARKETING_MEDIUMS, MARKETING_NAME_MAX, MARKETING_NOTE_MAX, MARKETING_SLUG_RANDOM_LENGTH, MARKETING_SOURCES } from 'src/shared/constants';
import { CampaignLink, CampaignLinkDocument } from '../../marketing/schemas/campaign-link.schema';
import { MarketingCampaign, MarketingCampaignDocument } from '../../marketing/schemas/marketing-campaign.schema';
import { MarketingItem, MarketingItemDocument } from '../../marketing/schemas/marketing-item.schema';
import { allowedDestination, marketingLinkHosts } from '../../marketing/utils/marketing-code.util';
import { diff, objectId, optionalText, tagsOf } from '../utils/marketing-input.util';
import {
  MARKETING_LINK_STATUSES,
  MARKETING_SLUG_PATTERN,
  MarketingLinkStatus,
  MarketingShelf,
} from '@academyos/constants';
import { MarketingErrorCode } from '@academyos/enums';

export interface CreateLinkInput {
  campaign: string;
  source: string;
  medium: string;
  content?: string | null;
  audience?: string | null;
  destination: string;
  slug?: string | null;
  title?: string | null;
  expiresAt?: Date | null;
  tags?: string[] | null;
  note?: string | null;
}

export interface UpdateLinkInput {
  title?: string | null;
  destination?: string | null;
  status?: MarketingLinkStatus | null;
  expiresAt?: Date | null;
  tags?: string[] | null;
  note?: string | null;
}

const RESERVED_SLUGS = new Set(['admin', 'api', 'login', 'register', 'academyos', 'academyos', 'support', 'help', 'pricing', 'go']);

@Injectable()
export class SaveCampaignLinkService {
  constructor(
    @InjectModel(CampaignLink.name) private readonly model: Model<CampaignLinkDocument>,
    @InjectModel(MarketingCampaign.name) private readonly campaignModel: Model<MarketingCampaignDocument>,
    @InjectModel(MarketingItem.name) private readonly itemModel: Model<MarketingItemDocument>,
  ) {}

  async create(input: CreateLinkInput, by: string) {
    const campaignId = objectId(input.campaign);
    const campaign = campaignId ? await this.campaignModel.findById(campaignId).select('status').lean() : null;
    if (!campaign) throw new NotFoundException({ code: MarketingErrorCode.CAMPAIGN_NOT_FOUND, message: 'الحملة غير موجودة' });
    if (campaign.status !== 'active') {
      throw new ConflictException({ code: MarketingErrorCode.CAMPAIGN_CLOSED, message: 'الحملة منتهية أو مؤرشفة ولا تقبل روابط جديدة' });
    }
    if (!(MARKETING_SOURCES as readonly string[]).includes(input.source) || !(MARKETING_MEDIUMS as readonly string[]).includes(input.medium)) {
      throw new BadRequestException({ code: MarketingErrorCode.INVALID, message: 'يُرجى اختيار المصدر والوسيط من القائمة' });
    }
    const [content, audience] = await Promise.all([this.item('content', input.content), this.item('audience', input.audience)]);
    const destination = this.destination(input.destination);

    const fields = {
      campaign: campaign._id,
      source: input.source,
      medium: input.medium,
      content,
      audience,
      destination,
      title: optionalText(input.title, MARKETING_NAME_MAX),
      expiresAt: this.expiry(input.expiresAt),
      tags: tagsOf(input.tags),
      note: optionalText(input.note, MARKETING_NOTE_MAX),
      status: 'active' as const,
      createdBy: objectId(by),
    };

    const custom = optionalText(input.slug, 40)?.toLowerCase() ?? null;
    if (custom && (!MARKETING_SLUG_PATTERN.test(custom) || RESERVED_SLUGS.has(custom))) {
      throw new BadRequestException({ code: MarketingErrorCode.INVALID, message: 'المسار يقبل حروفًا إنجليزية صغيرة وأرقامًا وشرطات فقط (من 3 إلى 40 حرفًا)' });
    }
    for (let attempt = 0; attempt < 6; attempt++) {
      try {
        return (await this.model.create({ ...fields, slug: custom ?? randomSlug() })).toObject();
      } catch (error) {
        if ((error as { code?: number }).code !== 11000) throw error;
        if (custom) throw new ConflictException({ code: MarketingErrorCode.SLUG_TAKEN, message: 'هذا المسار مستخدم في رابط آخر' });
      }
    }
    throw new ConflictException({ code: MarketingErrorCode.SLUG_TAKEN, message: 'تعذّر توليد مسار فريد. يُرجى إعادة المحاولة.' });
  }

  async update(id: string, input: UpdateLinkInput, by: string) {
    const link = Types.ObjectId.isValid(id) ? await this.model.findById(id) : null;
    if (!link) throw new NotFoundException({ code: MarketingErrorCode.LINK_NOT_FOUND, message: 'الرابط غير موجود' });
    const fields: Partial<CampaignLink> = {};
    if (input.title !== undefined) fields.title = optionalText(input.title, MARKETING_NAME_MAX);
    if (input.destination != null) fields.destination = this.destination(input.destination);
    if (input.expiresAt !== undefined) fields.expiresAt = this.expiry(input.expiresAt, link.expiresAt);
    if (input.tags != null) fields.tags = tagsOf(input.tags);
    if (input.note !== undefined) fields.note = optionalText(input.note, MARKETING_NOTE_MAX);
    if (input.status != null) {
      if (!(MARKETING_LINK_STATUSES as readonly string[]).includes(input.status)) {
        throw new BadRequestException({ code: MarketingErrorCode.INVALID, message: 'حالة غير معروفة' });
      }
      fields.status = input.status;
    }
    const changes = diff(link.toObject(), fields, objectId(by)!);
    if (!changes.length) return link.toObject();
    link.set(fields);
    link.history.push(...changes);
    await link.save();
    return link.toObject();
  }

  async slugAvailable(slug: string): Promise<boolean> {
    const value = slug.trim().toLowerCase();
    return MARKETING_SLUG_PATTERN.test(value) && !RESERVED_SLUGS.has(value) && !(await this.model.exists({ slug: value }));
  }

  private async item(shelf: MarketingShelf, id: string | null | undefined): Promise<Types.ObjectId | null> {
    if (!id) return null;
    const item = objectId(id) ? await this.itemModel.findOne({ _id: objectId(id), shelf }).select('status').lean() : null;
    if (!item) throw new NotFoundException({ code: MarketingErrorCode.ITEM_NOT_FOUND, message: 'العنصر غير موجود' });
    if (item.status !== 'active') throw new ConflictException({ code: MarketingErrorCode.INVALID, message: 'العنصر مؤرشف ولا يمكن استخدامه في رابط جديد' });
    return item._id;
  }

  private destination(raw: string): string {
    const url = allowedDestination(String(raw ?? ''), marketingLinkHosts());
    if (!url) {
      throw new BadRequestException({ code: MarketingErrorCode.DESTINATION_NOT_ALLOWED, message: 'يجب أن تكون الوجهة صفحة على موقع أكاديمي أو إس (https)' });
    }
    for (const key of [...url.searchParams.keys()]) if (key.toLowerCase().startsWith('utm_')) url.searchParams.delete(key);
    return url.toString();
  }

  private expiry(value: Date | null | undefined, current: Date | null = null): Date | null {
    if (value == null) return null;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) throw new BadRequestException({ code: MarketingErrorCode.INVALID, message: 'التاريخ غير صحيح' });
    if (date.getTime() <= Date.now() && date.getTime() !== current?.getTime()) {
      throw new BadRequestException({ code: MarketingErrorCode.INVALID, message: 'تاريخ الانتهاء يجب أن يكون في المستقبل' });
    }
    return date;
  }
}

function randomSlug(): string {
  let slug = '';
  for (let index = 0; index < MARKETING_SLUG_RANDOM_LENGTH; index++) slug += MARKETING_CODE_ALPHABET[randomInt(MARKETING_CODE_ALPHABET.length)];
  return slug;
}
