import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { FindSystemRoleByKeyService } from '../../platform-roles/services';
import { PlatformPermission, PlatformPermissionDocument } from '../schemas/platform-permission.schema';
import { PlatformPermissionStatus, PlatformRoleKey } from '@academyos/enums';

@Injectable()
export class CreateOwnerPermissionService {
  constructor(
    @InjectModel(PlatformPermission.name) private readonly permissionModel: Model<PlatformPermissionDocument>,
    private readonly findSystemRoleByKeyService: FindSystemRoleByKeyService,
  ) {}

  async execute(platformId: string | Types.ObjectId, userId: string | Types.ObjectId): Promise<PlatformPermissionDocument> {
    const ownerRole = await this.findSystemRoleByKeyService.execute(PlatformRoleKey.OWNER);

    return this.permissionModel.create({
      platform: new Types.ObjectId(String(platformId)),
      user: new Types.ObjectId(String(userId)),
      role: ownerRole._id,
      status: PlatformPermissionStatus.ACCEPTED,
      invitedBy: null,
      acceptedAt: new Date(),
    });
  }
}
