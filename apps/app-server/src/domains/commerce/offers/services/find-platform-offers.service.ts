import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Offer, OfferDocument } from '../schemas/offer.schema';

@Injectable()
export class FindPlatformOffersService {
  constructor(@InjectModel(Offer.name) private readonly model: Model<OfferDocument>) {}

  execute(platformId: string) {
    return this.model
      .find({ platform: new Types.ObjectId(platformId), deleted: false })
      .sort({ position: 1, createdAt: 1 })
      .populate('course', 'title slug')
      .populate({ path: 'courses', select: 'title slug', match: { deleted: false } });
  }
}
