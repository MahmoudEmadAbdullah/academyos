import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { MARKETING_AUDIENCE_KINDS, MARKETING_CONTENT_KINDS, MARKETING_NOTE_MAX } from 'src/shared/constants';
import { MarketingCampaign, MarketingCampaignDocument } from '../../marketing/schemas/marketing-campaign.schema';
import { MarketingItem, MarketingItemDocument } from '../../marketing/schemas/marketing-item.schema';
import { marketingCode } from '../../marketing/utils/marketing-code.util';
import { diff, objectId, optionalText, requiredName } from '../utils/marketing-input.util';
import {
  MARKETING_CODE_PATTERN,
  MARKETING_ITEM_STATUSES,
  MARKETING_SHELVES,
  MarketingItemStatus,
  MarketingShelf,
} from '@academyos/constants';
import { MarketingErrorCode } from '@academyos/enums';

export interface ItemInput {
  shelf?: MarketingShelf | null;
  name?: string | null;
  kind?: string | null;
  category?: string | null;
  description?: string | null;
  thumbnail?: string | null;
  status?: MarketingItemStatus | null;
  code?: string | null;
}

@Injectable()
export class SaveMarketingItemService {
  constructor(
    @InjectModel(MarketingItem.name) private readonly model: Model<MarketingItemDocument>,
    @InjectModel(MarketingCampaign.name) private readonly campaignModel: Model<MarketingCampaignDocument>,
  ) {}

  async create(input: ItemInput, by: string) {
    const shelf = input.shelf;
    if (!shelf || !(MARKETING_SHELVES as readonly string[]).includes(shelf)) {
      throw new BadRequestException({ code: MarketingErrorCode.INVALID, message: 'نوع المكتبة غير معروف' });
    }
    const fields = this.fields(shelf, input, true);
    const custom = optionalText(input.code, 24)?.toLowerCase() ?? null;
    if (custom && !MARKETING_CODE_PATTERN.test(custom)) {
      throw new BadRequestException({ code: MarketingErrorCode.INVALID, message: 'الكود يقبل حروفًا إنجليزية صغيرة وأرقامًا فقط (من 3 إلى 24 حرفًا)' });
    }
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = custom ?? marketingCode();
      if (await this.campaignModel.exists({ code })) {
        if (custom) throw new ConflictException({ code: MarketingErrorCode.CODE_TAKEN, message: 'هذا الكود مستخدم في حملة أو عنصر آخر' });
        continue;
      }
      try {
        return (await this.model.create({ ...fields, shelf, code, status: 'active', createdBy: objectId(by) })).toObject();
      } catch (error) {
        if ((error as { code?: number }).code !== 11000) throw error;
        if (custom) throw new ConflictException({ code: MarketingErrorCode.CODE_TAKEN, message: 'هذا الكود مستخدم في حملة أو عنصر آخر' });
      }
    }
    throw new ConflictException({ code: MarketingErrorCode.CODE_TAKEN, message: 'تعذّر توليد كود فريد. يُرجى إعادة المحاولة.' });
  }

  async update(id: string, input: ItemInput, by: string) {
    const item = Types.ObjectId.isValid(id) ? await this.model.findById(id) : null;
    if (!item) throw new NotFoundException({ code: MarketingErrorCode.ITEM_NOT_FOUND, message: 'العنصر غير موجود' });
    const fields = this.fields(item.shelf, input, false);
    const changes = diff(item.toObject(), fields, objectId(by)!);
    if (!changes.length) return item.toObject();
    item.set(fields);
    item.history.push(...changes);
    await item.save();
    return item.toObject();
  }

  private fields(shelf: MarketingShelf, input: ItemInput, creating: boolean): Partial<MarketingItem> {
    const out: Partial<MarketingItem> = {};
    if (creating || input.name !== undefined) out.name = requiredName(input.name);
    if (creating || input.kind !== undefined) {
      const kinds: readonly string[] = shelf === 'content' ? MARKETING_CONTENT_KINDS : MARKETING_AUDIENCE_KINDS;
      if (!input.kind || !kinds.includes(input.kind)) throw new BadRequestException({ code: MarketingErrorCode.INVALID, message: 'النوع غير معروف' });
      out.kind = input.kind;
    }
    if (input.category !== undefined) out.category = optionalText(input.category, 60);
    if (input.description !== undefined) out.description = optionalText(input.description, MARKETING_NOTE_MAX);
    if (input.thumbnail !== undefined) {
      const url = optionalText(input.thumbnail, 500);
      if (url && !/^https?:\/\//i.test(url)) throw new BadRequestException({ code: MarketingErrorCode.INVALID, message: 'رابط الصورة غير صحيح' });
      out.thumbnail = url;
    }
    if (!creating && input.status != null) {
      if (!(MARKETING_ITEM_STATUSES as readonly string[]).includes(input.status)) {
        throw new BadRequestException({ code: MarketingErrorCode.INVALID, message: 'حالة غير معروفة' });
      }
      out.status = input.status;
    }
    return out;
  }
}
