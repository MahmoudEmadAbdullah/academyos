import { currentScopedUser } from 'src/shared/utils/staff-scope.util';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, Types } from 'mongoose';
import { PaginationHelperService } from 'src/shared/helpers/services';
import { Media, MediaDocument } from '../schemas/media.schema';
import { FindPlatformMediaDto } from '../dto/find-platform-media.dto';
import { MediaStatus } from '@academyos/enums';

@Injectable()
export class FindPlatformMediaService {
  constructor(
    @InjectModel(Media.name) private readonly mediaModel: Model<MediaDocument>,
    private readonly pagination: PaginationHelperService,
  ) {}

  execute(platformId: string, data: FindPlatformMediaDto) {
    const query: FilterQuery<MediaDocument> = {
      platform: new Types.ObjectId(platformId),
      deleted: false,
      status: MediaStatus.READY,
      ...(currentScopedUser() ? { uploadedBy: new Types.ObjectId(currentScopedUser()!) } : {}),
    };

    if (data.kind) query.kind = data.kind;
    if (data.search?.trim()) {
      const search = data.search.trim();
      query.$or = [
        { file: { $regex: search, $options: 'i' } },
        { title: { $regex: search, $options: 'i' } },
        { alt: { $regex: search, $options: 'i' } },
      ];
    }

    return this.pagination.paginate(this.mediaModel, query, {
      page: data.page,
      limit: data.limit,
      sort: data.sort ?? '-createdAt',
    });
  }
}
