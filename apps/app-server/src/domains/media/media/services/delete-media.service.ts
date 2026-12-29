import { Injectable } from '@nestjs/common';
import { DeleteStoredFilesService } from 'src/domains/cdn/storage/services';
import { MediaDocument } from '../schemas/media.schema';
import { AssertMediaBelongsToPlatformService } from './assert-media-belongs-to-platform.service';
import { streamFolderOf } from './transcode-media-video.service';
import { MediaKind } from '@academyos/enums';

@Injectable()
export class DeleteMediaService {
  constructor(
    private readonly assertMediaBelongsToPlatformService: AssertMediaBelongsToPlatformService,
    private readonly deleteStoredFilesService: DeleteStoredFilesService,
  ) {}

  async execute(mediaId: string, platformId: string): Promise<MediaDocument> {
    const media = await this.assertMediaBelongsToPlatformService.execute(
      mediaId,
      platformId,
    );

    media.deleted = true;
    await media.save();

    await this.deleteStoredFilesService.execute(
      [media.path, ...(media.variants ?? []).map((variant) => variant.path)],
      media.kind === MediaKind.VIDEO ? [streamFolderOf(media.path)] : [],
    );

    return media;
  }
}
