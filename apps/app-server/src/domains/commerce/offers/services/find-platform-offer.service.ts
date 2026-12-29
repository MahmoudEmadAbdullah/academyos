import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { resolveIdQuery } from 'src/shared/utils/scid.util';
import { Offer, OfferDocument } from '../schemas/offer.schema';

@Injectable()
export class FindPlatformOfferService {
  constructor(@InjectModel(Offer.name) private readonly model: Model<OfferDocument>) {}

  async execute(platformId: string, id: string): Promise<OfferDocument> {
    const query = resolveIdQuery(id);
    if (!query) throw new NotFoundException('العرض غير موجود');

    const offer = await this.model.findOne({
      ...query,
      platform: new Types.ObjectId(platformId),
      deleted: false,
    });

    if (!offer) throw new NotFoundException('العرض غير موجود');
    return offer;
  }
}
