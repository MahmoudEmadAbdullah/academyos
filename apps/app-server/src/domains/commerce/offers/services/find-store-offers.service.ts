import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Offer, OfferDocument } from '../schemas/offer.schema';
import { CourseStatus, OfferScope } from '@academyos/enums';

@Injectable()
export class FindStoreOffersService {
  constructor(@InjectModel(Offer.name) private readonly model: Model<OfferDocument>) {}

  execute(platformId: string, courseId: Types.ObjectId) {
    return this.model
      .find({
        platform: new Types.ObjectId(platformId),
        active: true,
        deleted: false,
        $or: [
          { scope: OfferScope.ALL },
          { scope: OfferScope.COURSE, course: courseId },
          { scope: OfferScope.BUNDLE, courses: courseId },
        ],
      })
      .sort({ position: 1, priceMinor: 1 })
      .populate({
        path: 'courses',
        select: 'title slug',
        match: { deleted: false, status: CourseStatus.PUBLISHED },
      });
  }
}
