import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, Types } from 'mongoose';
import { cairoRangeFilter } from 'src/shared/utils/cairo-day.util';
import { PaginationHelperService } from 'src/shared/helpers/services';
import { Platform, PlatformDocument } from '../../platforms/schemas/platform.schema';
import { PLATFORM_POPULATE } from '../../platforms/services';
import { FindAllPlatformsDto } from '../dto/find-all-platforms.dto';

@Injectable()
export class FindAllPlatformsService {
  constructor(
    @InjectModel(Platform.name) private readonly platformModel: Model<PlatformDocument>,
    private readonly pagination: PaginationHelperService,
  ) {}

  execute(data: FindAllPlatformsDto) {
    const query: FilterQuery<PlatformDocument> = { deleted: false };

    if (data.status) query.status = data.status;
    if (data.owner) query.owner = new Types.ObjectId(data.owner);
    if (typeof data.internal === 'boolean') query.internal = data.internal ? true : { $ne: true };
    const created = cairoRangeFilter(data.from, data.to);
    if (created) query.createdAt = created;
    if (data.search?.trim()) {
      const search = data.search.trim().slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { subdomain: { $regex: search, $options: 'i' } },
      ];
    }

    return this.pagination.paginate(this.platformModel, query, {
      page: data.page,
      limit: data.limit,
      sort: data.sort ?? '-createdAt',
      populate: [...PLATFORM_POPULATE, { path: 'owner', select: 'fullname email phone' }],
    });
  }
}
