import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Coupon, CouponDocument } from '../schemas/coupon.schema';
import { CouponQuote, applyCoupon } from '../utils/apply-coupon.util';

export interface ResolvedCoupon extends CouponQuote {
  coupon: CouponDocument;
}

const reject = (code: string, message: string): never => {
  throw new BadRequestException({ code, message });
};

@Injectable()
export class ResolveCouponService {
  constructor(@InjectModel(Coupon.name) private readonly model: Model<CouponDocument>) {}

  async execute(
    platformId: string,
    rawCode: string,
    offer: { _id: unknown; priceMinor: number },
  ): Promise<ResolvedCoupon> {
    const code = normalizeCouponCode(rawCode);
    const coupon = code
      ? await this.model.findOne({ platform: new Types.ObjectId(platformId), code, deleted: false })
      : null;

    if (!coupon || !coupon.active) return reject('COUPON_INVALID', 'هذا الكوبون غير صالح');

    const now = Date.now();
    if (coupon.startsAt && coupon.startsAt.getTime() > now) {
      return reject('COUPON_NOT_STARTED', 'لم يبدأ العمل بهذا الكوبون بعد');
    }
    if (coupon.endsAt && coupon.endsAt.getTime() <= now) {
      return reject('COUPON_EXPIRED', 'انتهت صلاحية هذا الكوبون');
    }
    if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) {
      return reject('COUPON_EXHAUSTED', 'استُنفد عدد مرّات استخدام هذا الكوبون');
    }
    if (coupon.offers.length && !coupon.offers.some((id) => String(id) === String(offer._id))) {
      return reject('COUPON_NOT_APPLICABLE', 'هذا الكوبون لا يُطبَّق على هذا العرض');
    }

    const quote = applyCoupon(coupon.kind, coupon.value, offer.priceMinor);
    if (!quote) return reject('COUPON_NOT_APPLICABLE', 'لا يمكن استخدام هذا الكوبون مع هذا العرض');

    return { coupon, ...quote };
  }
}

export const normalizeCouponCode = (raw: string | null | undefined): string =>
  (raw ?? '').trim().toUpperCase().replace(/\s+/g, '');
