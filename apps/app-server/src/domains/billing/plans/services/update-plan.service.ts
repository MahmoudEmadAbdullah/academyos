import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ENTITLEMENTS, EntitlementValue, EntitlementValues, isEntitlementKey } from 'src/shared/constants';
import { Plan, PlanDocument } from '../schemas/plan.schema';
import { EntitlementKind, PlanKind } from '@academyos/enums';

export interface UpdatePlanInput {
  name?: { ar: string; en: string } | null;
  description?: { ar: string; en: string } | null;
  features?: { ar: string; en: string }[] | null;
  prices?: { monthly: number; quarterly: number; yearly: number } | null;
  entitlements?: { key: string; value: EntitlementValue }[] | null;
  recommended?: boolean | null;
  visible?: boolean | null;
  order?: number | null;
}

@Injectable()
export class UpdatePlanService {
  constructor(@InjectModel(Plan.name) private readonly model: Model<PlanDocument>) {}

  async execute(key: string, input: UpdatePlanInput): Promise<PlanDocument> {
    const plan = await this.model.findOne({ key: key.trim().toLowerCase(), deleted: false });
    if (!plan) throw new NotFoundException('الباقة غير موجودة');

    if (input.name) plan.name = localized(input.name, 'اسم الباقة');
    if (input.description) plan.description = { ar: input.description.ar.trim(), en: input.description.en.trim() };

    if (input.features) {
      if (input.features.length > 20) throw new BadRequestException('نقاط الباقة لا تزيد على ٢٠');
      plan.features = input.features.map((line) => localized(line, 'نص النقطة'));
    }

    if (input.prices) {
      if (plan.kind !== PlanKind.PAID) throw new BadRequestException('باقة التجربة ليس لها سعر');
      const { monthly, quarterly, yearly } = input.prices;
      if (![monthly, quarterly, yearly].every((price) => Number.isInteger(price) && price > 0)) {
        throw new BadRequestException('الأسعار أعداد صحيحة موجبة بأصغر وحدة');
      }
      plan.prices = { monthly, quarterly, yearly };
    }

    if (input.entitlements?.length) {
      const next: EntitlementValues = { ...plan.entitlements };
      for (const { key: entitlement, value } of input.entitlements) {
        if (!isEntitlementKey(entitlement)) throw new BadRequestException(`استحقاق غير معروف: ${entitlement}`);
        const isFeature = ENTITLEMENTS[entitlement].kind === EntitlementKind.FEATURE;
        if (isFeature ? typeof value !== 'boolean' : !Number.isInteger(value) || (value as number) < -1) {
          throw new BadRequestException(`قيمة غير صالحة للاستحقاق ${entitlement}`);
        }
        next[entitlement] = value;
      }
      plan.entitlements = next;
      plan.markModified('entitlements');
    }

    if (typeof input.recommended === 'boolean') plan.recommended = input.recommended;
    if (typeof input.visible === 'boolean') plan.visible = input.visible;
    if (typeof input.order === 'number') plan.order = input.order;

    return plan.save();
  }
}

function localized(value: { ar: string; en: string }, label: string): { ar: string; en: string } {
  const ar = value.ar.trim();
  const en = value.en.trim();
  if (!ar || !en) throw new BadRequestException(`${label} مطلوب باللغتين`);
  return { ar, en };
}
