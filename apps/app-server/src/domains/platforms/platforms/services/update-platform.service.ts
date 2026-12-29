import { Injectable } from '@nestjs/common';
import { Types } from 'mongoose';
import { FindCountryByIdService } from 'src/domains/metadata/countries/services';
import { FindCurrencyByIdService } from 'src/domains/metadata/currencies/services';
import { PlatformDocument } from '../schemas/platform.schema';
import { UpdatePlatformDto } from '../dto/update-platform.dto';
import { FindPlatformByIdService } from './find-platform-by-id.service';

@Injectable()
export class UpdatePlatformService {
  constructor(
    private readonly findPlatformByIdService: FindPlatformByIdService,
    private readonly findCountryByIdService: FindCountryByIdService,
    private readonly findCurrencyByIdService: FindCurrencyByIdService,
  ) {}

  async execute(platformId: string, data: UpdatePlatformDto): Promise<PlatformDocument> {
    const platform = await this.findPlatformByIdService.execute(platformId);

    if (data.name !== undefined) platform.name = data.name.trim();
    if (data.description !== undefined) platform.description = data.description;

    if (data.country !== undefined) {
      await this.findCountryByIdService.execute(data.country);
      platform.settings.country = new Types.ObjectId(data.country);
    }
    if (data.currency !== undefined) {
      await this.findCurrencyByIdService.execute(data.currency);
      platform.settings.currency = new Types.ObjectId(data.currency);
    }

    await platform.save();
    return this.findPlatformByIdService.execute(platformId);
  }
}
