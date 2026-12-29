import { Injectable } from '@nestjs/common';
import { OfferDocument } from '../schemas/offer.schema';
import { FindPlatformOfferService } from './find-platform-offer.service';

@Injectable()
export class DeleteOfferService {
  constructor(private readonly findPlatformOfferService: FindPlatformOfferService) {}

  async execute(platformId: string, id: string): Promise<OfferDocument> {
    const offer = await this.findPlatformOfferService.execute(platformId, id);
    offer.deleted = true;
    offer.active = false;
    return offer.save();
  }
}
