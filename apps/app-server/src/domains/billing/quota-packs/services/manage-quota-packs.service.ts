import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { EntitlementKey, QUOTA_PACK_ENTITLEMENTS } from 'src/shared/constants';
import { QuotaBalance, QuotaBalanceDocument } from '../schemas/quota-balance.schema';
import { QuotaPack, QuotaPackDocument } from '../schemas/quota-pack.schema';

export interface SaveQuotaPackInput {
  key: string;
  entitlement: string;
  name: { ar: string; en: string };
  amount: number;
  priceMinor: number;
  order?: number | null;
  active?: boolean | null;
}

@Injectable()
export class ManageQuotaPacksService {
  constructor(
    @InjectModel(QuotaPack.name) private readonly model: Model<QuotaPackDocument>,
    @InjectModel(QuotaBalance.name) private readonly balanceModel: Model<QuotaBalanceDocument>,
  ) {}

  findActive(): Promise<QuotaPackDocument[]> {
    return this.model.find({ deleted: false, active: true }).sort({ entitlement: 1, order: 1, amount: 1 }).exec();
  }

  findAll(): Promise<QuotaPackDocument[]> {
    return this.model.find({ deleted: false }).sort({ entitlement: 1, order: 1, amount: 1 }).exec();
  }

  async findActiveByKey(key: string): Promise<QuotaPackDocument> {
    const pack = await this.model.findOne({ key: key.trim().toLowerCase(), deleted: false, active: true });
    if (!pack) throw new NotFoundException('الحزمة غير متاحة');
    return pack;
  }

  async balances(platformId: string): Promise<Map<string, number>> {
    const rows = await this.balanceModel.find({ platform: new Types.ObjectId(platformId) }).lean();
    return new Map(rows.map((row) => [row.key, row.remaining]));
  }

  async save(input: SaveQuotaPackInput): Promise<QuotaPackDocument> {
    const key = input.key.trim().toLowerCase();
    if (!/^[a-z0-9_-]{2,40}$/.test(key)) throw new BadRequestException('مفتاح الحزمة حروف لاتينية وأرقام فقط');
    if (!QUOTA_PACK_ENTITLEMENTS.includes(input.entitlement as EntitlementKey)) {
      throw new BadRequestException('الحزمة لحصّة شهرية فقط');
    }
    const ar = input.name.ar?.trim();
    const en = input.name.en?.trim();
    if (!ar || !en) throw new BadRequestException('اسم الحزمة مطلوب بالعربية والإنجليزية');
    if (!Number.isInteger(input.amount) || input.amount < 1) throw new BadRequestException('الكمّية عدد صحيح موجب');
    if (!Number.isInteger(input.priceMinor) || input.priceMinor < 1) {
      throw new BadRequestException('السعر عدد صحيح موجب بأصغر وحدة');
    }

    const data = {
      entitlement: input.entitlement,
      name: { ar, en },
      amount: input.amount,
      priceMinor: input.priceMinor,
      ...(typeof input.order === 'number' ? { order: input.order } : {}),
      ...(typeof input.active === 'boolean' ? { active: input.active } : {}),
    };
    return this.model.findOneAndUpdate(
      { key, deleted: false },
      { $set: data, $setOnInsert: { key } },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );
  }

  async remove(key: string): Promise<void> {
    const result = await this.model.updateOne({ key: key.trim().toLowerCase(), deleted: false }, { $set: { deleted: true } });
    if (!result.matchedCount) throw new NotFoundException('الحزمة غير موجودة');
  }
}
