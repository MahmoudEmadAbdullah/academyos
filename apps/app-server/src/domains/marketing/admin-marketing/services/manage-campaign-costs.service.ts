import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { MARKETING_COST_MAX_DAYS, MARKETING_COST_MAX_MINOR, MARKETING_NOTE_MAX } from 'src/shared/constants';
import { isDay } from 'src/shared/utils/cairo-day.util';
import { CampaignCost, CampaignCostDocument } from '../../marketing/schemas/campaign-cost.schema';
import { CampaignLink, CampaignLinkDocument } from '../../marketing/schemas/campaign-link.schema';
import { MarketingCampaign, MarketingCampaignDocument } from '../../marketing/schemas/marketing-campaign.schema';
import { dayOrdinal } from '../../marketing/utils/marketing-metrics.util';
import { objectId, optionalText } from '../utils/marketing-input.util';
import { MarketingErrorCode } from '@academyos/enums';

export interface AddCostInput {
  campaign: string;
  link?: string | null;
  from: string;
  to: string;
  amountMinor: number;
  original?: { amount: number; currency: string; rate: number } | null;
  note?: string | null;
}

@Injectable()
export class ManageCampaignCostsService {
  constructor(
    @InjectModel(CampaignCost.name) private readonly model: Model<CampaignCostDocument>,
    @InjectModel(MarketingCampaign.name) private readonly campaignModel: Model<MarketingCampaignDocument>,
    @InjectModel(CampaignLink.name) private readonly linkModel: Model<CampaignLinkDocument>,
  ) {}

  async add(input: AddCostInput, by: string) {
    const campaignId = objectId(input.campaign);
    if (!campaignId || !(await this.campaignModel.exists({ _id: campaignId }))) {
      throw new NotFoundException({ code: MarketingErrorCode.CAMPAIGN_NOT_FOUND, message: 'الحملة غير موجودة' });
    }
    let link: Types.ObjectId | null = null;
    if (input.link) {
      link = objectId(input.link);
      if (!link || !(await this.linkModel.exists({ _id: link, campaign: campaignId }))) {
        throw new NotFoundException({ code: MarketingErrorCode.LINK_NOT_FOUND, message: 'الرابط غير موجود في هذه الحملة' });
      }
    }
    if (!isDay(input.from) || !isDay(input.to) || input.to < input.from) {
      throw new BadRequestException({ code: MarketingErrorCode.INVALID, message: 'فترة الصرف غير صحيحة' });
    }
    if (dayOrdinal(input.to) - dayOrdinal(input.from) + 1 > MARKETING_COST_MAX_DAYS) {
      throw new BadRequestException({ code: MarketingErrorCode.INVALID, message: 'فترة الصرف أطول من سنة' });
    }
    const amount = Math.round(Number(input.amountMinor));
    if (!Number.isFinite(amount) || amount < 1 || amount > MARKETING_COST_MAX_MINOR) {
      throw new BadRequestException({ code: MarketingErrorCode.INVALID, message: 'المبلغ غير صحيح' });
    }
    let original: AddCostInput['original'] = null;
    if (input.original) {
      const currency = String(input.original.currency ?? '').trim().toUpperCase();
      const value = Number(input.original.amount);
      const rate = Number(input.original.rate);
      if (!/^[A-Z]{3}$/.test(currency) || !(value > 0) || !(rate > 0)) {
        throw new BadRequestException({ code: MarketingErrorCode.INVALID, message: 'بيانات العملة الأصلية غير صحيحة' });
      }
      original = { amount: value, currency, rate };
    }
    return (
      await this.model.create({
        campaign: campaignId,
        link,
        from: input.from,
        to: input.to,
        amountMinor: amount,
        original,
        note: optionalText(input.note, MARKETING_NOTE_MAX),
        createdBy: objectId(by),
      })
    ).toObject();
  }

  async void(id: string, by: string) {
    const costId = objectId(id);
    const updated = costId
      ? await this.model.findOneAndUpdate({ _id: costId, voidedAt: null }, { $set: { voidedAt: new Date(), voidedBy: objectId(by) } }, { new: true }).lean()
      : null;
    if (updated) return updated;
    if (costId && (await this.model.exists({ _id: costId }))) throw new ConflictException({ code: MarketingErrorCode.INVALID, message: 'تم إلغاء هذا الصرف من قبل' });
    throw new NotFoundException({ code: MarketingErrorCode.COST_NOT_FOUND, message: 'الصرف غير موجود' });
  }
}
