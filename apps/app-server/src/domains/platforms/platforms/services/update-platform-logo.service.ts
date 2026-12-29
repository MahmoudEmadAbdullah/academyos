import { Injectable } from '@nestjs/common';
import { Types } from 'mongoose';
import { AssertMediaBelongsToPlatformService } from 'src/domains/media/media/services';
import { PlatformDocument } from '../schemas/platform.schema';
import { FindPlatformByIdService } from './find-platform-by-id.service';

@Injectable()
export class UpdatePlatformLogoService {
  constructor(
    private readonly findPlatformByIdService: FindPlatformByIdService,
    private readonly assertMediaBelongsToPlatformService: AssertMediaBelongsToPlatformService,
  ) {}

  async execute(platformId: string, mediaId: string | null): Promise<PlatformDocument> {
    const platform = await this.findPlatformByIdService.execute(platformId);

    if (mediaId) {
      const media = await this.assertMediaBelongsToPlatformService.execute(mediaId, String(platform._id));
      platform.logo = media._id as Types.ObjectId;
    } else {
      platform.logo = null;
    }

    await platform.save();
    return this.findPlatformByIdService.execute(platformId);
  }
}
