import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Offer, OfferDocument } from '../schemas/offer.schema';
import { CourseStatus, OfferScope } from '@academyos/enums';

const PUBLISHED_ONLY = { deleted: false, status: CourseStatus.PUBLISHED };

@Injectable()
export class FindStorePlansService {
  constructor(@InjectModel(Offer.name) private readonly model: Model<OfferDocument>) {}

  async execute(platformId: string) {
    const offers = await this.model
      .find({ platform: new Types.ObjectId(platformId), active: true, deleted: false })
      .sort({ position: 1, priceMinor: 1 })
      .populate({ path: 'course', select: 'title slug', match: PUBLISHED_ONLY })
      .populate({ path: 'courses', select: 'title slug', match: PUBLISHED_ONLY });

    return offers.filter((offer) => {
      if (offer.scope === OfferScope.COURSE) return Boolean(offer.course);
      if (offer.scope === OfferScope.BUNDLE) return (offer.courses ?? []).some(Boolean);
      return true;
    });
  }
}
