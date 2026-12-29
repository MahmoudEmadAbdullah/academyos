import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformPermission, PlatformPermissionDocument } from '../schemas/platform-permission.schema';
import { PlatformPermissionStatus } from '@academyos/enums';

@Injectable()
export class AcceptInvitationService {
  constructor(
    @InjectModel(PlatformPermission.name) private readonly permissionModel: Model<PlatformPermissionDocument>,
  ) {}

  async execute(userId: string, platformId: string, accept: boolean): Promise<PlatformPermissionDocument> {
    const permission = await this.permissionModel.findOne({
      user: new Types.ObjectId(userId),
      platform: new Types.ObjectId(platformId),
      status: PlatformPermissionStatus.PENDING,
      deleted: false,
    });
    if (!permission) throw new NotFoundException('لا توجد دعوة معلّقة');

    permission.status = accept ? PlatformPermissionStatus.ACCEPTED : PlatformPermissionStatus.REJECTED;
    permission.acceptedAt = accept ? new Date() : null;
    return permission.save();
  }
}
