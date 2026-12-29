import { Injectable } from '@nestjs/common';
import { MediaDocument } from '../schemas/media.schema';
import { UpdateMediaDto } from '../dto/update-media.dto';
import { AssertMediaBelongsToPlatformService } from './assert-media-belongs-to-platform.service';

@Injectable()
export class UpdateMediaService {
  constructor(private readonly assertMediaBelongsToPlatformService: AssertMediaBelongsToPlatformService) {}

  async execute(mediaId: string, platformId: string, data: UpdateMediaDto): Promise<MediaDocument> {
    const media = await this.assertMediaBelongsToPlatformService.execute(mediaId, platformId);
    if (data.title !== undefined) media.title = data.title;
    if (data.alt !== undefined) media.alt = data.alt;
    if (data.description !== undefined) media.description = data.description;
    return media.save();
  }
}
