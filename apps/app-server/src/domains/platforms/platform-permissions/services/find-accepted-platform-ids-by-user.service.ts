import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformPermission, PlatformPermissionDocument } from '../schemas/platform-permission.schema';
import { PlatformPermissionStatus } from '@academyos/enums';

@Injectable()
export class FindAcceptedPlatformIdsByUserService {
  constructor(
    @InjectModel(PlatformPermission.name) private readonly permissionModel: Model<PlatformPermissionDocument>,
  ) {}

  async execute(userId: string): Promise<Types.ObjectId[]> {
    const rows = await this.permissionModel
      .find({ user: new Types.ObjectId(userId), status: PlatformPermissionStatus.ACCEPTED, deleted: false })
      .select('platform')
      .lean();
    return rows.map((row) => row.platform);
  }
}
