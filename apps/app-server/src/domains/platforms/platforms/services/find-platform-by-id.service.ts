import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { resolveIdQuery } from 'src/shared/utils/scid.util';
import { Platform, PlatformDocument } from '../schemas/platform.schema';

export const PLATFORM_POPULATE = [
  { path: 'logo', select: 'file path mimetype width height fileUrl' },
  { path: 'settings.country', select: 'name code phonekey image' },
  { path: 'settings.currency', select: 'title currencyCode currencySymbol' },
];

@Injectable()
export class FindPlatformByIdService {
  constructor(
    @InjectModel(Platform.name) private readonly platformModel: Model<PlatformDocument>,
  ) {}

  async execute(platformId: string): Promise<PlatformDocument> {
    const query = resolveIdQuery(platformId);
    if (!query) throw new NotFoundException('المنصة غير موجودة');

    const platform = await this.platformModel.findOne({ ...query, deleted: false }).populate(PLATFORM_POPULATE);
    if (!platform) throw new NotFoundException('المنصة غير موجودة');
    return platform;
  }
}
