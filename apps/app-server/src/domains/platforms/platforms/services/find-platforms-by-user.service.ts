import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { FindAcceptedPlatformIdsByUserService } from '../../platform-permissions/services';
import { Platform, PlatformDocument } from '../schemas/platform.schema';
import { PLATFORM_POPULATE } from './find-platform-by-id.service';

@Injectable()
export class FindPlatformsByUserService {
  constructor(
    @InjectModel(Platform.name) private readonly platformModel: Model<PlatformDocument>,
    private readonly findAcceptedPlatformIdsByUserService: FindAcceptedPlatformIdsByUserService,
  ) {}

  async execute(userId: string): Promise<PlatformDocument[]> {
    const ids = await this.findAcceptedPlatformIdsByUserService.execute(userId);
    if (!ids.length) return [];

    return this.platformModel
      .find({ _id: { $in: ids }, deleted: false })
      .populate(PLATFORM_POPULATE)
      .sort({ createdAt: -1 })
      .exec();
  }
}
