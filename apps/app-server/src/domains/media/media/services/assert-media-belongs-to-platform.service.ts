import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { courseFilter, currentScopedUser, currentStaffScope } from 'src/shared/utils/staff-scope.util';
import { MediaDocument } from '../schemas/media.schema';
import { FindMediaByIdService } from './find-media-by-id.service';

@Injectable()
export class AssertMediaBelongsToPlatformService {
  constructor(
    private readonly findMediaByIdService: FindMediaByIdService,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  async execute(mediaId: string, platformId: string): Promise<MediaDocument> {
    const media = await this.findMediaByIdService.execute(mediaId);
    if (String(media.platform) !== String(platformId)) {
      throw new ForbiddenException('الملف لا ينتمي لهذه المنصة');
    }

    const user = currentScopedUser();
    if (user && String(media.uploadedBy) !== user) {
      const used = await this.connection
        .collection('lessons')
        .findOne({ platform: media.platform, media: media._id, deleted: false, ...courseFilter(currentStaffScope()) }, { projection: { _id: 1 } });
      if (!used) throw new NotFoundException('الملف غير موجود');
    }
    return media;
  }
}
