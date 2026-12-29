import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Plan, PlanDocument } from '../../plans/schemas/plan.schema';
import { PromoCode, PromoCodeDocument } from '../../promo-codes/schemas/promo-code.schema';
import { isPromoCode, normalizePromoCode } from '../../promo-codes/utils/promo-code.util';
import { PROMO_MAX_PERCENT } from '@academyos/constants';
import { PlanKind, PromoDiscountKind, SubscriptionPeriod } from '@academyos/enums';

export interface SavePromoCodeInput {
  id?: string | null;
  code: string;
  description?: string | null;
  kind: PromoDiscountKind;
  value: number;
  plans?: string[] | null;
  periods?: SubscriptionPeriod[] | null;
  maxUses?: number | null;
  startsAt?: Date | null;
  endsAt?: Date | null;
  adminId: string;
}

const DUPLICATE_KEY = 11000;
const MAX_FIXED_MINOR = 10_000_000;

@Injectable()
export class SavePromoCodeService {
  constructor(
    @InjectModel(PromoCode.name) private readonly model: Model<PromoCodeDocument>,
    @InjectModel(Plan.name) private readonly planModel: Model<PlanDocument>,
  ) {}

  async execute(input: SavePromoCodeInput): Promise<PromoCodeDocument> {
    const code = normalizePromoCode(input.code);
    if (!isPromoCode(code)) throw new BadRequestException('الكود: حروف إنجليزية وأرقام وشرطات، من ٣ إلى ٢٤ حرفًا');

    if (!Object.values(PromoDiscountKind).includes(input.kind)) throw new BadRequestException('نوع الخصم غير معروف');
    const value = input.value;
    if (!Number.isInteger(value) || value <= 0) throw new BadRequestException('قيمة الخصم عدد صحيح موجب');
    if (input.kind === PromoDiscountKind.PERCENT && value > PROMO_MAX_PERCENT) {
      throw new BadRequestException(`أقصى نسبة خصم ${PROMO_MAX_PERCENT}٪ — للتفعيل المجاني استخدم «تفعيل باقة» من صفحة الاشتراكات`);
    }
    if (input.kind === PromoDiscountKind.FIXED && value > MAX_FIXED_MINOR) throw new BadRequestException('قيمة الخصم أكبر من المسموح');

    const maxUses = input.maxUses ?? null;
    if (maxUses !== null && (!Number.isInteger(maxUses) || maxUses < 1)) throw new BadRequestException('عدد مرّات الاستخدام عدد صحيح موجب، أو يُترك فارغًا');

    const startsAt = input.startsAt ?? null;
    const endsAt = input.endsAt ?? null;
    if (startsAt && endsAt && endsAt.getTime() <= startsAt.getTime()) throw new BadRequestException('تاريخ الانتهاء يجب أن يكون بعد تاريخ البداية');

    const periods = [...new Set(input.periods ?? [])];
    if (periods.some((period) => !Object.values(SubscriptionPeriod).includes(period))) throw new BadRequestException('مدّة اشتراك غير معروفة');

    const plans = [...new Set((input.plans ?? []).map((key) => String(key).trim().toLowerCase()))].filter(Boolean);
    if (plans.length) {
      const found = await this.planModel.countDocuments({ key: { $in: plans }, kind: PlanKind.PAID, deleted: false });
      if (found !== plans.length) throw new BadRequestException('إحدى الباقات المختارة غير موجودة أو ليست مدفوعة');
    }

    const fields = {
      description: String(input.description ?? '').trim().slice(0, 200),
      plans,
      periods,
      maxUses,
      startsAt,
      endsAt,
    };

    try {
      if (!input.id) {
        return await this.model.create({ ...fields, code, kind: input.kind, value, createdBy: new Types.ObjectId(input.adminId) });
      }
      return await this.update(input.id, { code, kind: input.kind, value }, fields);
    } catch (error) {
      if ((error as { code?: number }).code === DUPLICATE_KEY) throw new ConflictException('يوجد كود خصم بهذا الاسم');
      throw error;
    }
  }

  private async update(
    id: string,
    locked: { code: string; kind: PromoDiscountKind; value: number },
    fields: { description: string; plans: string[]; periods: SubscriptionPeriod[]; maxUses: number | null; startsAt: Date | null; endsAt: Date | null },
  ): Promise<PromoCodeDocument> {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('كود الخصم غير موجود');
    const existing = await this.model.findOne({ _id: id, deleted: false });
    if (!existing) throw new NotFoundException('كود الخصم غير موجود');

    const touchesLocked = existing.code !== locked.code || existing.kind !== locked.kind || existing.value !== locked.value;
    const cap = fields.maxUses === null ? {} : { usedCount: { $lte: fields.maxUses } };

    const updated = await this.model.findOneAndUpdate(
      { _id: existing._id, deleted: false, ...(touchesLocked ? { usedCount: 0 } : cap) },
      { $set: { ...fields, ...(touchesLocked ? locked : {}) } },
      { new: true },
    );
    if (updated) return updated;

    throw new BadRequestException(
      touchesLocked
        ? 'الكود ونوع الخصم وقيمته لا تُعدَّل بعد أول استخدام — أوقف هذا الكود وأنشئ كودًا جديدًا'
        : 'عدد مرّات الاستخدام لا يقلّ عن المرّات المستخدَمة فعلًا',
    );
  }
}
