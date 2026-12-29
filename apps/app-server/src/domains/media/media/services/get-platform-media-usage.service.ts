import { Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { PlatformEntitlementsService } from 'src/domains/billing/entitlements/services';
import { Media, MediaDocument } from '../schemas/media.schema';
import { UNLIMITED } from '@academyos/constants';
import { MediaStatus } from '@academyos/enums';

const MB = 1024 * 1024;

export interface MediaUsed {
  usedBytes: number;
  files: number;
}

export interface MediaUsage extends MediaUsed {
  quotaBytes: number | null;
}

@Injectable()
export class GetPlatformMediaUsageService {
  constructor(
    @InjectModel(Media.name) private readonly mediaModel: Model<MediaDocument>,
    @InjectConnection() private readonly connection: Connection,
    private readonly platformEntitlementsService: PlatformEntitlementsService,
  ) {}

  async used(platformId: string): Promise<MediaUsed> {
    const [agg] = await this.mediaModel.aggregate<{ usedBytes: number; files: number }>([
      { $match: { platform: new Types.ObjectId(platformId), deleted: false, status: MediaStatus.READY } },
      { $group: { _id: null, usedBytes: { $sum: '$sizeInBytes' }, files: { $sum: 1 } } },
    ]);
    return { usedBytes: agg?.usedBytes ?? 0, files: agg?.files ?? 0 };
  }

  async execute(platformId: string): Promise<MediaUsage> {
    const _id = new Types.ObjectId(platformId);
    const [used, platform] = await Promise.all([
      this.used(platformId),
      this.connection.collection('platforms').findOne({ _id }, { projection: { createdAt: 1 } }),
    ]);

    const limitMb = await this.platformEntitlementsService.limitOf(
      { _id, createdAt: (platform?.createdAt as Date | undefined) ?? undefined },
      'storage_mb',
    );

    return { ...used, quotaBytes: limitMb === UNLIMITED ? null : limitMb * MB };
  }
}
