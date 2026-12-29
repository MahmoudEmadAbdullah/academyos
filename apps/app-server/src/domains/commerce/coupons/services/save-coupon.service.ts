import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { COUPON_MAX_PERCENT } from 'src/shared/constants';
import { Offer, OfferDocument } from '../../offers/schemas/offer.schema';
import { Coupon, CouponDocument } from '../schemas/coupon.schema';
import { normalizeCouponCode } from './resolve-coupon.service';
import { COUPON_CODE_PATTERN } from '@academyos/constants';
import { CouponKind } from '@academyos/enums';

export interface SaveCouponInput {
  code: string;
  kind: CouponKind;
  value: number;
  offers?: string[] | null;
  maxUses?: number | null;
  startsAt?: Date | null;
  endsAt?: Date | null;
  active?: boolean;
}

@Injectable()
export class SaveCouponService {
  constructor(
    @InjectModel(Coupon.name) private readonly model: Model<CouponDocument>,
    @InjectModel(Offer.name) private readonly offerModel: Model<OfferDocument>,
  ) {}

  async execute(platformId: string, couponId: string | null, input: SaveCouponInput): Promise<CouponDocument> {
    const platform = new Types.ObjectId(platformId);
    const code = normalizeCouponCode(input.code);

    if (!COUPON_CODE_PATTERN.test(code)) {
      throw new BadRequestException('الكود يتكوّن من ٣ إلى ٢٤ حرفًا لاتينيًّا أو رقمًا، ويمكن أن يتضمّن شرطة');
    }
    if (!Number.isInteger(input.value) || input.value < 1) {
      throw new BadRequestException('قيمة الخصم غير صحيحة');
    }
    if (input.kind === CouponKind.PERCENT && input.value > COUPON_MAX_PERCENT) {
      throw new BadRequestException(`أقصى نسبة خصم ${COUPON_MAX_PERCENT}٪`);
    }
    if (input.startsAt && input.endsAt && input.endsAt.getTime() <= input.startsAt.getTime()) {
      throw new BadRequestException('تاريخ الانتهاء يجب أن يكون بعد تاريخ البدء');
    }

    const offers = await this.offersOf(platform, input.offers ?? []);

    const existing = couponId
      ? await this.model.findOne({ _id: toObjectId(couponId), platform, deleted: false })
      : null;
    if (couponId && !existing) throw new NotFoundException('الكوبون غير موجود');

    if (existing && existing.usedCount > 0) {
      if (existing.code !== code || existing.kind !== input.kind || existing.value !== input.value) {
        throw new BadRequestException({
          code: 'COUPON_LOCKED',
          message: 'لا يمكن تغيير كود الكوبون أو قيمته بعد استخدامه — يمكنك إيقافه وإنشاء كوبون جديد',
        });
      }
    }

    const data = {
      code,
      kind: input.kind,
      value: input.value,
      offers,
      maxUses: input.maxUses ?? null,
      startsAt: input.startsAt ?? null,
      endsAt: input.endsAt ?? null,
      active: input.active ?? true,
    };

    try {
      if (existing) {
        existing.set(data);
        return await existing.save();
      }
      return await this.model.create({ platform, ...data });
    } catch (error) {
      if ((error as { code?: number }).code === 11000) {
        throw new ConflictException({ code: 'COUPON_CODE_TAKEN', message: 'يوجد كوبون آخر بهذا الكود' });
      }
      throw error;
    }
  }

  private async offersOf(platform: Types.ObjectId, ids: string[]): Promise<Types.ObjectId[]> {
    if (!ids.length) return [];

    const wanted = [...new Set(ids)].map(toObjectId);
    const found = await this.offerModel.find({ _id: { $in: wanted }, platform, deleted: false }).select('_id').lean();
    if (found.length !== wanted.length) throw new BadRequestException('أحد العروض المختارة غير موجود');

    return found.map((offer) => offer._id as Types.ObjectId);
  }
}

const toObjectId = (id: string): Types.ObjectId => {
  if (!Types.ObjectId.isValid(id)) throw new NotFoundException('الكوبون غير موجود');
  return new Types.ObjectId(id);
};
