import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, Types } from 'mongoose';
import { PaginationHelperService } from 'src/shared/helpers/services';
import { PlatformPermission, PlatformPermissionDocument } from '../schemas/platform-permission.schema';
import { PlatformPermissionStatus } from '@academyos/enums';

export interface FindPlatformMembersInput {
  page?: number;
  limit?: number;
  status?: PlatformPermissionStatus;
}

@Injectable()
export class FindPlatformMembersService {
  constructor(
    @InjectModel(PlatformPermission.name) private readonly permissionModel: Model<PlatformPermissionDocument>,
    private readonly pagination: PaginationHelperService,
  ) {}

  execute(platformId: string, input: FindPlatformMembersInput = {}) {
    const query: FilterQuery<PlatformPermissionDocument> = {
      platform: new Types.ObjectId(platformId),
      deleted: false,
    };
    if (input.status) query.status = input.status;

    return this.pagination.paginate(this.permissionModel, query, {
      page: input.page,
      limit: input.limit,
      sort: 'createdAt',
      populate: [
        { path: 'user', select: 'fullname email phone avatar' },
        { path: 'role', select: 'key title actions actionsVersion system' },
      ],
    });
  }
}
