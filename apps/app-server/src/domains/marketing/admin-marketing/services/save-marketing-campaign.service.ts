import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { MARKETING_COST_MAX_MINOR, MARKETING_NOTE_MAX } from 'src/shared/constants';
import { MarketingCampaign, MarketingCampaignDocument } from '../../marketing/schemas/marketing-campaign.schema';
import { MarketingItem, MarketingItemDocument } from '../../marketing/schemas/marketing-item.schema';
import { marketingCode } from '../../marketing/utils/marketing-code.util';
import { diff, objectId, optionalDay, optionalText, requiredName } from '../utils/marketing-input.util';
import {
  MARKETING_CAMPAIGN_STATUSES,
  MARKETING_CODE_PATTERN,
  MarketingCampaignStatus,
} from '@academyos/constants';
import { MarketingErrorCode } from '@academyos/enums';

export interface CampaignInput {
  name?: string | null;
  goal?: string | null;
  startsOn?: string | null;
  endsOn?: string | null;
  budgetMinor?: number | null;
  status?: MarketingCampaignStatus | null;
  code?: string | null;
}

@Injectable()
export class SaveMarketingCampaignService {
  constructor(
    @InjectModel(MarketingCampaign.name) private readonly model: Model<MarketingCampaignDocument>,
    @InjectModel(MarketingItem.name) private readonly itemModel: Model<MarketingItemDocument>,
  ) {}

  async create(input: CampaignInput, by: string) {
    const fields = this.fields(input, true);
    const custom = optionalText(input.code, 24)?.toLowerCase() ?? null;
    if (custom && !MARKETING_CODE_PATTERN.test(custom)) {
      throw new BadRequestException({ code: MarketingErrorCode.INVALID, message: 'الكود يقبل حروفًا إنجليزية صغيرة وأرقامًا فقط (من 3 إلى 24 حرفًا)' });
    }
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = custom ?? marketingCode();
      if (await this.itemModel.exists({ code })) {
        if (custom) throw new ConflictException({ code: MarketingErrorCode.CODE_TAKEN, message: 'هذا الكود مستخدم في حملة أو عنصر آخر' });
        continue;
      }
      try {
        const created = await this.model.create({ ...fields, code, status: 'active', createdBy: objectId(by) });
        return created.toObject();
      } catch (error) {
        if ((error as { code?: number }).code !== 11000) throw error;
        if (custom) throw new ConflictException({ code: MarketingErrorCode.CODE_TAKEN, message: 'هذا الكود مستخدم في حملة أو عنصر آخر' });
      }
    }
    throw new ConflictException({ code: MarketingErrorCode.CODE_TAKEN, message: 'تعذّر توليد كود فريد. يُرجى إعادة المحاولة.' });
  }

  async update(id: string, input: CampaignInput, by: string) {
    const campaign = Types.ObjectId.isValid(id) ? await this.model.findById(id) : null;
    if (!campaign) throw new NotFoundException({ code: MarketingErrorCode.CAMPAIGN_NOT_FOUND, message: 'الحملة غير موجودة' });
    const fields = this.fields(input, false);
    const changes = diff(campaign.toObject(), fields, objectId(by)!);
    if (!changes.length) return campaign.toObject();
    campaign.set(fields);
    campaign.history.push(...changes);
    await campaign.save();
    return campaign.toObject();
  }

  private fields(input: CampaignInput, creating: boolean): Partial<MarketingCampaign> {
    const out: Partial<MarketingCampaign> = {};
    if (creating || input.name !== undefined) out.name = requiredName(input.name);
    if (input.goal !== undefined) out.goal = optionalText(input.goal, MARKETING_NOTE_MAX);
    if (input.startsOn !== undefined) out.startsOn = optionalDay(input.startsOn);
    if (input.endsOn !== undefined) out.endsOn = optionalDay(input.endsOn);
    if (out.startsOn && out.endsOn && out.endsOn < out.startsOn) {
      throw new BadRequestException({ code: MarketingErrorCode.INVALID, message: 'تاريخ النهاية قبل تاريخ البداية' });
    }
    if (input.budgetMinor !== undefined) {
      const budget = input.budgetMinor == null ? null : Math.round(Number(input.budgetMinor));
      if (budget != null && (!Number.isFinite(budget) || budget < 0 || budget > MARKETING_COST_MAX_MINOR)) {
        throw new BadRequestException({ code: MarketingErrorCode.INVALID, message: 'الميزانية غير صحيحة' });
      }
      out.budgetMinor = budget;
    }
    if (!creating && input.status != null) {
      if (!(MARKETING_CAMPAIGN_STATUSES as readonly string[]).includes(input.status)) {
        throw new BadRequestException({ code: MarketingErrorCode.INVALID, message: 'حالة غير معروفة' });
      }
      out.status = input.status;
    }
    return out;
  }
}
