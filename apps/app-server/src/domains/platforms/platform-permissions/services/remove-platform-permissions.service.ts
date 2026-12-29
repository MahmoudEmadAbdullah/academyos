import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformPermission, PlatformPermissionDocument } from '../schemas/platform-permission.schema';
import { PlatformPermissionStatus } from '@academyos/enums';

@Injectable()
export class RemovePlatformPermissionsService {
  constructor(
    @InjectModel(PlatformPermission.name) private readonly permissionModel: Model<PlatformPermissionDocument>,
  ) {}

  async execute(platformId: string | Types.ObjectId): Promise<number> {
    const result = await this.permissionModel.updateMany(
      { platform: new Types.ObjectId(String(platformId)), deleted: false },
      { $set: { deleted: true, status: PlatformPermissionStatus.REMOVED } },
    );
    return result.modifiedCount;
  }
}
