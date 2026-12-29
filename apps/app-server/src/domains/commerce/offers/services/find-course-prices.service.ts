import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Offer, OfferDocument } from '../schemas/offer.schema';
import { offerPrice, PricedOffer } from '../utils/offer-price.util';
import { OfferScope } from '@academyos/enums';

export interface CoursePrice {
  priceMinor: number;
  listPriceMinor: number;
  earlyEndsAt: Date | null;
  durationDays: number | null;
}

@Injectable()
export class FindCoursePricesService {
  constructor(@InjectModel(Offer.name) private readonly model: Model<OfferDocument>) {}

  async execute(platformId: string, courseIds: string[]): Promise<Map<string, CoursePrice>> {
    const prices = new Map<string, CoursePrice>();
    if (!courseIds.length) return prices;

    const ids = courseIds.map((id) => new Types.ObjectId(id));
    const offers = await this.model
      .find({
        platform: new Types.ObjectId(platformId),
        active: true,
        deleted: false,
        $or: [
          { scope: OfferScope.ALL },
          { scope: OfferScope.COURSE, course: { $in: ids } },
          { scope: OfferScope.BUNDLE, courses: { $in: ids } },
        ],
      })
      .select('scope course courses priceMinor earlyPriceMinor earlyEndsAt durationDays')
      .lean();

    const now = new Date();
    const cheapest = (current: CoursePrice | undefined, offer: PricedOffer & { durationDays: number | null }): CoursePrice => {
      const price = offerPrice(offer, now);
      return !current || price.priceMinor < current.priceMinor
        ? { ...price, durationDays: offer.durationDays ?? null }
        : current;
    };

    const global = offers.filter((offer) => offer.scope === OfferScope.ALL);
    for (const id of courseIds) {
      let best: CoursePrice | undefined;
      for (const offer of offers) {
        if (offer.scope === OfferScope.COURSE && String(offer.course) === id) best = cheapest(best, offer);
        if (offer.scope === OfferScope.BUNDLE && (offer.courses ?? []).some((item) => String(item) === id)) {
          best = cheapest(best, offer);
        }
      }
      for (const offer of global) best = cheapest(best, offer);
      if (best) prices.set(id, best);
    }
    return prices;
  }
}
