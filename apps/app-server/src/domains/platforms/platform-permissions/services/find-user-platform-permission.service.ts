import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformPermission, PlatformPermissionDocument } from '../schemas/platform-permission.schema';

@Injectable()
export class FindUserPlatformPermissionService {
  constructor(
    @InjectModel(PlatformPermission.name) private readonly permissionModel: Model<PlatformPermissionDocument>,
  ) {}

  execute(userId: string, platformId: string): Promise<PlatformPermissionDocument | null> {
    return this.permissionModel
      .findOne({
        user: new Types.ObjectId(userId),
        platform: new Types.ObjectId(platformId),
        deleted: false,
      })
      .populate('role')
      .exec();
  }
}
