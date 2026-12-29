import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformPermission, PlatformPermissionDocument } from '../schemas/platform-permission.schema';
import { PlatformPermissionStatus } from '@academyos/enums';

@Injectable()
export class CountPlatformMembersService {
  constructor(
    @InjectModel(PlatformPermission.name) private readonly permissionModel: Model<PlatformPermissionDocument>,
  ) {}

  execute(platformId: string): Promise<number> {
    return this.permissionModel.countDocuments({
      platform: new Types.ObjectId(platformId),
      status: PlatformPermissionStatus.ACCEPTED,
      deleted: false,
    });
  }
}
