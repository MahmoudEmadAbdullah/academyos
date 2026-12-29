import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Plan, PlanDocument } from '../../plans/schemas/plan.schema';
import { PLAN_KEY_PATTERN } from '@academyos/constants';
import { PlanKind } from '@academyos/enums';

export interface CreatePlanInput {
  key: string;
  name: { ar: string; en: string };
  description?: { ar: string; en: string } | null;
  prices: { monthly: number; quarterly: number; yearly: number };
  copyFrom: string;
}

@Injectable()
export class CreatePlanService {
  constructor(@InjectModel(Plan.name) private readonly model: Model<PlanDocument>) {}

  async execute(input: CreatePlanInput): Promise<PlanDocument> {
    const key = input.key.trim().toLowerCase();
    if (!PLAN_KEY_PATTERN.test(key)) throw new BadRequestException('مفتاح الباقة: حروف إنجليزية صغيرة وأرقام وشرطات، من ٣ إلى ٤٠ حرفًا');

    const name = { ar: input.name.ar.trim(), en: input.name.en.trim() };
    if (!name.ar || !name.en) throw new BadRequestException('اسم الباقة مطلوب باللغتين');

    const { monthly, quarterly, yearly } = input.prices;
    if (![monthly, quarterly, yearly].every((price) => Number.isInteger(price) && price > 0)) {
      throw new BadRequestException('الأسعار أعداد صحيحة موجبة بأصغر وحدة');
    }

    if (await this.model.exists({ key, currency: null, deleted: false })) throw new ConflictException('توجد باقة بهذا المفتاح');

    const source = await this.model.findOne({ key: input.copyFrom.trim().toLowerCase(), currency: null, deleted: false });
    if (!source) throw new NotFoundException('الباقة المصدر غير موجودة');

    const last = await this.model.findOne({ deleted: false }).sort({ order: -1 }).select('order');

    return this.model.create({
      key,
      kind: PlanKind.PAID,
      name,
      description: { ar: input.description?.ar?.trim() ?? '', en: input.description?.en?.trim() ?? '' },
      prices: { monthly, quarterly, yearly },
      currency: null,
      entitlements: { ...source.entitlements },
      features: (source.features ?? []).map((line) => ({ ar: line.ar, en: line.en })),
      order: (last?.order ?? 0) + 1,
      recommended: false,
      visible: false,
    });
  }
}
